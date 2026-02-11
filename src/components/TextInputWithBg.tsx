import React, { useState, useEffect } from 'react';
import { Box, Text, useInput, useStdout } from 'ink';

interface TextInputWithBgProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  focus?: boolean;
  backgroundColor?: string;
  textColor?: string;
  placeholderColor?: string;
  borderColor?: string;
}

export const TextInputWithBg: React.FC<TextInputWithBgProps> = ({
  value,
  onChange,
  placeholder = '',
  focus = true,
  backgroundColor,
  textColor,
  placeholderColor,
  borderColor,
}) => {
  const { stdout } = useStdout();
  const [cursorOffset, setCursorOffset] = useState(value.length);
  const [cursorVisible, setCursorVisible] = useState(true);

  // Get terminal width and calculate available width
  // Terminal width - outer paddingX (2*2=4) - left border (1) = available width
  const termWidth = stdout?.columns || 80;
  const availableWidth = termWidth - 5;

  // Cursor blink effect
  useEffect(() => {
    if (!focus) return;
    const interval = setInterval(() => {
      setCursorVisible(v => !v);
    }, 530);
    return () => clearInterval(interval);
  }, [focus]);

  // Reset cursor position when value is cleared
  useEffect(() => {
    if (value.length === 0) {
      setCursorOffset(0);
    }
  }, [value]);

  useInput((input, key) => {
    if (!focus) return;

    if (key.leftArrow) {
      setCursorOffset(Math.max(0, cursorOffset - 1));
      return;
    }

    if (key.rightArrow) {
      setCursorOffset(Math.min(value.length, cursorOffset + 1));
      return;
    }

    if (key.backspace || key.delete) {
      if (cursorOffset > 0) {
        const newValue = value.slice(0, cursorOffset - 1) + value.slice(cursorOffset);
        onChange(newValue);
        setCursorOffset(cursorOffset - 1);
      }
      return;
    }

    // Ignore control keys
    if (key.ctrl || key.meta || key.escape || key.return || key.tab || key.upArrow || key.downArrow) {
      return;
    }

    // Add character at cursor position
    if (input && input.length === 1) {
      const newValue = value.slice(0, cursorOffset) + input + value.slice(cursorOffset);
      onChange(newValue);
      setCursorOffset(cursorOffset + 1);
    }
  }, { isActive: focus });

  const showPlaceholder = value.length === 0;
  
  // Build the display with cursor
  let beforeCursor: string;
  let cursorChar: string;
  let afterCursor: string;
  
  if (showPlaceholder) {
    beforeCursor = '';
    cursorChar = placeholder[0] || ' ';
    afterCursor = placeholder.slice(1);
  } else {
    beforeCursor = value.slice(0, cursorOffset);
    cursorChar = value[cursorOffset] || ' ';
    afterCursor = value.slice(cursorOffset + 1);
  }

  // Calculate content length (1 space padding + text content)
  const contentLength = 1 + beforeCursor.length + 1 + afterCursor.length;
  const remainingWidth = Math.max(0, availableWidth - contentLength);

  // Build a single continuous line with background color that spans entire width
  // Format: [space][beforeCursor][cursor][afterCursor][padding spaces]
  const paddingSpaces = ' '.repeat(remainingWidth);
  
  // Create full-width empty lines for vertical padding
  const emptyLine = ' '.repeat(availableWidth);
  
  // Thick left border character
  const leftBorder = '▊';

  return (
    <Box flexGrow={1} flexDirection="column">
      {/* Top padding line with left border */}
      <Text>
        <Text color={borderColor}>{leftBorder}</Text>
        <Text backgroundColor={backgroundColor}>{emptyLine}</Text>
      </Text>
      
      {/* Main input line with left border */}
      <Text>
        <Text color={borderColor}>{leftBorder}</Text>
        <Text backgroundColor={backgroundColor}>
          {' '}
          <Text color={showPlaceholder ? placeholderColor : textColor} backgroundColor={backgroundColor}>
            {beforeCursor}
          </Text>
          {focus && cursorVisible ? (
            <Text backgroundColor={textColor} color={backgroundColor}>
              {cursorChar}
            </Text>
          ) : (
            <Text color={showPlaceholder ? placeholderColor : textColor} backgroundColor={backgroundColor}>
              {cursorChar}
            </Text>
          )}
          <Text color={showPlaceholder ? placeholderColor : textColor} backgroundColor={backgroundColor}>
            {afterCursor}
          </Text>
          {paddingSpaces}
        </Text>
      </Text>
      
      {/* Bottom padding line with left border */}
      <Text>
        <Text color={borderColor}>{leftBorder}</Text>
        <Text backgroundColor={backgroundColor}>{emptyLine}</Text>
      </Text>
    </Box>
  );
};
