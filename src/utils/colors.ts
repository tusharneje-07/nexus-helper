// Convert hex color to nearest terminal 256 color code
export function hexToTerm256(hex: string): number {
  if (!hex.startsWith('#') || hex.length !== 7) {
    return 7; // Default to white
  }
  
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  
  // Check for grayscale
  if (r === g && g === b) {
    if (r < 8) return 16;
    if (r > 248) return 231;
    return Math.round((r - 8) / 247 * 24) + 232;
  }
  
  // Convert to 6x6x6 color cube
  const rIndex = Math.round(r / 255 * 5);
  const gIndex = Math.round(g / 255 * 5);
  const bIndex = Math.round(b / 255 * 5);
  
  return 16 + 36 * rIndex + 6 * gIndex + bIndex;
}

// Convert hex to blessed color format
export function hexToBlessed(hex: string): string {
  const code = hexToTerm256(hex);
  return code.toString();
}

// Get ANSI color code for blessed tags
export function getColorTag(hex: string): string {
  const code = hexToTerm256(hex);
  return `#${code.toString(16).padStart(2, '0')}`;
}
