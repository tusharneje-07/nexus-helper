export interface Theme {
  name: string;
  description: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    success: string;
    error: string;
    warning: string;
    muted: string;
    text: string;
    textDim: string;
    background: string;
    backgroundAlt: string;
    border: string;
    borderFocus: string;
    cursor: string;
    inputBackground: string;
    highlight: string;
  };
}

// Blessed uses different color format - hex colors or named colors
export const themes: Theme[] = [
  {
    name: 'opencode',
    description: 'OpenCode-inspired dark theme',
    colors: {
      primary: '#D19A66',
      secondary: '#61AFEF',
      accent: '#C678DD',
      success: '#98C379',
      error: '#E06C75',
      warning: '#E5C07B',
      muted: '#5C6370',
      text: '#ABB2BF',
      textDim: '#636D83',
      background: '#21252B',
      backgroundAlt: '#282C34',
      border: '#3E4451',
      borderFocus: '#D19A66',
      cursor: '#528BFF',
      inputBackground: '#1B1D22',
      highlight: '#2C323C',
    },
  },
  {
    name: 'dracula',
    description: 'Dracula color scheme',
    colors: {
      primary: '#BD93F9',
      secondary: '#8BE9FD',
      accent: '#FF79C6',
      success: '#50FA7B',
      error: '#FF5555',
      warning: '#FFB86C',
      muted: '#6272A4',
      text: '#F8F8F2',
      textDim: '#6272A4',
      background: '#282A36',
      backgroundAlt: '#21222C',
      border: '#44475A',
      borderFocus: '#BD93F9',
      cursor: '#F8F8F2',
      inputBackground: '#1E1F29',
      highlight: '#44475A',
    },
  },
  {
    name: 'nord',
    description: 'Arctic, north-bluish theme',
    colors: {
      primary: '#88C0D0',
      secondary: '#81A1C1',
      accent: '#B48EAD',
      success: '#A3BE8C',
      error: '#BF616A',
      warning: '#EBCB8B',
      muted: '#4C566A',
      text: '#ECEFF4',
      textDim: '#616E88',
      background: '#2E3440',
      backgroundAlt: '#3B4252',
      border: '#4C566A',
      borderFocus: '#88C0D0',
      cursor: '#D8DEE9',
      inputBackground: '#242933',
      highlight: '#434C5E',
    },
  },
  {
    name: 'tokyo-night',
    description: 'Tokyo Night color palette',
    colors: {
      primary: '#7AA2F7',
      secondary: '#BB9AF7',
      accent: '#FF9E64',
      success: '#9ECE6A',
      error: '#F7768E',
      warning: '#E0AF68',
      muted: '#565F89',
      text: '#C0CAF5',
      textDim: '#565F89',
      background: '#1A1B26',
      backgroundAlt: '#24283B',
      border: '#3B4261',
      borderFocus: '#7AA2F7',
      cursor: '#C0CAF5',
      inputBackground: '#16161E',
      highlight: '#292E42',
    },
  },
  {
    name: 'gruvbox',
    description: 'Retro groove color scheme',
    colors: {
      primary: '#FE8019',
      secondary: '#FABD2F',
      accent: '#D3869B',
      success: '#B8BB26',
      error: '#FB4934',
      warning: '#FABD2F',
      muted: '#928374',
      text: '#EBDBB2',
      textDim: '#7C6F64',
      background: '#1D2021',
      backgroundAlt: '#282828',
      border: '#3C3836',
      borderFocus: '#FE8019',
      cursor: '#EBDBB2',
      inputBackground: '#171819',
      highlight: '#3C3836',
    },
  },
  {
    name: 'catppuccin',
    description: 'Soothing pastel theme',
    colors: {
      primary: '#CBA6F7',
      secondary: '#89B4FA',
      accent: '#F38BA8',
      success: '#A6E3A1',
      error: '#F38BA8',
      warning: '#FAB387',
      muted: '#6C7086',
      text: '#CDD6F4',
      textDim: '#6C7086',
      background: '#1E1E2E',
      backgroundAlt: '#313244',
      border: '#45475A',
      borderFocus: '#CBA6F7',
      cursor: '#F5E0DC',
      inputBackground: '#181825',
      highlight: '#45475A',
    },
  },
  {
    name: 'monokai',
    description: 'Classic Monokai theme',
    colors: {
      primary: '#F92672',
      secondary: '#66D9EF',
      accent: '#AE81FF',
      success: '#A6E22E',
      error: '#F92672',
      warning: '#FD971F',
      muted: '#75715E',
      text: '#F8F8F2',
      textDim: '#75715E',
      background: '#272822',
      backgroundAlt: '#3E3D32',
      border: '#49483E',
      borderFocus: '#F92672',
      cursor: '#F8F8F2',
      inputBackground: '#1E1F1C',
      highlight: '#3E3D32',
    },
  },
  {
    name: 'github-dark',
    description: 'GitHub dark mode colors',
    colors: {
      primary: '#58A6FF',
      secondary: '#79C0FF',
      accent: '#D2A8FF',
      success: '#56D364',
      error: '#F85149',
      warning: '#D29922',
      muted: '#8B949E',
      text: '#C9D1D9',
      textDim: '#6E7681',
      background: '#0D1117',
      backgroundAlt: '#161B22',
      border: '#30363D',
      borderFocus: '#58A6FF',
      cursor: '#C9D1D9',
      inputBackground: '#090D13',
      highlight: '#21262D',
    },
  },
  {
    name: 'solarized-dark',
    description: 'Precision colors for machines and people',
    colors: {
      primary: '#268BD2',
      secondary: '#2AA198',
      accent: '#D33682',
      success: '#859900',
      error: '#DC322F',
      warning: '#B58900',
      muted: '#657B83',
      text: '#93A1A1',
      textDim: '#586E75',
      background: '#002B36',
      backgroundAlt: '#073642',
      border: '#094959',
      borderFocus: '#268BD2',
      cursor: '#839496',
      inputBackground: '#00232D',
      highlight: '#073642',
    },
  },
  {
    name: 'one-dark',
    description: 'Atom One Dark theme',
    colors: {
      primary: '#61AFEF',
      secondary: '#56B6C2',
      accent: '#C678DD',
      success: '#98C379',
      error: '#E06C75',
      warning: '#E5C07B',
      muted: '#5C6370',
      text: '#ABB2BF',
      textDim: '#4B5263',
      background: '#282C34',
      backgroundAlt: '#21252B',
      border: '#3E4451',
      borderFocus: '#61AFEF',
      cursor: '#528BFF',
      inputBackground: '#1E2127',
      highlight: '#2C313C',
    },
  },
];

export function getTheme(name: string): Theme {
  const theme = themes.find(t => t.name.toLowerCase() === name.toLowerCase());
  return theme || themes[0]; // Default to opencode theme
}

export function getThemeByIndex(index: number): Theme {
  return themes[index] || themes[0];
}

export const defaultTheme = themes[0]; // Default to opencode theme
