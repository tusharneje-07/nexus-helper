import React from 'react';
import { Box, Text, useStdout } from 'ink';
import { Theme } from '../utils/themes.js';
import { GitDiffResult } from '../utils/git.js';

interface DiffViewerProps {
  theme: Theme;
  diffResult: GitDiffResult;
}

export const DiffViewer: React.FC<DiffViewerProps> = ({ theme, diffResult }) => {
  const { stdout } = useStdout();
  const termWidth = stdout?.columns || 80;
  const availableWidth = termWidth - 5;

  const { stats, files, diff } = diffResult;

  // Parse diff into lines with proper coloring
  const diffLines = diff.split('\n').slice(0, 15); // Show first 15 lines only

  const getLineColor = (line: string): string => {
    if (line.startsWith('+') && !line.startsWith('+++')) {
      return theme.colors.success; // Green for additions
    } else if (line.startsWith('-') && !line.startsWith('---')) {
      return theme.colors.error; // Red for deletions
    } else if (line.startsWith('@@')) {
      return theme.colors.accent; // Cyan for line numbers
    } else if (line.startsWith('diff --git')) {
      return theme.colors.primary; // Blue for file headers
    } else {
      return theme.colors.textDim; // Muted for context
    }
  };

  return (
    <Box flexDirection="column" marginTop={1} flexGrow={1}>
      {/* Top padding */}
      <Text>
        <Text color={theme.colors.accent}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>

      {/* Title */}
      <Text>
        <Text color={theme.colors.accent}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.accent} bold>
          {' '}Changes Preview{' '.repeat(Math.max(0, availableWidth - 'Changes Preview'.length - 2))}
        </Text>
      </Text>

      {/* Empty line */}
      <Text>
        <Text color={theme.colors.accent}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>

      {/* Stats */}
      <Text>
        <Text color={theme.colors.accent}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>
          <Text color={theme.colors.text} backgroundColor={theme.colors.inputBackground}>
            {' '}{stats.filesChanged} files changed
          </Text>
          <Text color={theme.colors.success} backgroundColor={theme.colors.inputBackground}>
            {', '}{stats.insertions} insertions(+)
          </Text>
          <Text color={theme.colors.error} backgroundColor={theme.colors.inputBackground}>
            {', '}{stats.deletions} deletions(-)
          </Text>
          {' '.repeat(Math.max(0, availableWidth - `${stats.filesChanged} files changed, ${stats.insertions} insertions(+), ${stats.deletions} deletions(-)`.length - 2))}
        </Text>
      </Text>

      {/* Empty line */}
      <Text>
        <Text color={theme.colors.accent}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>

      {/* Files list */}
      <Text>
        <Text color={theme.colors.accent}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.secondary} bold>
          {' '}Modified files:{' '.repeat(Math.max(0, availableWidth - 'Modified files:'.length - 2))}
        </Text>
      </Text>

      {files.slice(0, 10).map((file) => {
        return (
          <Text key={file}>
            <Text color={theme.colors.accent}>▊</Text>
            <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.text}>
              {' '}{file}{' '.repeat(Math.max(0, availableWidth - file.length - 2))}
            </Text>
          </Text>
        );
      })}

      {files.length > 10 && (
        <Text>
          <Text color={theme.colors.accent}>▊</Text>
          <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.muted}>
            {' '}... and {files.length - 10} more files{' '.repeat(Math.max(0, availableWidth - `... and ${files.length - 10} more files`.length - 2))}
          </Text>
        </Text>
      )}

      {/* Empty line */}
      <Text>
        <Text color={theme.colors.accent}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>

      {/* Diff preview header */}
      <Text>
        <Text color={theme.colors.accent}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.secondary} bold>
          {' '}Diff preview (first 50 lines):{' '.repeat(Math.max(0, availableWidth - 'Diff preview (first 50 lines):'.length - 2))}
        </Text>
      </Text>

      {/* Empty line */}
      <Text>
        <Text color={theme.colors.accent}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>

      {/* Diff lines */}
      {diffLines.map((line, index) => {
        const color = getLineColor(line);
        const truncatedLine = line.length > availableWidth - 4
          ? line.substring(0, availableWidth - 7) + '...'
          : line;
        
        return (
          <Text key={index}>
            <Text color={theme.colors.accent}>▊</Text>
            <Text backgroundColor={theme.colors.inputBackground} color={color}>
              {' '}{truncatedLine}{' '.repeat(Math.max(0, availableWidth - truncatedLine.length - 2))}
            </Text>
          </Text>
        );
      })}

      {diff.split('\n').length > 50 && (
        <>
          {/* Empty line */}
          <Text>
            <Text color={theme.colors.accent}>▊</Text>
            <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
          </Text>
          
          <Text>
            <Text color={theme.colors.accent}>▊</Text>
            <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.muted}>
              {' '}... {diff.split('\n').length - 50} more lines{' '.repeat(Math.max(0, availableWidth - `... ${diff.split('\n').length - 50} more lines`.length - 2))}
            </Text>
          </Text>
        </>
      )}

      {/* Empty line */}
      <Text>
        <Text color={theme.colors.accent}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>

      {/* Footer */}
      <Text>
        <Text color={theme.colors.accent}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground} color={theme.colors.textDim}>
          {' '}Press Enter to generate commit message{' '.repeat(Math.max(0, availableWidth - 'Press Enter to generate commit message'.length - 2))}
        </Text>
      </Text>

      {/* Bottom padding */}
      <Text>
        <Text color={theme.colors.accent}>▊</Text>
        <Text backgroundColor={theme.colors.inputBackground}>{' '.repeat(availableWidth)}</Text>
      </Text>
    </Box>
  );
};
