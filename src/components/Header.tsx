import React from 'react';
import { Box, Text } from 'ink';
import { Theme } from '../utils/themes.js';

interface HeaderProps {
  theme: Theme;
  provider?: string;
  model?: string;
}

export const Header: React.FC<HeaderProps> = ({ theme, provider, model }) => {
  return (
    <Box flexDirection="row" justifyContent="space-between" marginBottom={1}>
      <Box flexDirection="row">
        <Text bold color={theme.colors.primary}>Nexus</Text>
        <Text color={theme.colors.muted}> - Git CLI Assistant</Text>
      </Box>
      {provider && (
        <Box flexDirection="row">
          <Text color={theme.colors.muted}>Provider: </Text>
          <Text bold color={theme.colors.secondary}>{provider}</Text>
          {model && (
            <>
              <Text color={theme.colors.muted}> | Model: </Text>
              <Text color={theme.colors.accent}>{model}</Text>
            </>
          )}
        </Box>
      )}
    </Box>
  );
};
