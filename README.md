# Nexus - AI-Powered Git Commit Assistant

A terminal-native AI-powered assistant for developers. Convert natural language into structured developer commands and artifacts.

## ✨ Features

- **Conventional Commit Generation**: Describe your changes in plain English, get properly formatted Conventional Commits
- **@auto Mode**: Automatically analyzes git diffs (staged, unstaged, and untracked files) and generates accurate commit messages
- **Provider Agnostic**: Works with OpenAI, Groq, NVIDIA, Anthropic, xAI, and any OpenAI-compatible API
- **Beautiful Themes**: Choose from 10 professional color themes
- **Terminal Permissions**: Granular control over command execution
- **Keyboard Driven**: Fast, efficient terminal interface with smart autocomplete
- **Non-Intrusive**: Never auto-executes commands - you always stay in control
- **Extensible**: Designed to support multiple modes (commits, PRs, changelogs, and more)

## Installation

```bash
npm install -g nexus-cli
```

## Configuration

Nexus requires an API key to function. You can configure it in several ways:

### Option 1: Environment Variables

```bash
export NEXUS_API_KEY=your_api_key
export NEXUS_PROVIDER=openai  # or 'grok'
export NEXUS_MODEL=gpt-4      # optional
```

### Option 2: .env File

Create a `.env` file in your project root or home directory:

```bash
NEXUS_API_KEY=your_api_key
NEXUS_PROVIDER=openai
```

See `.env.example` for all available options.

## Usage

### Conventional Commits

Simply run:

```bash
nexus
```

Then:
1. Type a description of your changes in plain English
2. Press **Enter** to generate the commit message
3. The message is automatically copied to your clipboard
4. Press **Ctrl+G** or **Ctrl+H** to exit and print the git command
5. Press **Enter** in your terminal to execute

### Example

```
┌────────────────────────────────────────────────────────────┐
│  ╔═══════════════════════════════════╗                     │
│  ║           N E X U S               ║                     │
│  ╚═══════════════════════════════════╝                     │
│  AI-Powered Developer Assistant — Commit Message Generator │
│                                                            │
│  Describe your changes:                                    │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ added a new authentication system with OAuth2       │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                            │
│  Generated Output:                                         │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ feat(auth): implement OAuth2 authentication flow    │  │
│  └─────────────────────────────────────────────────────┘  │
│  ✓ Copied to clipboard                                     │
│                                                            │
│  Enter → Generate output                                   │
│  Ctrl+G or Ctrl+H → Exit & print shell command            │
│  Esc → Cancel                                              │
└────────────────────────────────────────────────────────────┘
```

Pressing **Ctrl+G** will output:

```bash
git commit -m "feat(auth): implement OAuth2 authentication flow"
```

Just press **Enter** to execute!

## Keyboard Shortcuts

- **Enter**: Submit input and generate output
- **Ctrl+G** / **Ctrl+H**: Exit and print shell command
- **Esc**: Cancel and exit without output
- **Ctrl+C**: Graceful exit
- **Tab**: Insert 2 spaces

## Supported Commit Types

Nexus generates Conventional Commits with these types:

- `feat` - New features
- `fix` - Bug fixes
- `chore` - Maintenance tasks
- `refactor` - Code refactoring
- `docs` - Documentation
- `test` - Tests
- `perf` - Performance improvements
- `build` - Build system
- `ci` - CI/CD changes

## Tech Stack

- **Runtime**: Node.js (LTS)
- **Language**: TypeScript
- **TUI Framework**: Ink + React
- **AI**: OpenAI-compatible APIs

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Watch mode
npm run dev

# Run locally
npm start
```

## License

MIT