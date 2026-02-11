import React from 'react';
import { Box, Text } from 'ink';

interface OutputDisplayProps {
  output: string;
  copiedToClipboard?: boolean;
}

export const OutputDisplay: React.FC<OutputDisplayProps> = ({
  output,
  copiedToClipboard = false,
}) => {
  if (!output) return null;

  return (
    <Box flexDirection="column" marginY={1}>
      <Box marginBottom={1}>
        <Text bold color="green">
          Generated Output:
        </Text>
      </Box>
      <Box
        borderStyle="single"
        borderColor="green"
        paddingX={1}
        paddingY={1}
      >
        <Text>{output}</Text>
      </Box>
      {copiedToClipboard && (
        <Box marginTop={1}>
          <Text color="green">✓ Copied to clipboard</Text>
        </Box>
      )}
    </Box>
  );
};