import React, { useState, useCallback, useEffect } from 'react';
import { Box, Text, useApp, useInput, useStdin, useStdout } from 'ink';
import { createAIProvider, AIProvider } from '../ai/index.js';
import { TaskMode, conventionalCommitMode } from '../utils/prompts.js';
import { copyToClipboard } from '../utils/clipboard.js';
import { Theme, themes, defaultTheme, getTheme } from '../utils/themes.js';
import {
  loadSettings,
  saveSettings,
  Settings,
  PROVIDER_INFO,
  getConfiguredProviders,
  TerminalPermission,
} from '../utils/settings.js';
import {
  getRecentCommits,
  getDiffFromCommit,
  getUnstagedDiff,
  getAllWorkingChanges,
  hasWorkingChanges,
  isGitRepository,
  GitCommit,
  GitDiffResult,
  executeGitCommit,
  hasStagedChanges,
  stageAllChanges,
} from '../utils/git.js';
import { Header } from './Header.js';
import { SettingsView } from './SettingsView.js';
import { TextInputWithBg } from './TextInputWithBg.js';
import { TerminalPermissionDialog } from './TerminalPermissionDialog.js';
import { CommitSelector } from './CommitSelector.js';
import { DiffViewer } from './DiffViewer.js';

interface Command {
  name: string;
  description: string;
}

interface AppProps {
  skipValidation?: boolean;
}

type AppState =
  | { type: 'input' }
  | { type: 'generating' }
  | { type: 'output'; value: string; shellCommand: string }
  | { type: 'stage-confirm'; message: string }
  | { type: 'staging' }
  | { type: 'commit-confirm'; message: string }
  | { type: 'committing' }
  | { type: 'commit-success'; hash: string }
  | { type: 'error'; message: string }
  | { type: 'theme-select' }
  | { type: 'settings' }
  | { type: 'provider-select' }
  | { type: 'permission-dialog'; command: string; onAllow: () => void }
  | { type: 'commit-select'; commits: GitCommit[] }
  | { type: 'diff-view'; diffResult: GitDiffResult };

const COMMANDS: Command[] = [
  { name: '/theme', description: 'Change color theme' },
  { name: '/settings', description: 'Configure API keys and providers' },
  { name: '/provider', description: 'Switch active AI provider' },
  { name: '/clear', description: 'Clear the screen' },
  { name: '/help', description: 'Show available commands' },
  { name: '@auto', description: 'Auto-generate commit from git diff' },
];

