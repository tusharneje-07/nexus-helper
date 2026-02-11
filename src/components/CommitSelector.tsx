import React from 'react';
import { Box, Text, useStdout } from 'ink';
import { Theme } from '../utils/themes.js';
import { GitCommit } from '../utils/git.js';

interface CommitSelectorProps {
  theme: Theme;
  commits: GitCommit[];
  selectedIndex: number;
  onSelect: (commit: GitCommit) => void;
  onCancel: () => void;
}

export const CommitSelector: React.FC<CommitSelectorProps> = ({
  theme,
  commits,
  selectedIndex,
}) => {
  const { stdout } = useStdout();
  const termWidth = stdout?.columns || 80;
  const availableWidth = termWidth - 5;

  return (
    <Box flexDirection="column" marginTop={1} flexGrow={1}>
      {/* Top padding */}
      <Text>
        <Text color={theme.colors.primary}>█</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>

      {/* Title */}
      <Text>
        <Text color={theme.colors.primary}>█</Text>
        <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.primary} bold>
          {' '}Select base commit for diff{' '.repeat(Math.max(0, availableWidth - 'Select base commit for diff'.length - 2))}
        </Text>
      </Text>

      {/* Empty line */}
      <Text>
        <Text color={theme.colors.primary}>█</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>

      {/* Commits list */}
      {commits.map((commit, index) => {
        const displayText = `${commit.shortHash} - ${commit.message}`;
        const truncatedText = displayText.length > availableWidth - 10 
          ? displayText.substring(0, availableWidth - 13) + '...'
          : displayText;
        const prefix = index === selectedIndex ? '▸ ' : '  ';
        const fullText = `${prefix}${truncatedText}`;
        
        return (
          <Text key={commit.hash}>
            <Text color={theme.colors.primary}>█</Text>
            <Text backgroundColor={theme.colors.inputBackground}>
              <Text
                color={index === selectedIndex ? theme.colors.accent : theme.colors.textDim}
                bold={index === selectedIndex}
                backgroundColor={theme.colors.inputBackground}
              >
                {' '}{prefix}{truncatedText}
              </Text>
              {' '.repeat(Math.max(0, availableWidth - fullText.length - 1))}
            </Text>
          </Text>
        );
      })}

      {/* Empty line */}
      <Text>
        <Text color={theme.colors.primary}>█</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>

      {/* Footer */}
      <Text>
        <Text color={theme.colors.primary}>█</Text>
        <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.textDim}>
          {' '}↑↓ navigate • Enter select • Esc cancel{' '.repeat(Math.max(0, availableWidth - '↑↓ navigate • Enter select • Esc cancel'.length - 2))}
        </Text>
      </Text>

      {/* Bottom padding */}
      <Text>
        <Text color={theme.colors.primary}>█</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>
    </Box>
  );
};
