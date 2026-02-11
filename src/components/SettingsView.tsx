import React, { useState } from 'react';
import { Box, Text, useInput, useStdout } from 'ink';
import TextInputImport from 'ink-text-input';
const TextInput = (TextInputImport as any).default || TextInputImport;
import { Theme } from '../utils/themes.js';
import {
  Settings,
  PROVIDER_INFO,
  loadSettings,
  saveSettings,
  getConfiguredProviders,
} from '../utils/settings.js';

interface SettingsViewProps {
  theme: Theme;
  onClose: () => void;
  onSettingsChange: () => void;
}

type SettingsState =
  | { type: 'menu' }
  | { type: 'provider-list' }
  | { type: 'provider-config'; provider: string }
  | { type: 'api-key-input'; provider: string }
  | { type: 'model-input'; provider: string }
  | { type: 'base-url-input'; provider: string }
  | { type: 'terminal-permission' };

const MENU_ITEMS = [
  { id: 'providers', label: 'Configure Providers', description: 'Add or edit API keys for AI providers' },
  { id: 'active', label: 'Select Active Provider', description: 'Choose which provider to use' },
  { id: 'terminal', label: 'Terminal Permissions', description: 'Manage access to terminal commands' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({ theme, onClose, onSettingsChange }) => {
  const { stdout } = useStdout();
  const termWidth = stdout?.columns || 80;
  const availableWidth = termWidth - 5;
  
  const [state, setState] = useState<SettingsState>({ type: 'menu' });
  const [menuIndex, setMenuIndex] = useState(0);
  const [providerIndex, setProviderIndex] = useState(0);
  const [configIndex, setConfigIndex] = useState(0);
  const [terminalPermIndex, setTerminalPermIndex] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [settings, setSettings] = useState<Settings>(loadSettings());
  const [message, setMessage] = useState<string | null>(null);

  const providers = Object.keys(PROVIDER_INFO);
  const configuredProviders = getConfiguredProviders();

  const handleSaveSettings = (newSettings: Settings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
    onSettingsChange();
  };

  useInput((input, key) => {
    // Clear message on any input
    setMessage(null);

    if (key.escape) {
      if (state.type === 'menu') {
        onClose();
      } else if (state.type === 'provider-config') {
        setState({ type: 'provider-list' });
      } else if (state.type === 'api-key-input' || state.type === 'model-input' || state.type === 'base-url-input') {
        setState({ type: 'provider-config', provider: (state as any).provider });
        setInputValue('');
      } else {
        setState({ type: 'menu' });
      }
      return;
    }

    if (state.type === 'menu') {
      if (key.upArrow) {
        setMenuIndex(prev => Math.max(0, prev - 1));
      } else if (key.downArrow) {
        setMenuIndex(prev => Math.min(MENU_ITEMS.length - 1, prev + 1));
      } else if (key.return) {
        if (MENU_ITEMS[menuIndex].id === 'providers') {
          setState({ type: 'provider-list' });
          setProviderIndex(0);
        } else if (MENU_ITEMS[menuIndex].id === 'active') {
          if (configuredProviders.length === 0) {
            setMessage('No providers configured yet. Add an API key first.');
          } else {
            setState({ type: 'provider-list' });
            setProviderIndex(0);
          }
        } else if (MENU_ITEMS[menuIndex].id === 'terminal') {
          setState({ type: 'terminal-permission' });
          // Set initial index based on current setting
          const permOptions = ['ask', 'allow-always', 'deny'];
          setTerminalPermIndex(permOptions.indexOf(settings.terminalPermission));
        }
      }
      return;
    }

    if (state.type === 'provider-list') {
      if (key.upArrow) {
        setProviderIndex(prev => Math.max(0, prev - 1));
      } else if (key.downArrow) {
        setProviderIndex(prev => Math.min(providers.length - 1, prev + 1));
      } else if (key.return) {
        const provider = providers[providerIndex];
        setState({ type: 'provider-config', provider });
        setConfigIndex(0);
      }
      return;
    }

    if (state.type === 'provider-config') {
      const configOptions = ['api-key', 'model', 'base-url', 'set-active', 'back'];
      if (key.upArrow) {
        setConfigIndex(prev => Math.max(0, prev - 1));
      } else if (key.downArrow) {
        setConfigIndex(prev => Math.min(configOptions.length - 1, prev + 1));
      } else if (key.return) {
        const option = configOptions[configIndex];
        const provider = (state as { provider: string }).provider;
        if (option === 'api-key') {
          setInputValue(settings.providers[provider]?.apiKey || '');
          setState({ type: 'api-key-input', provider });
        } else if (option === 'model') {
          setInputValue(settings.providers[provider]?.model || PROVIDER_INFO[provider]?.defaultModel || '');
          setState({ type: 'model-input', provider });
        } else if (option === 'base-url') {
          setInputValue(settings.providers[provider]?.baseUrl || PROVIDER_INFO[provider]?.baseUrl || '');
          setState({ type: 'base-url-input', provider });
        } else if (option === 'set-active') {
          if (!settings.providers[provider]?.apiKey) {
            setMessage('Please configure API key first');
          } else {
            const newSettings = { ...settings, activeProvider: provider };
            handleSaveSettings(newSettings);
            setMessage(`${PROVIDER_INFO[provider]?.name} set as active provider`);
          }
        } else if (option === 'back') {
          setState({ type: 'provider-list' });
        }
      }
      return;
    }

    // Handle input states
    if (state.type === 'api-key-input' || state.type === 'model-input' || state.type === 'base-url-input') {
      if (key.return) {
        const provider = (state as any).provider;
        const currentProviderConfig = settings.providers[provider] || {
          apiKey: '',
          model: PROVIDER_INFO[provider]?.defaultModel,
          baseUrl: PROVIDER_INFO[provider]?.baseUrl,
        };

        let newProviderConfig = { ...currentProviderConfig };
        if (state.type === 'api-key-input') {
          newProviderConfig.apiKey = inputValue;
        } else if (state.type === 'model-input') {
          newProviderConfig.model = inputValue;
        } else if (state.type === 'base-url-input') {
          newProviderConfig.baseUrl = inputValue;
        }

        const newSettings = {
          ...settings,
          providers: {
            ...settings.providers,
            [provider]: newProviderConfig,
          },
        };
        handleSaveSettings(newSettings);
        setMessage('Saved successfully');
        setState({ type: 'provider-config', provider });
        setInputValue('');
      }
    }

    // Terminal permission state
    if (state.type === 'terminal-permission') {
      if (key.upArrow) {
        setTerminalPermIndex(prev => Math.max(0, prev - 1));
      } else if (key.downArrow) {
        setTerminalPermIndex(prev => Math.min(2, prev + 1));
      } else if (key.return) {
        const permissions = ['ask', 'allow-always', 'deny'] as const;
        const selected = permissions[terminalPermIndex];
        const newSettings = { ...settings, terminalPermission: selected };
        handleSaveSettings(newSettings);
        setMessage('Terminal permission updated');
        setState({ type: 'menu' });
      }
      return;
    }
  });

  const renderMenu = () => (
    <>
      {MENU_ITEMS.map((item, index) => {
        const text = `${index === menuIndex ? '▸ ' : '  '}${item.label} - ${item.description}`;
        return (
          <Text key={item.id}>
            <Text color={theme.colors.secondary}>▊</Text>
            <Text backgroundColor={theme.colors.inputBackground}>
              <Text
                color={index === menuIndex ? theme.colors.primary : theme.colors.textDim}
                bold={index === menuIndex}
                backgroundColor={theme.colors.inputBackground}
              >
                {' '}{index === menuIndex ? '▸ ' : '  '}{item.label}
              </Text>
              <Text color={theme.colors.muted} backgroundColor={theme.colors.inputBackground}>
                {' - '}{item.description}
              </Text>
              {' '.repeat(Math.max(0, availableWidth - text.length - 1))}
            </Text>
          </Text>
        );
      })}
    </>
  );

  const renderProviderList = () => (
    <>
      {/* Subtitle */}
      <Text>
        <Text color={theme.colors.secondary}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.text} bold>
          {' '}Select Provider{' '.repeat(Math.max(0, availableWidth - 'Select Provider'.length - 2))}
        </Text>
      </Text>
      
      <Text>
        <Text color={theme.colors.secondary}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>
      
      {providers.map((provider, index) => {
        const info = PROVIDER_INFO[provider];
        const isConfigured = configuredProviders.includes(provider);
        const isActive = settings.activeProvider === provider;
        const statusText = `${isConfigured ? ' [configured]' : ''}${isActive ? ' (active)' : ''}`;
        const text = `${index === providerIndex ? '▸ ' : '  '}${info.name}${statusText}`;
        
        return (
          <Text key={provider}>
            <Text color={theme.colors.secondary}>▊</Text>
            <Text backgroundColor={theme.colors.inputBackground}>
              <Text
                color={index === providerIndex ? theme.colors.primary : theme.colors.textDim}
                bold={index === providerIndex}
                backgroundColor={theme.colors.inputBackground}
              >
                {' '}{index === providerIndex ? '▸ ' : '  '}{info.name}
              </Text>
              {isConfigured && (
                <Text color={theme.colors.success} backgroundColor={theme.colors.inputBackground}> [configured]</Text>
              )}
              {isActive && (
                <Text color={theme.colors.accent} backgroundColor={theme.colors.inputBackground}> (active)</Text>
              )}
              {' '.repeat(Math.max(0, availableWidth - text.length - 1))}
            </Text>
          </Text>
        );
      })}
    </>
  );

  const renderProviderConfig = () => {
    const provider = (state as { provider: string }).provider;
    const info = PROVIDER_INFO[provider];
    const providerConfig = settings.providers[provider];
    const configOptions = [
      { id: 'api-key', label: 'API Key', value: providerConfig?.apiKey ? '••••••••' : 'Not set' },
      { id: 'model', label: 'Model', value: providerConfig?.model || info.defaultModel || 'Default' },
      { id: 'base-url', label: 'Base URL', value: providerConfig?.baseUrl || info.baseUrl || 'Default' },
      { id: 'set-active', label: 'Set as Active', value: '' },
      { id: 'back', label: 'Back', value: '' },
    ];

    return (
      <>
        {/* Subtitle */}
        <Text>
          <Text color={theme.colors.secondary}>▊</Text>
          <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.text} bold>
            {' '}Configure {info.name}{' '.repeat(Math.max(0, availableWidth - `Configure ${info.name}`.length - 2))}
          </Text>
        </Text>
        
        <Text>
          <Text color={theme.colors.secondary}>▊</Text>
          <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
        </Text>
        
        {configOptions.map((option, index) => {
          const text = `${index === configIndex ? '▸ ' : '  '}${option.label}${option.value ? `: ${option.value}` : ''}`;
          return (
            <Text key={option.id}>
              <Text color={theme.colors.secondary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>
                <Text
                  color={index === configIndex ? theme.colors.primary : theme.colors.textDim}
                  bold={index === configIndex}
                  backgroundColor={theme.colors.inputBackground}
                >
                  {' '}{index === configIndex ? '▸ ' : '  '}{option.label}
                </Text>
                {option.value && (
                  <Text color={theme.colors.muted} backgroundColor={theme.colors.inputBackground}>: {option.value}</Text>
                )}
                {' '.repeat(Math.max(0, availableWidth - text.length - 1))}
              </Text>
            </Text>
          );
        })}
      </>
    );
  };

  const renderInput = (label: string, placeholder: string, isSecret: boolean = false) => {
    return (
      <>
        {/* Input label */}
        <Text>
          <Text color={theme.colors.secondary}>▊</Text>
          <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.text} bold>
            {' '}{label}{' '.repeat(Math.max(0, availableWidth - label.length - 2))}
          </Text>
        </Text>
        
        <Text>
          <Text color={theme.colors.secondary}>▊</Text>
          <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
        </Text>
        
        {/* Input field - using native Ink TextInput for this */}
        <Text>
          <Text color={theme.colors.secondary}>▊</Text>
          <Text backgroundColor={theme.colors.inputBackground}>
            {' '}
            <TextInput
              value={inputValue}
              onChange={setInputValue}
              placeholder={placeholder}
              showCursor
              focus
              mask={isSecret ? '*' : undefined}
            />
            {' '.repeat(Math.max(0, availableWidth - inputValue.length - 2))}
          </Text>
        </Text>
        
        <Text>
          <Text color={theme.colors.secondary}>▊</Text>
          <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
        </Text>
        
        <Text>
          <Text color={theme.colors.secondary}>▊</Text>
          <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.textDim}>
            {' '}Press Enter to save, Esc to cancel{' '.repeat(Math.max(0, availableWidth - 'Press Enter to save, Esc to cancel'.length - 2))}
          </Text>
        </Text>
      </>
    );
  };

  const renderTerminalPermission = () => {
    const permissionOptions = [
      { id: 'ask', label: 'Ask Each Time', description: 'Prompt for permission on each terminal command' },
      { id: 'allow-always', label: 'Allow Always', description: 'Always allow terminal access without asking' },
      { id: 'deny', label: 'Deny', description: 'Never allow terminal access' },
    ];

    return (
      <>
        {/* Subtitle */}
        <Text>
          <Text color={theme.colors.secondary}>▊</Text>
          <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.text} bold>
            {' '}Terminal Permissions{' '.repeat(Math.max(0, availableWidth - 'Terminal Permissions'.length - 2))}
          </Text>
        </Text>
        
        <Text>
          <Text color={theme.colors.secondary}>▊</Text>
          <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
        </Text>
        
        <Text>
          <Text color={theme.colors.secondary}>▊</Text>
          <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.textDim}>
            {' '}Current: {settings.terminalPermission === 'ask' ? 'Ask Each Time' : settings.terminalPermission === 'allow-always' ? 'Allow Always' : 'Deny'}{' '.repeat(Math.max(0, availableWidth - `Current: ${settings.terminalPermission === 'ask' ? 'Ask Each Time' : settings.terminalPermission === 'allow-always' ? 'Allow Always' : 'Deny'}`.length - 2))}
          </Text>
        </Text>
        
        <Text>
          <Text color={theme.colors.secondary}>▊</Text>
          <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
        </Text>
        
        {permissionOptions.map((option, index) => {
          const text = `${index === terminalPermIndex ? '▸ ' : '  '}${option.label} - ${option.description}`;
          return (
            <Text key={option.id}>
              <Text color={theme.colors.secondary}>▊</Text>
              <Text backgroundColor={theme.colors.inputBackground}>
                <Text
                  color={index === terminalPermIndex ? theme.colors.primary : theme.colors.textDim}
                  bold={index === terminalPermIndex}
                  backgroundColor={theme.colors.inputBackground}
                >
                  {' '}{index === terminalPermIndex ? '▸ ' : '  '}{option.label}
                </Text>
                <Text color={theme.colors.muted} backgroundColor={theme.colors.inputBackground}>
                  {' - '}{option.description}
                </Text>
                {' '.repeat(Math.max(0, availableWidth - text.length - 1))}
              </Text>
            </Text>
          );
        })}
      </>
    );
  };

  let content;
  if (state.type === 'menu') {
    content = renderMenu();
  } else if (state.type === 'provider-list') {
    content = renderProviderList();
  } else if (state.type === 'provider-config') {
    content = renderProviderConfig();
  } else if (state.type === 'api-key-input') {
    content = renderInput('Enter API Key', 'sk-...', true);
  } else if (state.type === 'model-input') {
    content = renderInput('Enter Model', 'gpt-4');
  } else if (state.type === 'base-url-input') {
    content = renderInput('Enter Base URL', 'https://api.example.com/v1');
  } else if (state.type === 'terminal-permission') {
    content = renderTerminalPermission();
  }

  return (
    <Box flexDirection="column" marginTop={1} flexGrow={1}>
      {/* Top padding */}
      <Text>
        <Text color={theme.colors.secondary}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>

      {/* Title */}
      <Text>
        <Text color={theme.colors.secondary}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.secondary} bold>
          {' '}Settings{' '.repeat(Math.max(0, availableWidth - 'Settings'.length - 2))}
        </Text>
      </Text>

      {/* Empty line */}
      <Text>
        <Text color={theme.colors.secondary}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>

      {/* Content */}
      {content}

      {/* Message */}
      {message && (
        <>
          <Text>
            <Text color={theme.colors.secondary}>▊</Text>
            <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
          </Text>
          <Text>
            <Text color={theme.colors.secondary}>▊</Text>
            <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.success}>
              {' '}{message}{' '.repeat(Math.max(0, availableWidth - message.length - 2))}
            </Text>
          </Text>
        </>
      )}

      {/* Empty line */}
      <Text>
        <Text color={theme.colors.secondary}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>

      {/* Footer */}
      <Text>
        <Text color={theme.colors.secondary}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.textDim}>
          {' '}↑↓ navigate • Enter select • Esc back{' '.repeat(Math.max(0, availableWidth - '↑↓ navigate • Enter select • Esc back'.length - 2))}
        </Text>
      </Text>

      {/* Bottom padding */}
      <Text>
        <Text color={theme.colors.secondary}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>
    </Box>
  );
};