export const App: React.FC<AppProps> = ({ skipValidation }) => {
  const { exit } = useApp();
  const { stdin, setRawMode } = useStdin();
  const { stdout } = useStdout();
  
  // Load settings
  const [settings, setSettings] = useState<Settings>(loadSettings());
  const [theme, setTheme] = useState<Theme>(getTheme(settings.theme));
  
  const [input, setInput] = useState('');
  const [state, setState] = useState<AppState>({ type: 'input' });
  const [copied, setCopied] = useState(false);
  const [selectedThemeIndex, setSelectedThemeIndex] = useState(
    themes.findIndex(t => t.name === theme.name) || 0
  );
  const [suggestions, setSuggestions] = useState<Command[]>([]);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(0);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [providerSelectIndex, setProviderSelectIndex] = useState(0);
  
  // @auto workflow state
  const [commitSelectIndex, setCommitSelectIndex] = useState(0);
  const [permissionDialogIndex, setPermissionDialogIndex] = useState(0);
  const [currentDiffResult, setCurrentDiffResult] = useState<GitDiffResult | null>(null);
  const [commitConfirmIndex, setCommitConfirmIndex] = useState(0);
  const [stageConfirmIndex, setStageConfirmIndex] = useState(0);

  // Calculate available width for output boxes
  const termWidth = stdout?.columns || 80;
  const availableWidth = termWidth - 5; // outer paddingX (2*2=4) + left border (1)

  const mode: TaskMode = conventionalCommitMode;
  
  // Get current provider config
  const activeProvider = settings.activeProvider;
  const providerConfig = settings.providers[activeProvider];
  const configuredProviders = getConfiguredProviders();
  
  // Create AI provider
  const getAIProvider = useCallback((): AIProvider | null => {
    if (!providerConfig?.apiKey) {
      return null;
    }
    try {
      return createAIProvider({
        provider: activeProvider,
        apiKey: providerConfig.apiKey,
        model: providerConfig.model || PROVIDER_INFO[activeProvider]?.defaultModel,
        baseUrl: providerConfig.baseUrl || PROVIDER_INFO[activeProvider]?.baseUrl,
      });
    } catch (error) {
      return null;
    }
  }, [activeProvider, providerConfig]);

  // Setup stdin
  useEffect(() => {
    if (stdin && stdin.isTTY) {
      setRawMode(true);
    }
    return () => {
      if (stdin && stdin.isTTY) {
        setRawMode(false);
      }
    };
  }, [stdin, setRawMode]);

  // Handle input changes and update suggestions
  const handleInputChange = (value: string) => {
    setInput(value);
    
    // Show suggestions for / and @ commands
    if (value.startsWith('/') || value.startsWith('@')) {
      const query = value.toLowerCase();
      const filtered = COMMANDS.filter(cmd => 
        cmd.name.toLowerCase().startsWith(query)
      );
      setSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
      setSelectedSuggestionIndex(0);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleGenerate = useCallback(async () => {
    if (!input.trim()) {
      setState({ type: 'error', message: 'Please enter a description first' });
      return;
    }

    const aiProvider = getAIProvider();
    if (!aiProvider) {
      setState({ 
        type: 'error', 
        message: `No API key configured for ${PROVIDER_INFO[activeProvider]?.name || activeProvider}. Use /settings to configure.` 
      });
      return;
    }

    setState({ type: 'generating' });

    try {
      const prompt = mode.promptTemplate(input.trim());
      const aiResponse = await aiProvider.generateCompletion(prompt);
      const formattedOutput = mode.formatOutput(aiResponse);
      const shellCommand = mode.getShellCommand
        ? mode.getShellCommand(formattedOutput)
        : '';

      const clipboardSuccess = await copyToClipboard(formattedOutput);
      setCopied(clipboardSuccess);

      setState({
        type: 'output',
        value: formattedOutput,
        shellCommand,
      });
    } catch (error) {
      setState({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      });
    }
  }, [input, getAIProvider, mode, activeProvider]);

  // Handle staging changes
  const handleStage = useCallback(async (message: string) => {
    setState({ type: 'staging' });
    try {
      await stageAllChanges();
      // After staging, show commit confirmation
      setState({ type: 'commit-confirm', message });
      setCommitConfirmIndex(0);
    } catch (error) {
      setState({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to stage changes',
      });
    }
  }, []);

  // Handle commit confirmation
  const handleCommit = useCallback(async (message: string) => {
    setState({ type: 'committing' });
    try {
      const hash = await executeGitCommit(message);
      setState({ type: 'commit-success', hash });
      setCurrentDiffResult(null);
      
      // Show success for 2 seconds then return to input
      setTimeout(() => {
        setState({ type: 'input' });
        setInput('');
      }, 2000);
    } catch (error) {
      setState({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to commit changes',
      });
    }
  }, []);

  const handleSettingsChange = () => {
    const newSettings = loadSettings();
    setSettings(newSettings);
    setTheme(getTheme(newSettings.theme));
  };

  // Check and request terminal permission
  const checkTerminalPermission = async (command: string, onAllow: () => void): Promise<boolean> => {
    if (settings.terminalPermission === 'allow-always') {
      onAllow();
      return true;
    } else if (settings.terminalPermission === 'deny') {
      setState({ type: 'error', message: 'Terminal access denied. Change in /settings to allow.' });
      return false;
    } else {
      // Ask for permission
      setState({ type: 'permission-dialog', command, onAllow });
      return false;
    }
  };

  // Handle @auto command
  const handleAutoCommand = async () => {
    setInput('');
    setShowSuggestions(false);

    // Check if we're in a git repository
    const inGitRepo = await isGitRepository();
    if (!inGitRepo) {
      setState({ type: 'error', message: 'Not a git repository. Initialize git first with: git init' });
      return;
    }

    // First, check if there are any working directory changes
    checkTerminalPermission('git status --porcelain', async () => {
      try {
        const hasChanges = await hasWorkingChanges();
        
        if (hasChanges) {
          // Working directory has changes - get them directly
          checkTerminalPermission('git diff HEAD', async () => {
            try {
              const diffResult = await getAllWorkingChanges();
              
              if (diffResult.files.length === 0 && !diffResult.diff.trim()) {
                setState({ type: 'error', message: 'No changes detected in working directory.' });
                return;
              }
              
              setCurrentDiffResult(diffResult);
              setState({ type: 'diff-view', diffResult });
            } catch (error) {
              setState({ 
                type: 'error', 
                message: `Failed to get working changes: ${error instanceof Error ? error.message : 'Unknown error'}` 
              });
            }
          });
        } else {
          // No working changes - show commit selector for historical diff
          checkTerminalPermission('git log -10 --pretty=format:"%H|%h|%s|%an|%ar"', async () => {
            try {
              const commits = await getRecentCommits(10);
              if (commits.length === 0) {
                setState({ type: 'error', message: 'No commits found. Make at least one commit first.' });
                return;
              }
              setState({ type: 'commit-select', commits });
              setCommitSelectIndex(0);
            } catch (error) {
              setState({ 
                type: 'error', 
                message: `Failed to fetch commits: ${error instanceof Error ? error.message : 'Unknown error'}` 
              });
            }
          });
        }
      } catch (error) {
        setState({ 
          type: 'error', 
          message: `Failed to check git status: ${error instanceof Error ? error.message : 'Unknown error'}` 
        });
      }
    });
  };

  // Handle commit selection and fetch diff
  const handleCommitSelected = async (commit: GitCommit) => {
    checkTerminalPermission(`git diff ${commit.hash}..HEAD`, async () => {
      try {
        const diffResult = await getDiffFromCommit(commit.hash);
        
        if (diffResult.files.length === 0) {
          setState({ type: 'error', message: 'No changes found between selected commit and HEAD.' });
          return;
        }
        
        setCurrentDiffResult(diffResult);
        setState({ type: 'diff-view', diffResult });
      } catch (error) {
        setState({ 
          type: 'error', 
          message: `Failed to get diff: ${error instanceof Error ? error.message : 'Unknown error'}` 
        });
      }
    });
  };

  // Generate commit message from diff
  const generateFromDiff = async () => {
    if (!currentDiffResult) {
      setState({ type: 'error', message: 'No diff data available' });
      return;
    }

    const aiProvider = getAIProvider();
    if (!aiProvider) {
      setState({ 
        type: 'error', 
        message: `No API key configured for ${PROVIDER_INFO[activeProvider]?.name || activeProvider}. Use /settings to configure.` 
      });
      return;
    }

    setState({ type: 'generating' });

    try {
      // Create a detailed description from the diff
      const { stats, files, diff } = currentDiffResult;
      const description = `Analyze these git changes and generate a conventional commit message:

Files changed: ${stats.filesChanged}
Insertions: ${stats.insertions}
Deletions: ${stats.deletions}

Modified files:
${files.join('\n')}

Git diff:
${diff.substring(0, 12000)}${diff.length > 12000 ? '\n... (diff truncated)' : ''}`;

      const prompt = mode.promptTemplate(description);
      const aiResponse = await aiProvider.generateCompletion(prompt);
      const formattedOutput = mode.formatOutput(aiResponse);
      const shellCommand = mode.getShellCommand
        ? mode.getShellCommand(formattedOutput)
        : '';

      const clipboardSuccess = await copyToClipboard(formattedOutput);
      setCopied(clipboardSuccess);

      setState({
        type: 'output',
        value: formattedOutput,
        shellCommand,
      });
      
      setCurrentDiffResult(null);
    } catch (error) {
      setState({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      });
    }
  };

  const handleCommand = (commandName: string) => {
    if (commandName === '@auto') {
      handleAutoCommand();
    } else if (commandName === '/theme') {
      setState({ type: 'theme-select' });
      setSelectedThemeIndex(themes.findIndex(t => t.name === theme.name) || 0);
      setInput('');
      setShowSuggestions(false);
    } else if (commandName === '/settings') {
      setState({ type: 'settings' });
      setInput('');
      setShowSuggestions(false);
    } else if (commandName === '/provider') {
      if (configuredProviders.length === 0) {
        setState({ type: 'error', message: 'No providers configured. Use /settings to add API keys.' });
      } else {
        setState({ type: 'provider-select' });
        setProviderSelectIndex(configuredProviders.indexOf(activeProvider) || 0);
      }
      setInput('');
      setShowSuggestions(false);
    } else if (commandName === '/clear') {
      setInput('');
      setState({ type: 'input' });
      setShowSuggestions(false);
    } else if (commandName === '/help') {
      setInput('');
      setState({ type: 'input' });
      setShowSuggestions(false);
    }
  };

  // Input handling
  useInput((inputStr, key) => {
    // Settings view handles its own input
    if (state.type === 'settings') {
      return;
    }

    // Handle command suggestions
    if (showSuggestions && suggestions.length > 0) {
      if (key.tab) {
        const selected = suggestions[selectedSuggestionIndex];
        if (selected) {
          setInput(selected.name + ' ');
          setShowSuggestions(false);
        }
        return;
      }
      
      if (key.upArrow) {
        setSelectedSuggestionIndex(prev => 
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
        return;
      }
      
      if (key.downArrow) {
        setSelectedSuggestionIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
        return;
      }
      
      if (key.return) {
        const selected = suggestions[selectedSuggestionIndex];
        if (selected) {
          handleCommand(selected.name);
        }
        return;
      }
      
      if (key.escape) {
        setShowSuggestions(false);
        return;
      }
    }

    // Provider selection mode
    if (state.type === 'provider-select') {
      if (key.upArrow) {
        setProviderSelectIndex(prev => Math.max(0, prev - 1));
        return;
      }
      if (key.downArrow) {
        setProviderSelectIndex(prev => Math.min(configuredProviders.length - 1, prev + 1));
        return;
      }
      if (key.return) {
        const newProvider = configuredProviders[providerSelectIndex];
        const newSettings = { ...settings, activeProvider: newProvider };
        saveSettings(newSettings);
        setSettings(newSettings);
        setState({ type: 'input' });
        setInput('');
        return;
      }
      if (key.escape) {
        setState({ type: 'input' });
        setInput('');
        return;
      }
      return;
    }

    // Theme selection mode
    if (state.type === 'theme-select') {
      if (key.upArrow) {
        const newIndex = Math.max(0, selectedThemeIndex - 1);
        setSelectedThemeIndex(newIndex);
        setTheme(themes[newIndex]);
        return;
      }
      if (key.downArrow) {
        const newIndex = Math.min(themes.length - 1, selectedThemeIndex + 1);
        setSelectedThemeIndex(newIndex);
        setTheme(themes[newIndex]);
        return;
      }
      if (key.return) {
        const newSettings = { ...settings, theme: themes[selectedThemeIndex].name };
        saveSettings(newSettings);
        setSettings(newSettings);
        setState({ type: 'input' });
        setInput('');
        return;
      }
      if (key.escape) {
        setTheme(getTheme(settings.theme));
        setSelectedThemeIndex(themes.findIndex(t => t.name === settings.theme) || 0);
        setState({ type: 'input' });
        setInput('');
        return;
      }
      return;
    }

    // Permission dialog mode
    if (state.type === 'permission-dialog') {
      if (key.upArrow) {
        setPermissionDialogIndex(prev => Math.max(0, prev - 1));
        return;
      }
      if (key.downArrow) {
        setPermissionDialogIndex(prev => Math.min(2, prev + 1));
        return;
      }
      if (key.return) {
        const permissions: Array<'allow-once' | 'allow-always' | 'deny'> = ['allow-once', 'allow-always', 'deny'];
        const selected = permissions[permissionDialogIndex];
        
        if (selected === 'allow-always') {
          const newSettings = { ...settings, terminalPermission: 'allow-always' as TerminalPermission };
          saveSettings(newSettings);
          setSettings(newSettings);
          // Execute the allowed action
          state.onAllow();
        } else if (selected === 'allow-once') {
          // Execute once without saving
          state.onAllow();
        } else {
          // Deny
          const newSettings = { ...settings, terminalPermission: 'deny' as TerminalPermission };
          saveSettings(newSettings);
          setSettings(newSettings);
          setState({ type: 'input' });
        }
        return;
      }
      if (key.escape) {
        setState({ type: 'input' });
        return;
      }
      return;
    }

    // Commit selection mode
    if (state.type === 'commit-select') {
      if (key.upArrow) {
        setCommitSelectIndex(prev => Math.max(0, prev - 1));
        return;
      }
      if (key.downArrow) {
        setCommitSelectIndex(prev => Math.min(state.commits.length - 1, prev + 1));
        return;
      }
      if (key.return) {
        const selectedCommit = state.commits[commitSelectIndex];
        handleCommitSelected(selectedCommit);
        return;
      }
      if (key.escape) {
        setState({ type: 'input' });
        return;
      }
      return;
    }

    // Diff view mode
    if (state.type === 'diff-view') {
      if (key.return) {
        generateFromDiff();
        return;
      }
      if (key.escape) {
        setState({ type: 'input' });
        setCurrentDiffResult(null);
        return;
      }
      return;
    }

    // Handle Ctrl+D (when in output state, check staging and show appropriate dialog)
    if (key.ctrl && inputStr === 'd') {
      if (state.type === 'output') {
        const outputState = state as { value: string };
        // Check if there are staged changes
        hasStagedChanges().then(hasStaged => {
          if (hasStaged) {
            // Already has staged changes, go directly to commit
            setState({ type: 'commit-confirm', message: outputState.value });
            setCommitConfirmIndex(0);
          } else {
            // No staged changes, ask to stage first
            setState({ type: 'stage-confirm', message: outputState.value });
            setStageConfirmIndex(0);
          }
        });
        return;
      }
      return;
    }

    // Ctrl+C to exit
    if (key.ctrl && inputStr === 'c') {
      process.exit(0);
      return;
    }

    // Escape
    if (key.escape) {
      if (state.type === 'stage-confirm') {
        setState({ type: 'output', value: (state as any).message, shellCommand: '' });
        return;
      }
      if (state.type === 'commit-confirm') {
        setState({ type: 'output', value: (state as any).message, shellCommand: '' });
        return;
      }
      if (state.type === 'error' || state.type === 'output' || state.type === 'commit-success') {
        setState({ type: 'input' });
        return;
      }
      process.exit(0);
      return;
    }

    // Handle stage confirmation navigation
    if (state.type === 'stage-confirm') {
      if (key.leftArrow || key.rightArrow) {
        setStageConfirmIndex(prev => prev === 0 ? 1 : 0);
        return;
      }
      if (key.return) {
        if (stageConfirmIndex === 0) {
          // Stage and Continue
          handleStage((state as any).message);
        } else {
          // Cancel
          setState({ type: 'output', value: (state as any).message, shellCommand: '' });
        }
        return;
      }
      return;
    }

    // Handle commit confirmation navigation
    if (state.type === 'commit-confirm') {
      if (key.leftArrow || key.rightArrow) {
        setCommitConfirmIndex(prev => prev === 0 ? 1 : 0);
        return;
      }
      if (key.return) {
        if (commitConfirmIndex === 0) {
          // Commit Changes
          handleCommit((state as any).message);
        } else {
          // Cancel
          setState({ type: 'output', value: (state as any).message, shellCommand: '' });
        }
        return;
      }
      return;
    }

    // Enter
    if (key.return && !showSuggestions) {
      const trimmedInput = input.trim();
      // Check for @auto command
      if (trimmedInput === '@auto') {
        handleCommand('@auto');
        return;
      }
      // Check for slash commands
      if (trimmedInput.startsWith('/')) {
        const cmd = COMMANDS.find(c => c.name === trimmedInput.split(' ')[0]);
        if (cmd) {
          handleCommand(cmd.name);
        } else {
          setState({ type: 'error', message: `Unknown command: ${trimmedInput}. Type /help for available commands.` });
        }
      } else {
        handleGenerate();
      }
      return;
    }
  });

  const isGenerating = state.type === 'generating';
  const hasOutput = state.type === 'output';
  const error = state.type === 'error' ? state.message : null;
  const output = state.type === 'output' ? (state as { value: string }).value : '';

  // Settings view
  if (state.type === 'settings') {
    return (
      <Box
        flexDirection="column"
        width="100%"
        paddingX={2}
        paddingY={1}
      >
        <Header 
          theme={theme} 
          provider={PROVIDER_INFO[activeProvider]?.name} 
          model={providerConfig?.model || PROVIDER_INFO[activeProvider]?.defaultModel} 
        />
        <SettingsView 
          theme={theme} 
          onClose={() => setState({ type: 'input' })}
          onSettingsChange={handleSettingsChange}
        />
      </Box>
    );
  }

  // Permission dialog view
  if (state.type === 'permission-dialog') {
    return (
      <Box
        flexDirection="column"
        width="100%"
        paddingX={2}
        paddingY={1}
      >
        <Header 
          theme={theme} 
          provider={PROVIDER_INFO[activeProvider]?.name} 
          model={providerConfig?.model || PROVIDER_INFO[activeProvider]?.defaultModel} 
        />
        <TerminalPermissionDialog
          theme={theme}
          command={state.command}
          selectedIndex={permissionDialogIndex}
          onResponse={(permission) => {
            if (permission === 'allow-always') {
              const newSettings = { ...settings, terminalPermission: 'allow-always' as TerminalPermission };
              saveSettings(newSettings);
              setSettings(newSettings);
              state.onAllow();
            } else if (permission === 'allow-once') {
              state.onAllow();
            } else {
              setState({ type: 'input' });
            }
          }}
        />
      </Box>
    );
  }

  // Commit selector view
  if (state.type === 'commit-select') {
    return (
      <Box
        flexDirection="column"
        width="100%"
        paddingX={2}
        paddingY={1}
      >
        <Header 
          theme={theme} 
          provider={PROVIDER_INFO[activeProvider]?.name} 
          model={providerConfig?.model || PROVIDER_INFO[activeProvider]?.defaultModel} 
        />
        <CommitSelector
          theme={theme}
          commits={state.commits}
          selectedIndex={commitSelectIndex}
          onSelect={handleCommitSelected}
          onCancel={() => setState({ type: 'input' })}
        />
      </Box>
    );
  }

  // Diff viewer
  if (state.type === 'diff-view') {
    return (
      <Box
        flexDirection="column"
        width="100%"
        paddingX={2}
        paddingY={1}
      >
        <Header 
          theme={theme} 
          provider={PROVIDER_INFO[activeProvider]?.name} 
          model={providerConfig?.model || PROVIDER_INFO[activeProvider]?.defaultModel} 
        />
        <DiffViewer
          theme={theme}
          diffResult={state.diffResult}
        />
      </Box>
    );
  }

  return (
    <Box
      flexDirection="column"
      width="100%"
      paddingX={2}
      paddingY={1}
    >
      {/* Header */}
      <Header 
        theme={theme} 
        provider={PROVIDER_INFO[activeProvider]?.name} 
        model={providerConfig?.model || PROVIDER_INFO[activeProvider]?.defaultModel} 
      />

      {/* Main content area */}
      <Box flexDirection="column" flexGrow={1}>
        {/* Input box with background */}
        <TextInputWithBg
          value={input}
          onChange={handleInputChange}
          placeholder="Describe what you did in simple words..."
          focus={!isGenerating && state.type === 'input'}
          backgroundColor={theme.colors.inputBackground}
          textColor={theme.colors.text}
          placeholderColor={theme.colors.muted}
          borderColor={isGenerating ? theme.colors.muted : theme.colors.borderFocus}
        />

        {/* Command Suggestions Dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <Box 
            flexDirection="column"
            marginTop={1}
            flexGrow={1}
          >
            {/* Top padding line */}
            <Text>
              <Text color={theme.colors.border}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Header line */}
            <Text>
              <Text color={theme.colors.border}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.secondary} bold>
                {' '}Commands{' '.repeat(Math.max(0, availableWidth - 'Commands'.length - 2))}
              </Text>
            </Text>
            
            {/* Empty line */}
            <Text>
              <Text color={theme.colors.border}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Suggestion items */}
            {suggestions.map((cmd, index) => {
              const prefix = index === selectedSuggestionIndex ? '▸ ' : '  ';
              const text = `${prefix}${cmd.name} - ${cmd.description}`;
              return (
                <Text key={cmd.name}>
                  <Text color={theme.colors.border}>▊</Text>
                  <Text backgroundColor={theme.colors.inputBackground}>
                    <Text 
                      color={index === selectedSuggestionIndex ? theme.colors.primary : theme.colors.textDim}
                      bold={index === selectedSuggestionIndex}
                      backgroundColor={theme.colors.inputBackground}
                    >
                      {' '}{prefix}{cmd.name}
                    </Text>
                    <Text color={theme.colors.muted} backgroundColor={theme.colors.inputBackground}>
                      {' - '}{cmd.description}
                    </Text>
                    {' '.repeat(Math.max(0, availableWidth - text.length - 1))}
                  </Text>
                </Text>
              );
            })}
            
            {/* Empty line */}
            <Text>
              <Text color={theme.colors.border}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Footer line */}
            <Text>
              <Text color={theme.colors.border}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.textDim}>
                {' '}↑↓ navigate • Tab autocomplete • Enter select{' '.repeat(Math.max(0, availableWidth - '↑↓ navigate • Tab autocomplete • Enter select'.length - 2))}
              </Text>
            </Text>
            
            {/* Bottom padding line */}
            <Text>
              <Text color={theme.colors.border}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
          </Box>
        )}

        {/* Provider Selector */}
        {state.type === 'provider-select' && (
          <Box 
            flexDirection="column"
            marginTop={1}
            flexGrow={1}
          >
            {/* Top padding line */}
            <Text>
              <Text color={theme.colors.secondary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Header line */}
            <Text>
              <Text color={theme.colors.secondary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.secondary} bold>
                {' '}Select Provider{' '.repeat(Math.max(0, availableWidth - 'Select Provider'.length - 2))}
              </Text>
            </Text>
            
            {/* Empty line */}
            <Text>
              <Text color={theme.colors.secondary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Provider items */}
            {configuredProviders.map((provider, index) => {
              const info = PROVIDER_INFO[provider];
              const name = info?.name || provider;
              const isCurrent = provider === activeProvider;
              const text = `${index === providerSelectIndex ? '▸ ' : '  '}${name}${isCurrent ? ' (current)' : ''}`;
              return (
                <Text key={provider}>
                  <Text color={theme.colors.secondary}>▊</Text>
                  <Text backgroundColor={theme.colors.inputBackground}>
                    <Text 
                      color={index === providerSelectIndex ? theme.colors.primary : theme.colors.textDim}
                      backgroundColor={theme.colors.inputBackground}
                    >
                      {' '}{index === providerSelectIndex ? '▸ ' : '  '}{name}
                    </Text>
                    {isCurrent && (
                      <Text color={theme.colors.accent} backgroundColor={theme.colors.inputBackground}>
                        {' (current)'}
                      </Text>
                    )}
                    {' '.repeat(Math.max(0, availableWidth - text.length - 1))}
                  </Text>
                </Text>
              );
            })}
            
            {/* Empty line */}
            <Text>
              <Text color={theme.colors.secondary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Footer line */}
            <Text>
              <Text color={theme.colors.secondary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.textDim}>
                {' '}↑↓ navigate • Enter select • Esc cancel{' '.repeat(Math.max(0, availableWidth - '↑↓ navigate • Enter select • Esc cancel'.length - 2))}
              </Text>
            </Text>
            
            {/* Bottom padding line */}
            <Text>
              <Text color={theme.colors.secondary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
          </Box>
        )}

        {/* Theme Selector */}
        {state.type === 'theme-select' && (
          <Box 
            flexDirection="column"
            marginTop={1}
            flexGrow={1}
          >
            {/* Top padding line */}
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Header line */}
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.primary} bold>
                {' '}Select Theme (live preview){' '.repeat(Math.max(0, availableWidth - 'Select Theme (live preview)'.length - 2))}
              </Text>
            </Text>
            
            {/* Empty line */}
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Theme items */}
            {themes.map((t, index) => {
              const text = `${index === selectedThemeIndex ? '▸ ' : '  '}${t.name} - ${t.description}`;
              return (
                <Text key={t.name}>
                  <Text color={theme.colors.primary}>▊</Text>
                  <Text backgroundColor={theme.colors.inputBackground}>
                    <Text 
                      color={index === selectedThemeIndex ? t.colors.primary : theme.colors.textDim}
                      backgroundColor={theme.colors.inputBackground}
                    >
                      {' '}{index === selectedThemeIndex ? '▸ ' : '  '}{t.name}
                    </Text>
                    <Text color={theme.colors.muted} backgroundColor={theme.colors.inputBackground}>
                      {' - '}{t.description}
                    </Text>
                    {' '.repeat(Math.max(0, availableWidth - text.length - 1))}
                  </Text>
                </Text>
              );
            })}
            
            {/* Empty line */}
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Footer line */}
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.textDim}>
                {' '}↑↓ preview theme • Enter confirm • Esc cancel{' '.repeat(Math.max(0, availableWidth - '↑↓ preview theme • Enter confirm • Esc cancel'.length - 2))}
              </Text>
            </Text>
            
            {/* Bottom padding line */}
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
          </Box>
        )}

        {/* Error display */}
        {error && (
          <Box 
            flexDirection="column"
            marginTop={1}
            flexGrow={1}
          >
            {/* Top padding line */}
            <Text>
              <Text color={theme.colors.error}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Content line */}
            <Text>
              <Text color={theme.colors.error}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.error}>
                {' '}{error}{' '.repeat(Math.max(0, availableWidth - error.length - 2))}
              </Text>
            </Text>
            
            {/* Bottom padding line */}
            <Text>
              <Text color={theme.colors.error}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
          </Box>
        )}

        {/* Output display */}
        {hasOutput && (
          <Box 
            flexDirection="column"
            marginTop={1}
            flexGrow={1}
          >
            {/* Top padding line */}
            <Text>
              <Text color={theme.colors.success}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Content lines - split multi-line output */}
            {output.split('\n').map((line, index) => (
              <Text key={index}>
                <Text color={theme.colors.success}>▊</Text>
                <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.success}>
                  {' '}{line}{' '.repeat(Math.max(0, availableWidth - line.length - 2))}
                </Text>
              </Text>
            ))}
            
            {/* Bottom padding line */}
            <Text>
              <Text color={theme.colors.success}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {copied && (
              <Box marginTop={1} flexDirection="column">
                {/* Top padding for copied message */}
                <Text>
                  <Text color={theme.colors.success}>▊</Text>
                  <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
                </Text>
                
                {/* Copied message line */}
                <Text>
                  <Text color={theme.colors.success}>▊</Text>
                  <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.muted}>
                    {' '}Copied to clipboard{' '.repeat(Math.max(0, availableWidth - 'Copied to clipboard'.length - 2))}
                  </Text>
                </Text>
                
                {/* Bottom padding for copied message */}
                <Text>
                  <Text color={theme.colors.success}>▊</Text>
                  <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
                </Text>
              </Box>
            )}
          </Box>
        )}

        {/* Stage confirmation dialog */}
        {state.type === 'stage-confirm' && (
          <Box 
            flexDirection="column"
            marginTop={1}
            flexGrow={1}
          >
            {/* Top padding */}
            <Text>
              <Text color={theme.colors.warning}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Header */}
            <Text>
              <Text color={theme.colors.warning}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.warning} bold>
                {' '}No Staged Changes{' '.repeat(Math.max(0, availableWidth - 'No Staged Changes'.length - 2))}
              </Text>
            </Text>
            
            {/* Empty line */}
            <Text>
              <Text color={theme.colors.warning}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Message */}
            <Text>
              <Text color={theme.colors.warning}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.textDim}>
                {' '}You need to stage your changes before committing.{' '.repeat(Math.max(0, availableWidth - 'You need to stage your changes before committing.'.length - 2))}
              </Text>
            </Text>
            
            <Text>
              <Text color={theme.colors.warning}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.textDim}>
                {' '}This will run: git add .{' '.repeat(Math.max(0, availableWidth - 'This will run: git add .'.length - 2))}
              </Text>
            </Text>
            
            {/* Empty line */}
            <Text>
              <Text color={theme.colors.warning}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Options */}
            <Text>
              <Text color={theme.colors.warning}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>
                <Text color={stageConfirmIndex === 0 ? theme.colors.success : theme.colors.textDim} bold={stageConfirmIndex === 0}>
                  {stageConfirmIndex === 0 ? ' ▸ ' : '   '}Stage & Continue
                </Text>
                <Text>  </Text>
                <Text color={stageConfirmIndex === 1 ? theme.colors.error : theme.colors.textDim} bold={stageConfirmIndex === 1}>
                  {stageConfirmIndex === 1 ? '▸ ' : '  '}Cancel
                </Text>
                {' '.repeat(Math.max(0, availableWidth - '   Stage & Continue    Cancel'.length - 2))}
              </Text>
            </Text>
            
            {/* Empty line */}
            <Text>
              <Text color={theme.colors.warning}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Footer */}
            <Text>
              <Text color={theme.colors.warning}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.textDim}>
                {' '}←→ select • Enter confirm • Esc cancel{' '.repeat(Math.max(0, availableWidth - '←→ select • Enter confirm • Esc cancel'.length - 2))}
              </Text>
            </Text>
            
            {/* Bottom padding */}
            <Text>
              <Text color={theme.colors.warning}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
          </Box>
        )}

        {/* Staging state */}
        {state.type === 'staging' && (
          <Box 
            flexDirection="column"
            marginTop={1}
            flexGrow={1}
          >
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.primary}>
                {' '}Staging changes (git add .)...{' '.repeat(Math.max(0, availableWidth - 'Staging changes (git add .)...'.length - 2))}
              </Text>
            </Text>
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
          </Box>
        )}

        {/* Commit confirmation dialog */}
        {state.type === 'commit-confirm' && (
          <Box 
            flexDirection="column"
            marginTop={1}
            flexGrow={1}
          >
            {/* Top padding */}
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Header */}
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.primary} bold>
                {' '}Commit Changes?{' '.repeat(Math.max(0, availableWidth - 'Commit Changes?'.length - 2))}
              </Text>
            </Text>
            
            {/* Empty line */}
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Preview commit message */}
            {(state as any).message.split('\n').slice(0, 5).map((line: string, index: number) => (
              <Text key={index}>
                <Text color={theme.colors.primary}>▊</Text>
                <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.textDim}>
                  {' '}{line}{' '.repeat(Math.max(0, availableWidth - line.length - 2))}
                </Text>
              </Text>
            ))}
            
            {/* Empty line */}
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Options */}
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>
                <Text color={commitConfirmIndex === 0 ? theme.colors.success : theme.colors.textDim} bold={commitConfirmIndex === 0}>
                  {commitConfirmIndex === 0 ? ' ▸ ' : '   '}Commit Changes
                </Text>
                <Text>  </Text>
                <Text color={commitConfirmIndex === 1 ? theme.colors.error : theme.colors.textDim} bold={commitConfirmIndex === 1}>
                  {commitConfirmIndex === 1 ? '▸ ' : '  '}Cancel
                </Text>
                {' '.repeat(Math.max(0, availableWidth - '   Commit Changes    Cancel'.length - 2))}
              </Text>
            </Text>
            
            {/* Empty line */}
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            
            {/* Footer */}
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.textDim}>
                {' '}←→ select • Enter confirm • Esc cancel{' '.repeat(Math.max(0, availableWidth - '←→ select • Enter confirm • Esc cancel'.length - 2))}
              </Text>
            </Text>
            
            {/* Bottom padding */}
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
          </Box>
        )}

        {/* Committing state */}
        {state.type === 'committing' && (
          <Box 
            flexDirection="column"
            marginTop={1}
            flexGrow={1}
          >
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.primary}>
                {' '}Committing changes...{' '.repeat(Math.max(0, availableWidth - 'Committing changes...'.length - 2))}
              </Text>
            </Text>
            <Text>
              <Text color={theme.colors.primary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
          </Box>
        )}

        {/* Commit success state */}
        {state.type === 'commit-success' && (
          <Box 
            flexDirection="column"
            marginTop={1}
            flexGrow={1}
          >
            <Text>
              <Text color={theme.colors.success}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
            <Text>
              <Text color={theme.colors.success}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.success}>
                {' '}✓ Committed successfully ({(state as any).hash}){' '.repeat(Math.max(0, availableWidth - `✓ Committed successfully (${(state as any).hash})`.length - 2))}
              </Text>
            </Text>
            <Text>
              <Text color={theme.colors.success}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
            </Text>
          </Box>
        )}
      </Box>

      {/* Footer */}
      <Footer 
        isGenerating={isGenerating} 
        hasOutput={hasOutput || state.type === 'commit-confirm' || state.type === 'stage-confirm'}
        theme={theme}
        hasProvider={!!providerConfig?.apiKey}
      />
    </Box>
  );
};

