#!/usr/bin/env node
import React from 'react';
import { render } from 'ink';
import { App } from './components/App.js';
import { loadSettings, hasAnyProviderConfigured } from './utils/settings.js';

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
  } catch (error) {
    console.error(
      'Error:',
      error instanceof Error ? error.message : 'Unknown error'
    );
    process.exit(1);
  }
}

main();
