import { INITIAL_CHANGED_FILES, BASE_HISTORY } from '../data/history.js';

export default {
  id: 'revert',
  subtitle: 'Undoing Changes',
  completeMsg:
    "Discarding is your escape hatch when an edit goes wrong — it throws away uncommitted work and restores the last committed version. Use it carefully: discarded changes cannot be recovered.",
  features: { diff: true, discard: true },
  initialState: {
    changedFiles: INITIAL_CHANGED_FILES,
    history: BASE_HISTORY,
    originHeadId: '8f2d1a3c',
    currentBranch: 'main',
    branchHeads: { main: '8f2d1a3c' },
  },
  steps: [
    {
      title: 'Oops — I Need to Undo',
      content:
        "Everyone edits a file and then wishes they hadn't. Maybe you were experimenting, or you edited the wrong file. Git lets you undo uncommitted changes and snap a file back to its last committed state — as if you never touched it. This is called \"discarding changes\" (git restore).",
    },
    {
      title: 'Discarding a File',
      content:
        "In VS Code's Source Control panel, hovering a changed file reveals two icons: a + to stage, and a curved-arrow to discard. Clicking discard reverts the file to its committed version and removes it from the CHANGES list. We\u2019ve turned the discard icon on for this level.",
      action: 'Hover over any file in the CHANGES list, then click the curved-arrow icon on the left to discard its changes.',
      trigger: (s) => s.showDiscardToast,
    },
    {
      title: 'Discard is Destructive',
      content:
        "Unlike undoing a commit, discarding is permanent — the edits aren't saved anywhere. VS Code shows a confirmation dialog for this reason. Rule of thumb: if you might want the change later, commit it to a throwaway branch first. If you're sure it's garbage, discard away.",
    },
  ],
};
