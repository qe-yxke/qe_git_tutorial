export const initialGitState = {
  changedFiles: [],
  stagedFiles: [],
  history: [],
  originHeadId: null,
  currentBranch: 'main',
  branchHeads: {},
  commitSnapshots: {},
};

export function gitReducer(state, action) {
  switch (action.type) {
    case 'STAGE_FILE': {
      if (state.stagedFiles.some(f => f.name === action.file.name)) return state;
      return {
        ...state,
        stagedFiles: [...state.stagedFiles, action.file],
        changedFiles: state.changedFiles.filter(f => f.name !== action.file.name),
      };
    }

    case 'UNSTAGE_FILE':
      return {
        ...state,
        stagedFiles: state.stagedFiles.filter(f => f.name !== action.file.name),
        changedFiles: state.changedFiles.some(f => f.name === action.file.name)
          ? state.changedFiles
          : [...state.changedFiles, action.file],
      };

    case 'DISCARD_FILE':
      return {
        ...state,
        changedFiles: state.changedFiles.filter(f => f.name !== action.file.name),
      };

    case 'EDIT_FILE': {
      const { name, fileEntry } = action;
      if (!fileEntry) {
        return { ...state, changedFiles: state.changedFiles.filter(f => f.name !== name) };
      }
      if (state.changedFiles.some(f => f.name === name)) return state;
      return { ...state, changedFiles: [...state.changedFiles, fileEntry] };
    }

    case 'COMMIT': {
      const { newId, msg, dot, snapshot } = action;
      const newCommit = { id: newId, msg, author: 'You', date: 'Just now', dot };
      return {
        ...state,
        history: [newCommit, ...state.history],
        branchHeads: { ...state.branchHeads, [state.currentBranch]: newId },
        commitSnapshots: snapshot ? { ...state.commitSnapshots, [newId]: snapshot } : state.commitSnapshots,
        stagedFiles: [],
      };
    }

    case 'PUSH':
      return { ...state, originHeadId: state.history[0].id };

    case 'REVERT_COMMIT': {
      const { newId, msg, dot } = action;
      const revertCommit = { id: newId, msg, author: 'You', date: 'Just now', dot };
      return {
        ...state,
        history: [revertCommit, ...state.history],
        branchHeads: { ...state.branchHeads, [state.currentBranch]: newId },
      };
    }

    case 'CONFIRM_BRANCH':
      return {
        ...state,
        branchHeads: { ...state.branchHeads, [action.name]: action.headId },
        currentBranch: action.name,
      };

    case 'SETUP_LEVEL':
      return {
        ...state,
        changedFiles: action.changedFiles,
        stagedFiles: [],
        history: action.history,
        originHeadId: action.originHeadId,
        currentBranch: action.currentBranch,
        branchHeads: action.branchHeads,
        commitSnapshots: {},
      };

    case 'ENTER_SANDBOX':
      return {
        ...state,
        changedFiles: [],
        stagedFiles: [],
        history: action.history,
        originHeadId: action.history[0].id,
        currentBranch: 'main',
        branchHeads: { main: action.history[0].id },
        commitSnapshots: {},
      };

    default:
      return state;
  }
}
