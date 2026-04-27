import { BASE_HISTORY } from '../data/history.js';

export default {
  id: 'revert-commit',
  subtitle: 'Reverting Commits',
  completeMsg:
    "Reverting creates a new commit that undoes a previous one — your history stays intact and everyone can see what was changed and why. It's the safest way to undo work that's already been committed.",
  features: { diff: true, discard: true, revertCommit: true },
  initialState: {
    changedFiles: [],
    history: [
      { id: 'b7f4e9a2', msg: 'Add broken feature', author: 'You', date: '2 minutes ago', dot: 'bg-blue-400' },
      ...BASE_HISTORY,
    ],
    originHeadId: '8f2d1a3c',
    currentBranch: 'main',
    branchHeads: { main: 'b7f4e9a2' },
  },
  steps: [
    {
      title: 'Committed Something Wrong?',
      content:
        "In the last level you learned to discard uncommitted changes. But what if you've already committed a mistake? You can't just discard it — it's already saved in history. Git has a tool for this: revert. Reverting creates a new commit that does the exact opposite of the original — if a line was added, the revert removes it.",
    },
    {
      title: 'Revert vs. Reset',
      content:
        'There are two ways to undo a commit: revert and reset. Revert is safe — it adds a new "undo" commit on top, preserving the full history. Reset rewrites history by removing commits entirely. In team workflows, revert is almost always preferred because it doesn\'t surprise teammates who already pulled the original commit.',
    },
    {
      title: 'Revert a Commit',
      content:
        'Let\'s revert the "Add broken feature" commit. Right-click it in the graph to open the context menu, then choose "Revert Commit". Git will create a new commit that undoes all the changes from that commit.',
      action: 'Right-click the "Add broken feature" commit in the graph → select "Revert Commit".',
      trigger: (s) => s.showRevertToast,
    },
    {
      title: 'History is Preserved',
      content:
        'Look at the graph — the original commit is still there, and a new "Revert" commit sits on top. Nothing was deleted. Anyone reading the history can see what was added, why it was reverted, and when. This transparency is a core principle of good version control.',
    },
  ],
};
