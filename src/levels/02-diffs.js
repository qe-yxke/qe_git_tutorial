import { INITIAL_CHANGED_FILES, BASE_HISTORY } from '../data/history.js';

export default {
  id: 'diffs',
  subtitle: 'Reading Diffs',
  completeMsg:
    "You can now read exactly what changed and why. Diffs are the foundation of code review — every Pull Request on GitHub is essentially a diff you approve or comment on.",
  features: { diff: true },
  initialState: {
    changedFiles: INITIAL_CHANGED_FILES,
    history: BASE_HISTORY,
    originHeadId: '8f2d1a3c',
    currentBranch: 'main',
    branchHeads: { main: '8f2d1a3c' },
  },
  steps: [
    {
      title: 'What is a Diff?',
      content:
        'A diff (short for "difference") shows exactly what changed between two versions of a file. Lines highlighted in red were removed; lines in green were added. Grey context lines show the surrounding code so you understand where the change happened.',
    },
    {
      title: 'Reading a Diff',
      content:
        "The @@ line is called a \"hunk header\" — it tells you which line numbers the change starts at. Diffs are how code review works: a teammate reads the diff of your branch to understand what you changed before approving it. You'll see diffs constantly in GitHub pull requests.",
    },
    {
      title: 'Open a Diff',
      content:
        "Click any filename in the CHANGES list on the left to open its diff right here in the editor — the exact same experience as VS Code's built-in diff viewer. Red lines were in the previous version; green lines are new.",
      action: 'Click any file name in the CHANGES list to open its diff.',
      trigger: (s) => s.diffFile !== null,
    },
  ],
};
