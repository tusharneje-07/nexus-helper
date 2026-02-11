import React from 'react';
import { Box, Text } from 'ink';
import { Theme } from '../utils/themes.js';

interface StyledBoxProps {
  children: React.ReactNode;
  theme: Theme;
  variant?: 'default' | 'input' | 'error' | 'success' | 'info';
  borderColor?: string;
  noBorder?: boolean;
  paddingX?: number;
  paddingY?: number;
  marginTop?: number;
  marginBottom?: number;
}

/**
 * A styled box component that provides consistent theming
 * Note: True background colors for boxes are limited in terminal environments
 * This component uses borders and text colors for visual distinction
 */
export const StyledBox: React.FC<StyledBoxProps> = ({
  children,
  theme,
  variant = 'default',
  borderColor,
  noBorder = false,
  paddingX = 2,
  paddingY = 1,
  marginTop,
  marginBottom,
}) => {
  const getBorderColor = () => {
    if (borderColor) return borderColor;
    switch (variant) {
      case 'input':
        return theme.colors.borderFocus;
      case 'error':
        return theme.colors.error;
      case 'success':
        return theme.colors.success;
      case 'info':
        return theme.colors.secondary;
      default:
        return theme.colors.border;
    }
  };

  return (
    <Box
      borderStyle={noBorder ? undefined : 'round'}
      borderColor={noBorder ? undefined : getBorderColor()}
      paddingX={paddingX}
      paddingY={paddingY}
      marginTop={marginTop}
      marginBottom={marginBottom}
      flexDirection="column"
    >
      {children}
    </Box>
  );
};

interface KeyHintProps {
  keyName: string;
  description: string;
  theme: Theme;
  variant?: 'primary' | 'warning' | 'success' | 'secondary';
}

/**
 * A component for displaying keyboard shortcuts
 */
export const KeyHint: React.FC<KeyHintProps> = ({
  keyName,
  description,
  theme,
  variant = 'primary',
}) => {
  const getColor = () => {
    switch (variant) {
      case 'warning':
        return theme.colors.warning;
      case 'success':
        return theme.colors.success;
      case 'secondary':
        return theme.colors.secondary;
      default:
        return theme.colors.primary;
    }
  };

  return (
    <Box flexDirection="row">
      <Text bold color={getColor()}>{keyName}</Text>
      <Text color={theme.colors.textDim}> {description}</Text>
    </Box>
  );
};

interface ListItemProps {
  label: string;
  description?: string;
  isSelected?: boolean;
  isActive?: boolean;
  theme: Theme;
}

/**
 * A component for displaying list items with selection state
 */
export const ListItem: React.FC<ListItemProps> = ({
  label,
  description,
  isSelected = false,
  isActive = false,
  theme,
}) => {
  return (
    <Box flexDirection="row">
      <Text
        color={isSelected ? theme.colors.primary : theme.colors.textDim}
        bold={isSelected}
      >
        {isSelected ? '▸ ' : '  '}
        {label}
      </Text>
      {isActive && (
        <Text color={theme.colors.accent}> (current)</Text>
      )}
      {description && (
        <Text color={theme.colors.muted}> - {description}</Text>
      )}
    </Box>
  );
};
