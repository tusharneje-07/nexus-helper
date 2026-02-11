export interface TaskMode {
  name: string;
  description: string;
  promptTemplate: (userInput: string) => string;
  formatOutput: (aiResponse: string) => string;
  getShellCommand?: (formattedOutput: string) => string;
}

export const conventionalCommitMode: TaskMode = {
  name: 'conventional-commit',
  description: 'Generate Conventional Git commit messages',
  promptTemplate: (userInput: string) => `You are a Git commit message generator following the Conventional Commits specification v1.0.0.

Generate a proper conventional commit message from the user's description.

FORMAT:
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]

COMMIT TYPES (choose the most appropriate):
- feat: New feature for the user (API or UI change)
- fix: Bug fix for the user
- refactor: Code restructuring without behavior change
- perf: Performance improvement (special type of refactor)
- style: Code formatting only (whitespace, semicolons, no behavior change)
- test: Adding or correcting tests
- docs: Documentation changes only
- build: Changes to build tools, dependencies, project version
- ops: Infrastructure, deployment, CI/CD, backups, monitoring
- chore: Maintenance tasks (initial commit, .gitignore, etc.)

RULES:
1. Use imperative present tense: "add" not "added" or "adds"
2. Don't capitalize first letter of description
3. No period at end of description
4. Keep description under 72 characters
5. Description should explain WHAT changed, not WHY
6. Use scope for additional context when helpful (e.g., "feat(auth): add login endpoint")
7. Add "!" after type/scope for breaking changes (e.g., "feat!:" or "feat(api)!:")
8. Body is optional but useful for explaining WHY and providing context
9. Footer can reference issues (e.g., "Closes #123") or note breaking changes

EXAMPLES:
feat: add email notifications on new direct messages
fix(api): prevent race condition in request handling
docs: correct spelling in README
refactor: implement calculation as recursion
perf: reduce memory footprint using HyperLogLog
build: update dependencies
feat!: remove deprecated status endpoint

BREAKING CHANGE: status endpoint no longer available

OUTPUT REQUIREMENTS:
- Output ONLY the commit message
- No markdown formatting
- No code blocks
- No quotes
- No explanations or commentary
- Just the raw commit message text

User description:
${userInput}`,
  formatOutput: (aiResponse: string) => {
    // Clean up the response - remove any markdown formatting, quotes, etc.
    return aiResponse
      .replace(/^```[\w]*\n?/gm, '')
      .replace(/```$/gm, '')
      .replace(/^["']|["']$/g, '')
      .trim();
  },
  getShellCommand: (formattedOutput: string) => {
    const escapedMessage = formattedOutput.replace(/"/g, '\\"');
    return `git commit -m "${escapedMessage}"`;
  },
};

// Future modes can be added here
export const availableModes: TaskMode[] = [conventionalCommitMode];

export function getMode(modeName: string): TaskMode {
  const mode = availableModes.find((m) => m.name === modeName);
  if (!mode) {
    throw new Error(`Unknown mode: ${modeName}`);
  }
  return mode;
}