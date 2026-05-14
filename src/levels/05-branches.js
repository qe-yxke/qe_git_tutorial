import { BASE_HISTORY } from '../data/history.js';

export default {
  id: 'branches',
  subtitle: 'Branches',
  completeMsg:
    "Always create a branch for new features or bug fixes. It keeps your main branch stable and makes it easy for teammates to review your work before it merges.",
  features: { diff: true, discard: true, revertCommit: true },
  initialState: {
    changedFiles: [
      { name: 'feature.js', status: 'U', type: 'javascript' },
      { name: 'app.js',     status: 'M', type: 'javascript' },
    ],
    history: BASE_HISTORY,
    originHeadId: '8f2d1a3c',
    currentBranch: 'main',
    branchHeads: { main: '8f2d1a3c' },
  },
  steps: [
    {
      title: 'What is a Branch?',
      content:
        "A branch is an independent line of development. Picture your project as a timeline — main is the \"official\" timeline. When you create a new branch, you're forking off to experiment without touching the original. When you're happy with the result, you merge it back into main.",
    },
    {
      title: 'Why Use Branches?',
      content:
        'Branches let multiple developers work in parallel without overwriting each other. You might have a "feature/login" branch, a "fix/crash-on-start" branch, and "main" all active at once. Main stays clean and stable while work-in-progress lives on its own branch. This is the standard professional Git workflow.',
    },
    {
      title: 'Create a Branch',
      content:
        'You\'re on main. Let\'s create a "feature" branch to add some new functionality without touching the stable main. In VS Code\'s Git Graph, you create branches by right-clicking a commit — exactly what we\'ll do here.',
      action: 'Right-click the latest commit in the graph → select "Create Branch..." → type a name and press Enter.',
      trigger: (s) => s.currentBranch !== 'main',
    },
    {
      title: 'Commit on the Branch',
      content: (state) =>
        `You're now on the "${state.currentBranch}" branch. Any commits you make here will not affect main at all. Stage the files and commit them just like you did in Level 1.`,
      action: (state) =>
        `Stage the files and create a commit. Make sure you're on the ${state.currentBranch} branch.`,
      trigger: (s) => s.showCommitToast && s.currentBranch !== 'main',
    },
    {
      title: 'Branches in the Graph',
      content: (state) =>
        `Look at the graph — your new commit has the "${state.currentBranch}" label, and "main" still points to the previous commit. They've diverged. In a real workflow you'd open a Pull Request on GitHub so a teammate can review your feature branch before merging it into main.`,
    },
  ],
};
