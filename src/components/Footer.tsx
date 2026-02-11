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
  
  // Animation frames for loading
  const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
  
  useEffect(() => {
    if (!isGenerating) return;
    
    const interval = setInterval(() => {
      setFrame((prev) => (prev + 1) % frames.length);
    }, 80);
    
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
          <Text color="gray">enter</Text>
          <Text color="gray"> generate  </Text>
          
          {hasOutput && (
            <>
              <Text color="gray">ctrl+g</Text>
              <Text color="gray"> copy  </Text>
            </>
          )}
          
          <Text color="gray">esc</Text>
          <Text color="gray"> exit</Text>
        </Box>
      )}
    </Box>
  );
};