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
  promptTemplate: (userInput: string) => {
    // Detect if this is a git diff (contains "Git diff:" or starts with "Analyze these git changes")
    const isGitDiff = userInput.includes('Git diff:') || userInput.startsWith('Analyze these git changes');
    
    if (isGitDiff) {
      return `You are a Git commit message generator following the Conventional Commits specification v1.0.0.

Analyze the git diff below and generate a proper conventional commit message that accurately describes what was changed.

FORMAT:
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]

COMMIT TYPES (choose the most appropriate based on the changes):
- feat: New feature for the user (new functions, components, capabilities)
- fix: Bug fix (fixing errors, correcting behavior)
- refactor: Code restructuring without behavior change
- perf: Performance improvement
- style: Code formatting only (whitespace, semicolons)
- test: Adding or correcting tests
- docs: Documentation changes only
- build: Dependencies, build tools, configuration
- ops: Infrastructure, deployment, CI/CD
- chore: Maintenance tasks

CRITICAL REQUIREMENTS - YOU MUST FOLLOW THESE:
1. Analyze EVERY file listed in "Modified files:" section
2. For each file, identify what changed in it specifically
3. Do NOT focus only on the most obvious or last file
4. If changes span multiple concerns (docs + code + config), mention ALL of them
5. Your commit message must reflect ALL significant changes, not just one

DOCUMENTATION CHANGES ARE MANDATORY TO MENTION:
- If README.md, README, CHANGELOG, or any .md file is in "Modified files:", you MUST mention it
- Documentation changes are EQUALLY important as code changes
- NEVER generate a commit message without mentioning doc changes if they exist
- If you see "README.md" in the file list, the commit body MUST include a line about documentation updates
- Common doc change patterns:
  * "Update README.md with new features list" 
  * "Document new @auto feature in README"
  * "Add usage examples to documentation"
  * "Update feature descriptions in docs"

FILE-BY-FILE ANALYSIS PROCESS:
Step 1: List each modified file from the "Modified files:" section
Step 2: For each file, examine the diff and note: What changed? Why? (feature/fix/docs/refactor/style)
Step 3: Identify the PRIMARY change type that covers MOST files (not just the last file you analyzed)
Step 4: Write commit subject covering the primary change or grouping related changes
Step 5: If changes are diverse, use commit body to mention other significant modifications

MULTI-FILE COMMIT EXAMPLES (follow these patterns exactly):

Example 1 (Code + Docs - GOOD):
fix(ai): enhance prompt for comprehensive diff analysis

- Add file-by-file analysis requirements in prompts.ts
- Increase diff character limit to 12000 in App.tsx
- Update README.md with @auto feature documentation

Example 2 (UI Changes + Docs - GOOD):
feat(ui): implement block-style loading animation

- Add progressive block animation in Footer.tsx
- Update animation frames in App.tsx
- Document loading states in README.md

Example 3 (Style + Docs - GOOD):
style: apply consistent border characters across components

- Replace █ with ▊ in App.tsx, SettingsView.tsx, DiffViewer.tsx
- Update theme borders in CommitSelector.tsx and TerminalPermissionDialog.tsx
- Update README.md visual examples

Example 4 (BAD - too generic):
❌ feat: update nexus with new features and docs
❌ - Implement @auto mode for automatic git diff analysis and commit message generation
❌ - Update README.md with new features list, including @auto mode, provider agnostic, beautiful themes, and terminal permissions
❌ (This is TOO GENERIC - be specific about actual file changes!)

COMMIT BODY FORMATTING RULES:
1. Each bullet point = ONE specific change in ONE or TWO files maximum
2. Format: "- <Action> <what> in <filename>"
3. Be CONCRETE: "Add getAllWorkingChanges() in git.ts" NOT "Implement git functionality"
4. Be SPECIFIC: "Replace █ with ▊ in 5 components" NOT "Update UI elements"
5. Docs MUST be separate bullet: "- Update README.md with <specific content>"
6. NO generic descriptions like "improve user interface" or "enhance functionality"
7. Maximum 72 characters per line
8. If README.md changed, it gets its own dedicated line

ANALYSIS INSTRUCTIONS:
BEFORE YOU START - PRE-FLIGHT CHECK:
→ Look at "Modified files:" section
→ Count total files: ___ files
→ Is README.md in the list? YES or NO?
→ If YES: Reserve one bullet point specifically for README.md

MANDATORY ANALYSIS STEPS:
1. Review the COMPLETE git diff from start to end
2. Create a mental list: For EACH file, write down what actually changed
3. Cross-reference "Modified files:" list with diff content
4. For EACH file, ask: "What specific function/variable/content was added/changed/removed?"
5. Group changes by type (feat/fix/docs/refactor/style)
6. Write commit subject covering primary change
7. Write commit body with ONE LINE PER MAJOR CHANGE
8. FINAL CHECK: Count your bullet points. Did you mention README.md if it exists?

WHAT "SPECIFIC" MEANS:
✅ GOOD: "Add getAllWorkingChanges() function in git.ts"
✅ GOOD: "Replace █ with ▊ in App.tsx, SettingsView.tsx, DiffViewer.tsx"
✅ GOOD: "Remove shouldPrintCommand state in App.tsx"
✅ GOOD: "Update README.md features list with @auto, themes, permissions"
❌ BAD: "Implement git functionality"
❌ BAD: "Update various components"
❌ BAD: "Improve code organization"
❌ BAD: "Enhance user interface"

DESCRIPTION RULES:
- Use imperative mood: "add" not "added"
- Don't capitalize first letter
- No period at the end
- Keep subject under 72 characters
- Be specific about what was changed
- Use scope when helpful (e.g., file/module name)
- Use commit body for additional details if subject can't cover everything

IMPORTANT - COMMON MISTAKES TO AVOID:
- ❌ CRITICAL ERROR: Ignoring README.md or documentation file changes
- ❌ DON'T mention only the last file you analyzed
- ❌ DON'T ignore documentation changes if they exist
- ❌ DON'T focus solely on code changes when docs also changed
- ❌ DON'T pick a type based on one file if other files differ
- ❌ DON'T generate messages like "feat: add X" when README.md is also changed - add doc line in body
- ✅ DO check the "Modified files:" list for README.md, CHANGELOG.md, or .md files
- ✅ DO mention all major categories (code + docs + config + tests)
- ✅ DO use commit body for additional changes if subject is too long
- ✅ DO consider README/doc changes as important as code changes
- ✅ DO analyze the ENTIRE diff, not just the beginning or end
- ✅ DO include a line like "- Update README.md with..." if README is in the file list

STEP-BY-STEP GENERATION PROCESS (follow this exactly):
1. Read "Modified files:" list - write down each filename
2. For each file, scan the diff and identify the SPECIFIC change:
   - App.tsx: What function/variable/import was added/removed/changed?
   - README.md: What specific content was updated? (title? features? examples?)
   - prompts.ts: What was added/changed in the prompt template?
3. Determine the primary commit type based on MAJORITY of changes
4. Write subject line (under 72 chars)
5. Write body with format: "- <Verb> <specific-thing> in <file>"
6. Ensure README.md has its own line if it's in the file list
7. Re-read your output - is it SPECIFIC or GENERIC? Fix if generic.

OUTPUT REQUIREMENTS:
- Output ONLY the commit message
- No markdown, no code blocks, no quotes
- No explanations or commentary
- Just the raw commit message text

${userInput}`;
    }
    
    return `You are a Git commit message generator following the Conventional Commits specification v1.0.0.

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
${userInput}`;
  },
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