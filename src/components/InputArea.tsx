import React, { useState, useEffect } from 'react';
import { Box, Text, useInput } from 'ink';

interface InputAreaProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  placeholder?: string;
  onExitWithCommand?: () => void;
}

export const InputArea: React.FC<InputAreaProps> = ({
  value,
  onChange,
  onSubmit,
  disabled = false,
  placeholder = 'Describe what you did in simple words...',
  onExitWithCommand,
}) => {
  const [cursorPosition, setCursorPosition] = useState(0);

  useInput(
    (input, key) => {
      if (disabled) return;

      // Handle Ctrl+G (char code 7) and Ctrl+H (char code 8)
      if (key.ctrl && input === '\u0007' && onExitWithCommand) {
        onExitWithCommand();
        return;
      }
      
      if (key.ctrl && input === '\b' && onExitWithCommand) {
        onExitWithCommand();
        return;
      }

      if (key.return) {
        onSubmit();
        return;
      }

      if (key.escape) {
        process.exit(0);
        return;
      }

      if (key.tab) {
        // Insert 2 spaces for tab
        const newValue = value.slice(0, cursorPosition) + '  ' + value.slice(cursorPosition);
        onChange(newValue);
        setCursorPosition(cursorPosition + 2);
        return;
      }

      if (key.backspace || key.delete) {
        if (cursorPosition > 0) {
          const newValue = value.slice(0, cursorPosition - 1) + value.slice(cursorPosition);
          onChange(newValue);
          setCursorPosition(cursorPosition - 1);
        }
        return;
      }

      if (key.leftArrow) {
        if (cursorPosition > 0) {
          setCursorPosition(cursorPosition - 1);
        }
        return;
      }

      if (key.rightArrow) {
        if (cursorPosition < value.length) {
          setCursorPosition(cursorPosition + 1);
        }
        return;
      }

      if (key.upArrow || key.downArrow) {
        return;
      }

      if (input) {
        const newValue = value.slice(0, cursorPosition) + input + value.slice(cursorPosition);
        onChange(newValue);
        setCursorPosition(cursorPosition + input.length);
      }
    },
    { isActive: !disabled }
  );

  // Reset cursor when value changes externally
  useEffect(() => {
    if (cursorPosition > value.length) {
      setCursorPosition(value.length);
    }
  }, [value, cursorPosition]);

  return (
    <Box flexDirection="row">
      {/* Left accent line */}
      <Box flexDirection="column" paddingRight={1}>
        <Text color="cyan">│</Text>
      </Box>
      
      {/* Input area */}
      <Box
        flexDirection="column"
        flexGrow={1}
        paddingY={1}
      >
        {value ? (
          value.split('\n').map((line, index) => (
            <Text key={index}>{line}</Text>
          ))
        ) : (
          <Text dimColor color="gray">
            {placeholder}
          </Text>
        )}
      </Box>
    </Box>
  );
};