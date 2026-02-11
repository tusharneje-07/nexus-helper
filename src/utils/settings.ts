import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';
import { resolve } from 'path';
import { homedir } from 'os';

export interface ProviderConfig {
  apiKey: string;
  model?: string;
  baseUrl?: string;
}

export type TerminalPermission = 'allow-always' | 'ask' | 'deny';

export interface Settings {
  activeProvider: string;
  theme: string;
  terminalPermission: TerminalPermission;
  providers: {
    [key: string]: ProviderConfig;
  };
}

const CONFIG_DIR = resolve(homedir(), '.nexus');
const SETTINGS_FILE = resolve(CONFIG_DIR, 'settings.json');

const DEFAULT_SETTINGS: Settings = {
  activeProvider: 'openai',
  theme: 'opencode',
  terminalPermission: 'ask',
  providers: {},
};

// Available providers with their display names and default models
export const PROVIDER_INFO: { [key: string]: { name: string; defaultModel: string; baseUrl?: string } } = {
  openai: {
    name: 'OpenAI',
    defaultModel: 'gpt-4',
  },
  groq: {
    name: 'Groq',
    defaultModel: 'llama-3.3-70b-versatile',
    baseUrl: 'https://api.groq.com/openai/v1',
  },
  nvidia: {
    name: 'NVIDIA NIM',
    defaultModel: 'meta/llama-3.1-70b-instruct',
    baseUrl: 'https://integrate.api.nvidia.com/v1',
  },
  anthropic: {
    name: 'Anthropic',
    defaultModel: 'claude-3-5-sonnet-20241022',
  },
  xai: {
    name: 'xAI (Grok)',
    defaultModel: 'grok-beta',
    baseUrl: 'https://api.x.ai/v1',
  },
  together: {
    name: 'Together AI',
    defaultModel: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    baseUrl: 'https://api.together.xyz/v1',
  },
  openrouter: {
    name: 'OpenRouter',
    defaultModel: 'openai/gpt-4-turbo',
    baseUrl: 'https://openrouter.ai/api/v1',
  },
  ollama: {
    name: 'Ollama (Local)',
    defaultModel: 'llama3.2',
    baseUrl: 'http://localhost:11434/v1',
  },
  custom: {
    name: 'Custom Provider',
    defaultModel: '',
  },
};

function ensureConfigDir(): void {
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true });
  }
}

export function loadSettings(): Settings {
  try {
    if (existsSync(SETTINGS_FILE)) {
      const content = readFileSync(SETTINGS_FILE, 'utf-8');
      const settings = JSON.parse(content) as Settings;
      // Merge with defaults to ensure all fields exist
      return {
        ...DEFAULT_SETTINGS,
        ...settings,
        providers: {
          ...DEFAULT_SETTINGS.providers,
          ...settings.providers,
        },
      };
    }
  } catch (error) {
    // If there's an error reading settings, return defaults
    console.error('Error loading settings:', error);
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(settings: Settings): void {
  try {
    ensureConfigDir();
    writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error saving settings:', error);
  }
}

export function updateProviderApiKey(provider: string, apiKey: string): void {
  const settings = loadSettings();
  if (!settings.providers[provider]) {
    settings.providers[provider] = {
      apiKey,
      model: PROVIDER_INFO[provider]?.defaultModel,
      baseUrl: PROVIDER_INFO[provider]?.baseUrl,
    };
  } else {
    settings.providers[provider].apiKey = apiKey;
  }
  saveSettings(settings);
}

export function updateProviderModel(provider: string, model: string): void {
  const settings = loadSettings();
  if (!settings.providers[provider]) {
    settings.providers[provider] = {
      apiKey: '',
      model,
      baseUrl: PROVIDER_INFO[provider]?.baseUrl,
    };
  } else {
    settings.providers[provider].model = model;
  }
  saveSettings(settings);
}

export function updateProviderBaseUrl(provider: string, baseUrl: string): void {
  const settings = loadSettings();
  if (!settings.providers[provider]) {
    settings.providers[provider] = {
      apiKey: '',
      model: PROVIDER_INFO[provider]?.defaultModel,
      baseUrl,
    };
  } else {
    settings.providers[provider].baseUrl = baseUrl;
  }
  saveSettings(settings);
}

export function setActiveProvider(provider: string): void {
  const settings = loadSettings();
  settings.activeProvider = provider;
  saveSettings(settings);
}

export function setTheme(themeName: string): void {
  const settings = loadSettings();
  settings.theme = themeName;
  saveSettings(settings);
}

export function getActiveProviderConfig(): ProviderConfig | null {
  const settings = loadSettings();
  const provider = settings.activeProvider;
  return settings.providers[provider] || null;
}

export function getProviderApiKey(provider: string): string {
  const settings = loadSettings();
  return settings.providers[provider]?.apiKey || '';
}

export function hasAnyProviderConfigured(): boolean {
  const settings = loadSettings();
  return Object.values(settings.providers).some(p => p.apiKey && p.apiKey.length > 0);
}

export function getConfiguredProviders(): string[] {
  const settings = loadSettings();
  return Object.entries(settings.providers)
    .filter(([_, config]) => config.apiKey && config.apiKey.length > 0)
    .map(([provider, _]) => provider);
}

export { CONFIG_DIR, SETTINGS_FILE };
