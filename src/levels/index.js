import commit       from './01-commit.js';
import diffs        from './02-diffs.js';
import revert       from './03-revert.js';
import revertCommit from './04-revert-commit.js';
import branches     from './05-branches.js';
import remotes      from './06-remotes.js';

/**
 * Level contract:
 *   id           — stable slug (used as React key; independent of order)
 *   subtitle     — one-line topic name shown in overlay ("Level N" label
 *                  is derived from array position, so reordering is free)
 *   completeMsg  — shown on the level-complete screen
 *   features     — per-level feature flags (progressively enabled):
 *                    diff          — clicking a file opens its diff view
 *                    discard       — changed files show a discard (revert) icon
 *                    revertCommit  — right-click context menu "Revert Commit"
 *                    remote        — Sync Changes button, origin/main label,
 *                                    status-bar ahead/behind, Remote Branches
 *                                    checkbox
 *   initialState — { changedFiles, history, originHeadId,
 *                    currentBranch, branchHeads }
 *   steps        — array of { title, content, action?, highlight?,
 *                    trigger?(state) => bool }
 *                    trigger receives a snapshot of relevant state and
 *                    returns true to auto-advance. Available keys:
 *                    stagedFiles, changedFiles, showCommitToast,
 *                    showPushToast, showDiscardToast, showRevertToast,
 *                    currentBranch, diffFile, history.
 *
 * To add a level: create a new file, import it, and insert it into the
 * array at the position you want. Nothing else needs to change.
 */
export const LEVELS = [commit, diffs, revert, revertCommit, branches, remotes];
