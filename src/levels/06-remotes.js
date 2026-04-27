import { BASE_HISTORY } from '../data/history.js';

export default {
  id: 'remotes',
  subtitle: 'Remotes & Pushing',
  completeMsg:
    "Your commit is now on the server. Teammates can pull it to get your latest work. In a team workflow you'd also pull their commits regularly to stay in sync.",
  features: { diff: true, discard: true, revertCommit: true, remote: true },
  initialState: {
    changedFiles: [],
    history: [
      { id: '9f3e2b1a', msg: 'Add feature page', author: 'You', date: 'Just now', dot: 'bg-blue-400' },
      ...BASE_HISTORY,
    ],
    originHeadId: '8f2d1a3c',
    currentBranch: 'main',
    branchHeads: { main: '9f3e2b1a' },
  },
  steps: [
    {
      title: 'What is a Remote?',
      content:
        "So far everything has been local — only on your machine. A remote is a copy of your repository hosted on a server, like GitHub or GitLab. It's the central place your whole team shares. Remotes let you back up your work, share it with others, and pull in their changes.",
    },
    {
      title: 'origin/main',
      content:
        'By convention, the default remote is named "origin". Your local "main" branch tracks a corresponding branch on the server: "origin/main". Look at the graph — your local main is 1 commit ahead of origin/main. That commit exists only on your machine right now.',
    },
    {
      title: 'Push Your Commits',
      content:
        'Pushing uploads your local commits to the remote server. The green "Sync Changes" button in the sidebar shows how many commits you\'re ahead. Click it to send your work to origin — after pushing, origin/main will advance to match main.',
      action: 'Click the green "Sync Changes" button in the sidebar.',
      trigger: (s) => s.showPushToast,
    },
  ],
};
