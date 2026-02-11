import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export interface GitCommit {
  hash: string;
  shortHash: string;
  message: string;
  author: string;
  date: string;
}

export interface GitDiffStats {
  filesChanged: number;
  insertions: number;
  deletions: number;
}

export interface GitDiffResult {
  diff: string;
  stats: GitDiffStats;
  files: string[];
}

/**
 * Get recent commits from git log
 */
export async function getRecentCommits(count: number = 10): Promise<GitCommit[]> {
  try {
    const { stdout } = await execAsync(
      `git log -${count} --pretty=format:"%H|%h|%s|%an|%ar"`
    );
    
    if (!stdout.trim()) {
      return [];
    }

    return stdout.trim().split('\n').map(line => {
      const [hash, shortHash, message, author, date] = line.split('|');
      return { hash, shortHash, message, author, date };
    });
  } catch (error) {
    throw new Error(`Failed to get git commits: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Get git diff from a specific commit to HEAD
 */
export async function getDiffFromCommit(commitHash: string): Promise<GitDiffResult> {
  try {
    // Get the diff
    const { stdout: diff } = await execAsync(`git diff ${commitHash}..HEAD`);
    
    // Get diff stats
    const { stdout: statsOutput } = await execAsync(
      `git diff ${commitHash}..HEAD --shortstat`
    );
    
    // Get list of changed files
    const { stdout: filesOutput } = await execAsync(
      `git diff ${commitHash}..HEAD --name-only`
    );
    
    const files = filesOutput.trim() ? filesOutput.trim().split('\n') : [];
    
    // Parse stats
    const stats = parseGitStats(statsOutput);
    
    return { diff, stats, files };
  } catch (error) {
    throw new Error(`Failed to get git diff: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Get git diff for staged changes
 */
export async function getStagedDiff(): Promise<GitDiffResult> {
  try {
    const { stdout: diff } = await execAsync('git diff --cached');
    const { stdout: statsOutput } = await execAsync('git diff --cached --shortstat');
    const { stdout: filesOutput } = await execAsync('git diff --cached --name-only');
    
    const files = filesOutput.trim() ? filesOutput.trim().split('\n') : [];
    const stats = parseGitStats(statsOutput);
    
    return { diff, stats, files };
  } catch (error) {
    throw new Error(`Failed to get staged diff: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Get git diff for unstaged changes
 */
export async function getUnstagedDiff(): Promise<GitDiffResult> {
  try {
    const { stdout: diff } = await execAsync('git diff');
    const { stdout: statsOutput } = await execAsync('git diff --shortstat');
    const { stdout: filesOutput } = await execAsync('git diff --name-only');
    
    const files = filesOutput.trim() ? filesOutput.trim().split('\n') : [];
    const stats = parseGitStats(statsOutput);
    
    return { diff, stats, files };
  } catch (error) {
    throw new Error(`Failed to get unstaged diff: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Get all working directory changes (both staged and unstaged)
 */
export async function getAllWorkingChanges(): Promise<GitDiffResult> {
  try {
    // Get staged changes
    const { stdout: stagedDiff } = await execAsync('git diff --cached');
    const { stdout: stagedFiles } = await execAsync('git diff --cached --name-only');
    
    // Get unstaged changes
    const { stdout: unstagedDiff } = await execAsync('git diff');
    const { stdout: unstagedFiles } = await execAsync('git diff --name-only');
    
    // Get untracked files
    const { stdout: untrackedFiles } = await execAsync('git ls-files --others --exclude-standard');
    
    // Combine diffs
    let combinedDiff = '';
    const allFiles = new Set<string>();
    
    if (stagedDiff.trim()) {
      combinedDiff += '# Staged Changes\n\n' + stagedDiff + '\n\n';
      stagedFiles.trim().split('\n').filter(f => f).forEach(f => allFiles.add(f));
    }
    
    if (unstagedDiff.trim()) {
      combinedDiff += '# Unstaged Changes\n\n' + unstagedDiff + '\n\n';
      unstagedFiles.trim().split('\n').filter(f => f).forEach(f => allFiles.add(f));
    }
    
    if (untrackedFiles.trim()) {
      combinedDiff += '# Untracked Files\n\n' + untrackedFiles.trim().split('\n').join('\n') + '\n';
      untrackedFiles.trim().split('\n').filter(f => f).forEach(f => allFiles.add(f));
    }
    
    // Get combined stats
    const { stdout: statsOutput } = await execAsync('git diff HEAD --shortstat');
    const stats = parseGitStats(statsOutput);
    
    return {
      diff: combinedDiff,
      stats,
      files: Array.from(allFiles),
    };
  } catch (error) {
    throw new Error(`Failed to get working changes: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Check if there are any working directory changes (staged, unstaged, or untracked)
 */
export async function hasWorkingChanges(): Promise<boolean> {
  try {
    const { stdout: status } = await execAsync('git status --porcelain');
    return status.trim().length > 0;
  } catch {
    return false;
  }
}

/**
 * Parse git diff stats output
 */
function parseGitStats(statsOutput: string): GitDiffStats {
  const stats: GitDiffStats = {
    filesChanged: 0,
    insertions: 0,
    deletions: 0,
  };

  if (!statsOutput.trim()) {
    return stats;
  }

  // Example: " 3 files changed, 45 insertions(+), 12 deletions(-)"
  const fileMatch = statsOutput.match(/(\d+) files? changed/);
  const insertMatch = statsOutput.match(/(\d+) insertions?\(\+\)/);
  const deleteMatch = statsOutput.match(/(\d+) deletions?\(-\)/);

  if (fileMatch) stats.filesChanged = parseInt(fileMatch[1], 10);
  if (insertMatch) stats.insertions = parseInt(insertMatch[1], 10);
  if (deleteMatch) stats.deletions = parseInt(deleteMatch[1], 10);

  return stats;
}

/**
 * Check if we're in a git repository
 */
export async function isGitRepository(): Promise<boolean> {
  try {
    await execAsync('git rev-parse --git-dir');
    return true;
  } catch {
    return false;
  }
}

/**
 * Format diff output for AI consumption (summarize large diffs)
 */
export function formatDiffForAI(diff: string, maxLength: number = 8000): string {
  if (diff.length <= maxLength) {
    return diff;
  }

  // If diff is too long, provide a summarized version
  const lines = diff.split('\n');
  const summary: string[] = [];
  let currentFile = '';
  let addedLines = 0;
  let removedLines = 0;

  for (const line of lines) {
    if (line.startsWith('diff --git')) {
      if (currentFile) {
        summary.push(`${currentFile}: +${addedLines} -${removedLines}`);
      }
      currentFile = line.replace('diff --git a/', '').split(' b/')[0];
      addedLines = 0;
      removedLines = 0;
    } else if (line.startsWith('+') && !line.startsWith('+++')) {
      addedLines++;
    } else if (line.startsWith('-') && !line.startsWith('---')) {
      removedLines++;
    }
  }

  if (currentFile) {
    summary.push(`${currentFile}: +${addedLines} -${removedLines}`);
  }

  return `[Diff too large, showing summary]\n\n${summary.join('\n')}\n\n[First ${maxLength} characters of diff]\n${diff.substring(0, maxLength)}...`;
}

/**
 * Check if there are any staged changes
 */
export async function hasStagedChanges(): Promise<boolean> {
  try {
    const { stdout } = await execAsync('git diff --cached --quiet');
    // If exit code is 0, there are no changes (quiet means no output)
    return false;
  } catch {
    // If exit code is 1, there are changes
    return true;
  }
}

/**
 * Stage all changes (git add .)
 */
export async function stageAllChanges(): Promise<void> {
  try {
    await execAsync('git add .');
  } catch (error) {
    throw new Error(
      `Failed to stage changes: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Execute git commit with the given message
 * Returns the commit hash if successful
 */
export async function executeGitCommit(message: string): Promise<string> {
  try {
    // Escape the message for shell
    const escapedMessage = message.replace(/"/g, '\\"');
    const { stdout } = await execAsync(`git commit -m "${escapedMessage}"`);
    
    // Extract commit hash from output
    // Example: "[main 1234567] commit message"
    const hashMatch = stdout.match(/\[.+\s+([a-f0-9]+)\]/);
    if (hashMatch && hashMatch[1]) {
      return hashMatch[1];
    }
    
    // Fallback: get the current HEAD hash
    const { stdout: hash } = await execAsync('git rev-parse --short HEAD');
    return hash.trim();
  } catch (error) {
    throw new Error(
      `Failed to commit: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}
