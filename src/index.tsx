#!/usr/bin/env node
import React from 'react';
import { render } from 'ink';
import { App } from './components/App.js';
import { loadSettings, hasAnyProviderConfigured } from './utils/settings.js';

// Global variable to store command to print after exit
let commandToPrint: string | null = null;

// Export function to set command
export function setCommandToPrint(command: string) {
  commandToPrint = command;
}

async function main() {
  try {
    // Load settings to check if any provider is configured
    const settings = loadSettings();
    const hasProvider = hasAnyProviderConfigured();

    // If no provider is configured, we'll show the settings screen
    // The App component handles this internally

    // Render the TUI
    const { waitUntilExit } = render(<App skipValidation={!hasProvider} />);

    await waitUntilExit();
    
    // After Ink exits, print the command if it was set
    if (commandToPrint) {
      process.stdout.write(commandToPrint);
    }
  } catch (error) {
    console.error(
      'Error:',
      error instanceof Error ? error.message : 'Unknown error'
    );
    process.exit(1);
  }
}

main();
