import { config } from 'dotenv';
import { existsSync } from 'fs';
import { resolve } from 'path';
import { homedir } from 'os';

export interface AppConfig {
  apiKey: string;
  provider: string;
  model?: string;
  baseUrl?: string;
}

const CONFIG_FILE_NAMES = ['.nexus.env', '.env'];

function findEnvFile(): string | null {
  const cwd = process.cwd();
  
  // Check current directory
  for (const fileName of CONFIG_FILE_NAMES) {
    const filePath = resolve(cwd, fileName);
    if (existsSync(filePath)) {
      return filePath;
    }
  }
  
  // Check home directory
  const home = homedir();
  for (const fileName of CONFIG_FILE_NAMES) {
    const filePath = resolve(home, fileName);
    if (existsSync(filePath)) {
      return filePath;
    }
  }
  
  return null;
}

export function loadConfig(): AppConfig {
  // Load .env file if it exists
  const envFile = findEnvFile();
  if (envFile) {
    config({ path: envFile });
  }

  const apiKey = process.env.NEXUS_API_KEY || '';
  const provider = process.env.NEXUS_PROVIDER || 'openai';
  const model = process.env.NEXUS_MODEL;
  const baseUrl = process.env.NEXUS_BASE_URL;

  return {
    apiKey,
    provider,
    model,
    baseUrl,
  };
}

export function validateConfig(config: AppConfig): void {
  if (!config.apiKey) {
    throw new Error(
      'API key is required. Set NEXUS_API_KEY environment variable or add it to .env file.'
    );
  }

  if (!config.provider) {
    throw new Error(
      'Provider is required. Set NEXUS_PROVIDER environment variable (e.g., openai, grok).'
    );
  }
}