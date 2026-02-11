import React from 'react';
import { Box, Text, useStdout } from 'ink';
import { Theme } from '../utils/themes.js';

interface TerminalPermissionDialogProps {
  theme: Theme;
  command: string;
  selectedIndex: number;
  onResponse: (permission: 'allow-once' | 'allow-always' | 'deny') => void;
}

export const TerminalPermissionDialog: React.FC<TerminalPermissionDialogProps> = ({
  theme,
  command,
  selectedIndex,
  onResponse,
}) => {
  const { stdout } = useStdout();
  const termWidth = stdout?.columns || 80;
  const availableWidth = termWidth - 5;

  const options = [
    { label: 'Allow Once', value: 'allow-once' as const },
    { label: 'Allow Always', value: 'allow-always' as const },
    { label: 'Deny', value: 'deny' as const },
  ];

  return (
    <Box flexDirection="column" marginTop={1} flexGrow={1}>
      {/* Top padding */}
      <Text>
        <Text color={theme.colors.warning}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>

      {/* Title */}
      <Text>
        <Text color={theme.colors.warning}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.warning} bold>
          {' '}Terminal Permission Required{' '.repeat(Math.max(0, availableWidth - 'Terminal Permission Required'.length - 2))}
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
        <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.text}>
          {' '}Nexus needs to run the following command:{' '.repeat(Math.max(0, availableWidth - 'Nexus needs to run the following command:'.length - 2))}
        </Text>
      </Text>

      {/* Empty line */}
      <Text>
        <Text color={theme.colors.warning}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>

      {/* Command */}
      <Text>
        <Text color={theme.colors.warning}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.accent}>
          {' '}{command}{' '.repeat(Math.max(0, availableWidth - command.length - 2))}
        </Text>
      </Text>

      {/* Empty line */}
      <Text>
        <Text color={theme.colors.warning}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>

      {/* Options */}
      {options.map((option, index) => {
        const text = `${index === selectedIndex ? '▸ ' : '  '}${option.label}`;
        return (
          <Text key={option.value}>
            <Text color={theme.colors.warning}>▊</Text>
            <Text backgroundColor={theme.colors.inputBackground}>
              <Text
                color={index === selectedIndex ? theme.colors.primary : theme.colors.textDim}
                bold={index === selectedIndex}
                backgroundColor={theme.colors.inputBackground}
              >
                {' '}{index === selectedIndex ? '▸ ' : '  '}{option.label}
              </Text>
              {' '.repeat(Math.max(0, availableWidth - text.length - 1))}
            </Text>
          </Text>
        );
      })}

      {/* Empty line */}
      <Text>
        <Text color={theme.colors.warning}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>

      {/* Footer */}
      <Text>
        <Text color={theme.colors.warning}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.textDim}>
          {' '}↑↓ navigate • Enter confirm • Esc deny{' '.repeat(Math.max(0, availableWidth - '↑↓ navigate • Enter confirm • Esc deny'.length - 2))}
        </Text>
      </Text>

      {/* Bottom padding */}
      <Text>
        <Text color={theme.colors.warning}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>
    </Box>
  );
};
