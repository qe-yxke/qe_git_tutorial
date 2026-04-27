import { INITIAL_CHANGED_FILES, BASE_HISTORY } from '../data/history.js';

export default {
  id: 'commit',
  subtitle: 'Saving Your Work',
  completeMsg:
    "Every time you reach a good stopping point, stage your files and commit. You now have a permanent snapshot you can always return to.",
  features: {},
  initialState: {
    changedFiles: INITIAL_CHANGED_FILES,
    history: BASE_HISTORY,
    originHeadId: '8f2d1a3c',
    currentBranch: 'main',
    branchHeads: { main: '8f2d1a3c' },
  },
  steps: [
    {
      title: 'What is Git?',
      content:
        "Git is a version control system — a tool that saves the entire history of your project. Every time you reach a good stopping point, you take a snapshot called a commit. Think of it like saving a game: you can always reload any past save. The graph above shows your project's history — each row is a saved commit.",
    },
    {
      title: 'Detecting Changes',
      content:
        'When you edit files, Git notices immediately. Every modified file appears in the CHANGES list on the left sidebar. These files are in your "working directory" — Git is watching them, but you haven\'t told Git to save them yet. Files marked M are Modified; files marked U are Untracked (brand new).',
    },
    {
      title: 'Staging a File',
      content:
        'Before saving a snapshot, you pick exactly which changes to include. Moving files into the "staging area" is like packing a box before shipping — you choose what goes in this delivery. The + icon to stage a file is hidden until you hover over it, to keep the UI clean.',
      action: 'Hover over app.js in the CHANGES list — a + icon will appear on the right. Click it.',
      highlight: 'app.js',
      trigger: (s) => s.stagedFiles.length > 0,
    },
    {
      title: 'Stage Everything',
      content:
        'The STAGED CHANGES section above shows files that will be included in your next commit. You can stage just some files to group related changes together — for example, only CSS files for a "fix styles" commit. For now, stage all the remaining files.',
      action: 'Stage the remaining files using their + icons.',
      trigger: (s) => s.changedFiles.length === 0,
    },
    {
      title: 'Create a Commit',
      content:
        'All files are staged. Now write a short message describing what you changed — like "Add homepage layout" or "Fix login bug". A good message explains why the change was made, not just what changed. Type your message and click Commit.',
      action: 'Type a commit message and click the purple Commit button.',
      trigger: (s) => s.showCommitToast,
    },
  ],
};