const Footer: React.FC<{ 
  isGenerating?: boolean; 
  hasOutput?: boolean;
  theme: Theme;
  hasProvider?: boolean;
}> = ({
  isGenerating = false,
  hasOutput = false,
  theme,
  hasProvider = false,
}) => {
  const [frame, setFrame] = useState(0);
  
  // Block-style loading animation frames
  // Creates a progressive filling effect with blocks
  const frames = [
    '▱▱▱▱▱',
    '▰▱▱▱▱',
    '▰▰▱▱▱',
    '▰▰▰▱▱',
    '▰▰▰▰▱',
    '▰▰▰▰▰',
    '▱▰▰▰▰',
    '▱▱▰▰▰',
    '▱▱▱▰▰',
    '▱▱▱▱▰',
  ];
  
  useEffect(() => {
    if (!isGenerating) return;
    const interval = setInterval(() => {
      setFrame((prev) => (prev + 1) % frames.length);
    }, 100);
    return () => clearInterval(interval);
  }, [isGenerating]);

  return (
    <Box 
      flexDirection="row" 
      marginTop={1}
    >
      {isGenerating ? (
        <Box flexDirection="row">
          <Text color={theme.colors.primary}>{frames[frame]}</Text>
          <Text color={theme.colors.muted}>  generating...</Text>
          <Text color={theme.colors.textDim}>  </Text>
          <Text bold color={theme.colors.warning}>esc</Text>
          <Text color={theme.colors.textDim}> interrupt</Text>
        </Box>
      ) : (
        <Box flexDirection="row" gap={2}>
          <Box flexDirection="row">
            <Text bold color={theme.colors.primary}>esc</Text>
            <Text color={theme.colors.textDim}> exit</Text>
          </Box>
          <Box flexDirection="row">
            <Text bold color={theme.colors.primary}>enter</Text>
            <Text color={theme.colors.textDim}> generate</Text>
          </Box>
          {!hasProvider && (
            <Box flexDirection="row">
              <Text bold color={theme.colors.warning}>/settings</Text>
              <Text color={theme.colors.textDim}> to configure</Text>
            </Box>
          )}
          {hasOutput && (
            <Box flexDirection="row">
              <Text bold color={theme.colors.success}>ctrl+d</Text>
              <Text color={theme.colors.textDim}> commit</Text>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
};
