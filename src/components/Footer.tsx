import React, { useState, useEffect } from 'react';
import { Box, Text } from 'ink';

interface FooterProps {
  isGenerating?: boolean;
  hasOutput?: boolean;
}

export const Footer: React.FC<FooterProps> = ({
  isGenerating = false,
  hasOutput = false,
}) => {
  const [frame, setFrame] = useState(0);
  
  // Block-style loading animation frames
  const frames = [
    '▱▱▱▱▱',
    '▰▱▱▱▱',
    '▰▰▱▱▱',
    '▰▰▰▱▱',
    '▰▰▰▰▱',
    '▰▰▰▰▰',
    '▱▰▰▰▰',
    '▱▱▰▰▰',
    '▱▱▱▰▰',
    '▱▱▱▱▰',
  ];
  
  useEffect(() => {
    if (!isGenerating) return;
    
    const interval = setInterval(() => {
      setFrame((prev) => (prev + 1) % frames.length);
    }, 100);
    
    return () => clearInterval(interval);
  }, [isGenerating]);

  return (
    <Box 
      flexDirection="row" 
      justifyContent="flex-end"
      marginTop={1}
    >
      {isGenerating ? (
        <Box flexDirection="row">
          <Text color="cyan">{frames[frame]}</Text>
          <Text color="gray">  </Text>
          <Text color="gray">esc</Text>
          <Text color="gray"> interrupt</Text>
        </Box>
      ) : (
        <Box flexDirection="row">
          <Text color="gray">esc</Text>
          <Text color="gray"> exit  </Text>
          
          <Text color="gray">enter</Text>
          <Text color="gray"> generate  </Text>
          
          {hasOutput && (
            <>
              <Text color="yellow">ctrl+g</Text>
              <Text color="gray"> copy & exit</Text>
            </>
          )}
        </Box>
      )}
    </Box>
  );
};