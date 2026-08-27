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

SCOPE REQUIREMENTS - ALWAYS USE SCOPES:
You MUST include a scope in the commit message format: <type>(<scope>): <description>

SCOPE IDENTIFICATION RULES:
1. If changes are in a specific module/directory → use that as scope
   Examples: feat(auth): ..., fix(api): ..., feat(ui): ...

2. If changes are in multiple files but same domain → use domain as scope
   Examples: feat(cli): ... (for CLI-related changes)
            fix(git): ... (for git operation fixes)
            feat(ai): ... (for AI/prompt changes)

3. If changes span src/components/* → use "ui" or specific component name
   Examples: feat(ui): ..., style(components): ...

4. If changes are in src/utils/* → use "utils" or specific util name
   Examples: fix(prompts): ..., feat(git): ..., refactor(settings): ...

5. Common scopes for this project:
   - (cli) - CLI interface, terminal UI, main app logic
   - (ui) - Components, DiffViewer, SettingsView, Footer
   - (ai) - AI providers (Groq, OpenAI), prompts
   - (git) - Git operations, diff parsing, commit execution
   - (config) - Settings, configuration, themes
   - (docs) - Documentation only changes

SCOPE SELECTION EXAMPLES:
✅ feat(cli): add @auto mode for git diff analysis
✅ fix(ai): detect reasoning models in groq provider
✅ feat(ui): implement direct commit flow with dialogs
✅ style(components): apply consistent border characters
✅ refactor(git): extract commit execution to separate function
✅ docs(readme): add @auto feature documentation

❌ feat: add @auto mode (MISSING SCOPE!)
❌ fix: detect reasoning models (MISSING SCOPE!)

MANDATORY: Every commit message MUST have a scope. If you can't determine the exact scope, use the directory name or broader category (cli/ui/ai/git/config/docs).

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
feat(ai): enhance prompt for comprehensive diff analysis

- Add file-by-file analysis requirements in prompts.ts
- Increase diff character limit to 12000 in App.tsx
- Update README.md with @auto feature documentation

Example 2 (UI Changes + Docs - GOOD):
feat(ui): implement block-style loading animation

- Add progressive block animation in Footer.tsx
- Update animation frames in App.tsx
- Document loading states in README.md

Example 3 (Style + Docs - GOOD):
style(components): apply consistent border characters

- Replace █ with ▊ in App.tsx, SettingsView.tsx, DiffViewer.tsx
- Update theme borders in CommitSelector.tsx and TerminalPermissionDialog.tsx
- Update README.md visual examples

Example 4 (Git operations - GOOD):
feat(cli): add direct commit execution flow

- Add hasStagedChanges, stageAllChanges, executeGitCommit in git.ts
- Implement stage-confirm and commit-confirm dialogs in App.tsx
- Replace Ctrl+G with Ctrl+D keybinding in Footer.tsx

Example 5 (BAD - no scope):
❌ feat: update nexus with new features and docs
❌ - Implement @auto mode for automatic git diff analysis and commit message generation
❌ - Update README.md with new features list, including @auto mode, provider agnostic, beautiful themes, and terminal permissions
❌ (MISSING SCOPE! Should be "feat(cli): ..." or "feat(ai): ...")

Example 6 (BAD - too generic):
❌ feat(app): add improvements
❌ (Too vague - what module? what improvements?)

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
3. Determine the SCOPE based on the primary affected module (cli/ui/ai/git/config/docs)
4. Determine the primary commit TYPE based on MAJORITY of changes
5. Write subject line with SCOPE: <type>(<scope>): <description> (under 72 chars)
6. Write body with format: "- <Verb> <specific-thing> in <file>"
7. Ensure README.md has its own line if it's in the file list
8. Re-read your output - does it have a SCOPE? Is it SPECIFIC or GENERIC? Fix if needed.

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

SCOPE REQUIREMENTS - ALWAYS INCLUDE SCOPES:
Format: <type>(<scope>): <description>

SCOPE GUIDELINES:
1. Use the module/component/area being changed as the scope
2. Common scopes: cli, ui, api, auth, config, git, ai, components, utils
3. If affecting multiple areas, use the primary/dominant area
4. For documentation-only changes, use "docs" or specific doc name

SCOPE EXAMPLES:
✅ feat(auth): add login endpoint
✅ fix(api): prevent race condition in request handling
✅ docs(readme): correct spelling in README
✅ refactor(utils): implement calculation as recursion
✅ perf(database): reduce memory footprint using HyperLogLog
✅ build(deps): update dependencies
✅ feat(api)!: remove deprecated status endpoint

❌ feat: add login endpoint (MISSING SCOPE)
❌ fix: prevent race condition (MISSING SCOPE)

MANDATORY: Always include a scope. If unsure, use a general category like "core", "cli", "ui", or the main file/module name.

RULES:
1. MANDATORY: Include scope in format <type>(<scope>): <description>
2. Use imperative present tense: "add" not "added" or "adds"
3. Don't capitalize first letter of description
4. No period at end of description
5. Keep description under 72 characters
6. Description should explain WHAT changed, not WHY
7. Choose appropriate scope based on module/component/area affected
8. Add "!" after type/scope for breaking changes (e.g., "feat!:" or "feat(api)!:")
9. Body is optional but useful for explaining WHY and providing context
10. Footer can reference issues (e.g., "Closes #123") or note breaking changes

EXAMPLES:
feat(notifications): add email notifications on new direct messages
fix(api): prevent race condition in request handling
docs(readme): correct spelling in README
refactor(calculator): implement calculation as recursion
perf(memory): reduce memory footprint using HyperLogLog
build(deps): update dependencies
feat(api)!: remove deprecated status endpoint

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
    // Also strip <think>...</think> blocks from reasoning models (e.g., Qwen)
    let cleaned = aiResponse
      .replace(/^```[\w]*\n?/gm, '')
      .replace(/```$/gm, '')
      .replace(/^["']|["']$/g, '')
      .replace(/\/no_think/g, '')
      .trim();
    
    // Strip <think>...</think> blocks (multiline) - complete blocks
    cleaned = cleaned.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    // Also handle <thinking>...</thinking> variant - complete blocks
    cleaned = cleaned.replace(/<thinking>[\s\S]*?<\/thinking>/g, '').trim();
    // Handle incomplete blocks (response cut off before closing tag)
    cleaned = cleaned.replace(/<think>[\s\S]*$/g, '').trim();
    cleaned = cleaned.replace(/<thinking>[\s\S]*$/g, '').trim();
    
    return cleaned;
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