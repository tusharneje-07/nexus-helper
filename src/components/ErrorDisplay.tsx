import React from 'react';
import { Box, Text } from 'ink';

interface ErrorDisplayProps {
  error: string;
}

export const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ error }) => {
  return (
    <Box flexDirection="column" marginY={1}>
      <Box borderStyle="single" borderColor="red" paddingX={1} paddingY={1}>
        <Text color="red">✗ {error}</Text>
      </Box>
    </Box>
  );
};