import React, { useState, useEffect, useReducer, useRef } from 'react';
import { gitReducer, initialGitState } from './gitReducer.js';
import {
  FileCode,
  GitBranch,
  Search,
  Settings,
  Files,
  ChevronDown,
  MoreHorizontal,
  Check,
  Plus,
  ArrowUp,
  ArrowDown,
  X,
  GitGraph,
  Filter,
  RefreshCw,
  Terminal,
  Layout,
  Undo2,
  ChevronRight,
} from 'lucide-react';

import { LEVELS } from './levels/index.js';
import { FILE_DIFFS } from './data/diffs.js';
import { computeDiff } from './utils/diff.js';
import { highlightCode } from './utils/highlight.js';
import { FILE_CONTENTS, COMMITTED_CONTENTS, LEVEL_FILE_CONTENTS, ALL_PROJECT_FILES } from './data/files.js';
import { BASE_HISTORY } from './data/history.js';

// ─── Persistence ─────────────────────────────────────────────────────────────

const STORAGE_KEY = 'git-tutorial-progress';

const loadProgress = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
};

// ─── Branch name validation ──────────────────────────────────────────────────

const isValidBranchName = (name) =>
  !/\s/.test(name) && !/\.\./.test(name) && !/[~^:?*\[\\]/.test(name) &&
  !name.startsWith('-') && !name.startsWith('.') &&
  !name.endsWith('.') && !name.endsWith('.lock') && !name.endsWith('/') &&
  name !== '@';

// ─── Branch label ────────────────────────────────────────────────────────────

const BRANCH_STYLES = {
  main:   { bg: 'bg-[#0d2137]', border: 'border-[#1f5799]', text: 'text-[#4daafc]', ring: 'border-[#4daafc]' },
  local:  { bg: 'bg-[#0d2a1a]', border: 'border-[#1a6633]', text: 'text-[#4ec975]', ring: 'border-[#4ec975]' },
  remote: { bg: 'bg-[#2a1a00]', border: 'border-[#7d4e10]', text: 'text-[#e8a455]', ring: 'border-[#e8a455]' },
};

const BranchLabel = ({ name, isCurrent = false, variant }) => {
  const style = variant === 'remote'
    ? BRANCH_STYLES.remote
    : name === 'main'
    ? BRANCH_STYLES.main
    : BRANCH_STYLES.local;
  return (
    <span className="inline-flex items-center gap-1 mr-1 shrink-0">
      {isCurrent && (
        <span className={`w-2.5 h-2.5 rounded-full border-2 shrink-0 ${style.ring}`} />
      )}
      <span className={`px-2 py-0.5 rounded border font-bold text-[11px] ${style.bg} ${style.border} ${style.text}`}>
        {name}
      </span>
    </span>
  );
};

// ─── Initial-state cloner ────────────────────────────────────────────────────

const BASE_HISTORY_IDS = new Set(BASE_HISTORY.map(c => c.id));

const cloneInitialState = (s) => ({
  changedFiles: s.changedFiles.map(f => ({ ...f })),
  history:      s.history.map(h => ({ ...h })),
  originHeadId: s.originHeadId,
  currentBranch: s.currentBranch,
  branchHeads:  { ...s.branchHeads },
});

// ─── File type helper ────────────────────────────────────────────────────────

const getTypeFromName = (name) => {
  if (name.endsWith('.js'))   return 'javascript';
  if (name.endsWith('.css'))  return 'css';
  if (name.endsWith('.html')) return 'html';
  if (name.endsWith('.md'))   return 'markdown';
  if (name.endsWith('.py'))   return 'python';
  return 'text';
};

// ─── Component ───────────────────────────────────────────────────────────────

const App = () => {
  const [saved] = useState(loadProgress);

  const [currentLevel, setCurrentLevel] = useState(saved?.currentLevel ?? 0);
  const [currentStep,  setCurrentStep]  = useState(saved?.currentStep ?? 0);

  const [gitState, dispatchGit] = useReducer(gitReducer, undefined, () => {
    if (saved?.gitState) return saved.gitState;
    const s = cloneInitialState(LEVELS[0].initialState);
    return { ...initialGitState, ...s, stagedFiles: [] };
  });
  const { changedFiles, stagedFiles, history, originHeadId, currentBranch, branchHeads, commitSnapshots } = gitState;
  const [commitMessage,   setCommitMessage]   = useState('');
  const [showCommitToast,  setShowCommitToast]  = useState(false);
  const [showPushToast,    setShowPushToast]    = useState(false);
  const [showDiscardToast, setShowDiscardToast] = useState(false);
  const [showRevertToast,  setShowRevertToast]  = useState(false);
  const [revertView,       setRevertView]       = useState(null);
  const [diffFile,         setDiffFile]         = useState(null);
  const [contextMenu,     setContextMenu]     = useState(null);
  const [branchInput,     setBranchInput]     = useState(null);
  const [branchName,      setBranchName]      = useState('');
  const [branchError,     setBranchError]     = useState('');
  const [commitShake,     setCommitShake]     = useState(false);

  // ── New state for explorer & sandbox ────────────────────────────────────────
  const [activeView,       setActiveView]       = useState(saved?.activeView ?? 'sourceControl');
  const [openFile,         setOpenFile]         = useState(null);
  const [sandboxMode,      setSandboxMode]      = useState(saved?.sandboxMode ?? false);
  const [sandboxBaseIds,   setSandboxBaseIds]   = useState(saved?.sandboxBaseIds ?? []);
  const [fileContents,     setFileContents]     = useState(saved?.fileContents ?? { ...FILE_CONTENTS, ...(LEVEL_FILE_CONTENTS[LEVELS[0].id] ?? {}) });
  const [originalContents, setOriginalContents] = useState(saved?.originalContents ?? { ...FILE_CONTENTS });
  const [projectFiles,     setProjectFiles]     = useState(saved?.projectFiles ?? [...ALL_PROJECT_FILES]);

  const highlightPreRef = useRef(null);

  // ── Persist progress to localStorage ────────────────────────────────────────
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        currentLevel, currentStep, gitState,
        sandboxMode, sandboxBaseIds,
        fileContents, originalContents, projectFiles, activeView,
      }));
    } catch {}
  }, [currentLevel, currentStep, gitState, sandboxMode, sandboxBaseIds, fileContents, originalContents, projectFiles, activeView]);

  const level            = LEVELS[currentLevel];
  const features         = sandboxMode
    ? { diff: true, discard: true, revertCommit: true, remote: true }
    : (level.features ?? {});
  const steps            = level.steps;
  const isLevelComplete  = currentStep >= steps.length;
  const isTutorialComplete = isLevelComplete && currentLevel >= LEVELS.length - 1;
  const stepData         = steps[currentStep];

  const aheadIdx   = history.findIndex(c => c.id === originHeadId);
  const aheadCount = aheadIdx < 0 ? 0 : aheadIdx;

  // ── Handlers ────────────────────────────────────────────────────────────────

  const tryAdvance = (override = {}) => {
    if (isLevelComplete) return;
    const step = steps[currentStep];
    if (!step?.trigger) return;
    const snapshot = {
      stagedFiles, changedFiles,
      showCommitToast, showPushToast, showDiscardToast, showRevertToast,
      currentBranch, diffFile, history,
      ...override,
    };
    if (step.trigger(snapshot)) {
      setCurrentStep(prev => prev + 1);
    }
  };

  // Clears the transient trigger-state that would cause the auto-advance effect to
  // immediately re-fire after the user navigates backwards.
  const goBack = (toStep) => {
    setCurrentStep(toStep);
    setDiffFile(null);
    setShowCommitToast(false);
    setShowDiscardToast(false);
    setShowRevertToast(false);
    setShowPushToast(false);
  };

  const setupLevel = (index) => {
    const s = cloneInitialState(LEVELS[index].initialState);
    setCurrentStep(0);
    setDiffFile(null);
    setOpenFile(null);
    setRevertView(null);
    setContextMenu(null);
    setBranchInput(null);
    setBranchName('');
    setCommitMessage('');
    dispatchGit({ type: 'SETUP_LEVEL', ...s });
    setFileContents({ ...FILE_CONTENTS, ...(LEVEL_FILE_CONTENTS[LEVELS[index].id] ?? {}) });
    setProjectFiles([...ALL_PROJECT_FILES]);
  };

  const handleOpenFile = (name) => {
    setOpenFile(name);
    setDiffFile(null);
  };

  const handleFileEdit = (name, content) => {
    if (!sandboxMode) return;
    setFileContents(prev => ({ ...prev, [name]: content }));
    const isModified = content !== originalContents[name];
    const fileEntry = isModified ? { name, status: 'M', type: getTypeFromName(name) } : null;
    dispatchGit({ type: 'EDIT_FILE', name, fileEntry });
  };

  const handleEnterSandbox = () => {
    setSandboxMode(true);
    setSandboxBaseIds(BASE_HISTORY.map(c => c.id));
    setCurrentStep(0);
    dispatchGit({ type: 'ENTER_SANDBOX', history: BASE_HISTORY });
    setFileContents({ ...FILE_CONTENTS });
    setOriginalContents({ ...FILE_CONTENTS });
    setProjectFiles([...ALL_PROJECT_FILES]);
    setDiffFile(null);
    setOpenFile(null);
    setRevertView(null);
    setContextMenu(null);
    setBranchInput(null);
    setBranchName('');
    setCommitMessage('');
    setActiveView('explorer');
  };

  const handleStageFile = (file) => dispatchGit({ type: 'STAGE_FILE', file });

  const handleUnstageFile = (file) => dispatchGit({ type: 'UNSTAGE_FILE', file });

  const handleDiscardFile = (file) => {
    dispatchGit({ type: 'DISCARD_FILE', file });
    if (diffFile === file.name) setDiffFile(null);

    if (file.status === 'U') {
      // Untracked file — discard deletes it; remove from explorer and close viewer
      if (openFile === file.name) setOpenFile(null);
      setProjectFiles(prev => prev.filter(f => f.name !== file.name));
      setFileContents(prev => {
        const next = { ...prev };
        delete next[file.name];
        return next;
      });
    } else {
      // Modified file — revert to last committed version
      const revertTo = sandboxMode
        ? originalContents[file.name]
        : COMMITTED_CONTENTS[file.name];
      if (revertTo !== undefined) {
        setFileContents(prev => ({ ...prev, [file.name]: revertTo }));
      }
    }

    setShowDiscardToast(true);
    setTimeout(() => setShowDiscardToast(false), 3000);
  };

  const handleCommit = () => {
    if (stagedFiles.length === 0) return;
    if (!commitMessage.trim()) {
      setCommitShake(true);
      setTimeout(() => setCommitShake(false), 500);
      return;
    }
    const newId = Math.random().toString(36).slice(2, 10);
    const dot = currentBranch === 'main' ? 'bg-blue-400' : 'bg-green-400';
    let snapshot = null;
    if (sandboxMode) {
      snapshot = {};
      stagedFiles.forEach(f => { snapshot[f.name] = originalContents[f.name]; });
      setOriginalContents(prev => {
        const updated = { ...prev };
        stagedFiles.forEach(f => { updated[f.name] = fileContents[f.name]; });
        return updated;
      });
    }
    dispatchGit({ type: 'COMMIT', newId, msg: commitMessage, dot, snapshot });
    setCommitMessage('');
    setShowCommitToast(true);
    setTimeout(() => setShowCommitToast(false), 3000);
  };

  const handlePush = () => {
    if (aheadCount === 0) return;
    dispatchGit({ type: 'PUSH' });
    setShowPushToast(true);
    setTimeout(() => setShowPushToast(false), 3000);
  };

  const handleCommitRightClick = (e, commit) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, commit });
  };

  const handleOpenBranchInput = () => {
    setBranchInput({ commitId: contextMenu.commit.id });
    setBranchName('feature');
    setBranchError('');
    setContextMenu(null);
  };

  const handleRevertCommit = () => {
    if (!contextMenu) return;
    const original = contextMenu.commit;
    const newId = Math.random().toString(36).slice(2, 10);
    const dot = currentBranch === 'main' ? 'bg-blue-400' : 'bg-green-400';
    dispatchGit({ type: 'REVERT_COMMIT', newId, msg: `Revert "${original.msg}"`, dot });
    setContextMenu(null);
    setDiffFile(null);
    setOpenFile(null);

    if (sandboxMode) {
      const snapshot = commitSnapshots[original.id];
      if (snapshot) {
        setFileContents(prev => ({ ...prev, ...snapshot }));
        setOriginalContents(prev => ({ ...prev, ...snapshot }));
      }
    } else {
      setRevertView({ commitMsg: original.msg, fileName: 'app.js' });
    }

    setShowRevertToast(true);
    setTimeout(() => setShowRevertToast(false), 3000);
  };

  const handleConfirmBranch = () => {
    const name = branchName.trim();
    if (!name) return;
    if (!isValidBranchName(name)) {
      setBranchError('Invalid branch name. Avoid spaces and special characters like ~ ^ : ? * [ \\');
      return;
    }
    setBranchError('');
    const headId = branchInput.commitId;
    dispatchGit({ type: 'CONFIRM_BRANCH', name, headId });
    setBranchInput(null);
    setBranchName('');
  };

  const handleNextLevel = () => {
    const next = currentLevel + 1;
    setCurrentLevel(next);
    setupLevel(next);
  };

  const handleRestart = () => {
    setSandboxMode(false);
    setActiveView('sourceControl');
    setOpenFile(null);
    setCurrentLevel(0);
    setupLevel(0);
  };

  // ── Close context menu on window resize / scroll ────────────────────────────

  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [contextMenu]);

  // ── Auto-advance steps ───────────────────────────────────────────────────────

  useEffect(() => {
    if (isLevelComplete || sandboxMode) return;
    const step = steps[currentStep];
    const snapshot = {
      stagedFiles, changedFiles,
      showCommitToast, showPushToast, showDiscardToast, showRevertToast,
      currentBranch, diffFile, history,
    };
    if (step?.trigger?.(snapshot)) {
      setCurrentStep(prev => prev + 1);
    }
  }, [stagedFiles, changedFiles, showCommitToast, showPushToast, showDiscardToast, showRevertToast, currentStep, currentBranch, diffFile, history, isLevelComplete, sandboxMode, steps]);

  // ── Helpers ──────────────────────────────────────────────────────────────────

  const getFileIcon = (type, size = 14) => {
    if (type === 'javascript') return <FileCode size={size} className="text-yellow-400" />;
    if (type === 'css')        return <FileCode size={size} className="text-sky-300" />;
    if (type === 'html')       return <FileCode size={size} className="text-orange-400" />;
    if (type === 'markdown')   return <FileCode size={size} className="text-blue-300" />;
    if (type === 'python')     return <FileCode size={size} className="text-green-400" />;
    return <FileCode size={size} className="text-gray-400" />;
  };

  // ── File status badge ─────────────────────────────────────────────────────

  const getFileStatus = (name) => {
    if (stagedFiles.some(f => f.name === name))  return { badge: 'A', color: 'text-blue-400' };
    if (changedFiles.some(f => f.name === name)) {
      const f = changedFiles.find(f => f.name === name);
      return f.status === 'U'
        ? { badge: 'U', color: 'text-green-500' }
        : { badge: 'M', color: 'text-purple-400' };
    }
    return null;
  };

  // ── Render ───────────────────────────────────────────────────────────────────

  const showFileViewer = openFile && !diffFile;
  const showRevertPane = !diffFile && !openFile && revertView;
  const showGitGraph   = !diffFile && !openFile && !revertView;

  return (
    <div className="flex h-screen w-full bg-vscode-shell text-vscode-text font-sans overflow-hidden select-none">

      {/* Activity Bar */}
      <div className="w-12 bg-vscode-activity flex flex-col items-center py-4 space-y-4 border-r border-vscode-border">
        <div
          onClick={() => setActiveView(v => v === 'explorer' ? 'sourceControl' : 'explorer')}
          className={`p-2 cursor-pointer transition-colors ${activeView === 'explorer' ? 'text-white border-l-2 border-white' : 'text-gray-500 hover:text-gray-300'}`}
          title="Explorer"
        >
          <Files size={24} />
        </div>
        <div
          onClick={() => setActiveView(v => v === 'sourceControl' ? 'explorer' : 'sourceControl')}
          className={`relative p-2 cursor-pointer transition-colors ${activeView === 'sourceControl' ? 'text-white border-l-2 border-white' : 'text-gray-500 hover:text-gray-300'}`}
          title="Source Control"
        >
          <GitBranch size={24} />
          {(changedFiles.length + stagedFiles.length) > 0 && (
            <span className="absolute top-1 right-1 bg-vscode-accent text-white text-[10px] font-bold px-1 rounded-full min-w-[16px] text-center">
              {changedFiles.length + stagedFiles.length}
            </span>
          )}
        </div>
        <div className="p-2 text-gray-500"><Search size={24} /></div>
        <div className="mt-auto p-2 text-gray-500"><Settings size={24} /></div>
      </div>

      {/* Sidebar */}
      <div className="w-72 bg-vscode-bg flex flex-col border-r border-vscode-border">

        {/* ── Explorer sidebar ── */}
        {activeView === 'explorer' && (
          <>
            <div className="p-3 text-[11px] font-semibold text-gray-400 uppercase tracking-tighter">
              Explorer
            </div>
            <div className="flex-1 overflow-y-auto">
              <div className="mb-1">
                <div className="flex items-center px-2 py-1 text-[11px] font-bold text-gray-300 cursor-pointer hover:bg-vscode-hover">
                  <ChevronDown size={14} className="mr-1" />
                  MY PROJECT
                </div>
                <div className="py-1">
                  {projectFiles.map((file) => {
                    const status = getFileStatus(file.name);
                    const isActive = openFile === file.name;
                    return (
                      <div
                        key={file.name}
                        onClick={() => handleOpenFile(file.name)}
                        className={`flex items-center px-6 py-0.5 cursor-pointer text-[13px] group
                          ${isActive ? 'bg-vscode-selected' : 'hover:bg-vscode-hover'}`}
                      >
                        <div className="mr-2">{getFileIcon(file.type)}</div>
                        <span className={`flex-1 truncate ${status ? 'text-vscode-text' : 'text-gray-400'}`}>
                          {file.name}
                        </span>
                        {status && (
                          <span className={`text-[11px] font-bold w-4 text-center ${status.color}`}>
                            {status.badge}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            {sandboxMode && (
              <div className="px-3 py-2 border-t border-vscode-border text-[11px] text-gray-500">
                Click a file to edit it, then stage and commit.
              </div>
            )}
          </>
        )}

        {/* ── Source Control sidebar ── */}
        {activeView === 'sourceControl' && (
          <>
            <div className="p-3 text-[11px] font-semibold flex justify-between items-center text-gray-400 uppercase tracking-tighter">
              Source Control: Git
              <div className="flex space-x-2">
                <RefreshCw size={14} className="hover:text-white cursor-pointer" />
                <Check     size={14} className="hover:text-white cursor-pointer" />
                <MoreHorizontal size={14} className="hover:text-white cursor-pointer" />
              </div>
            </div>

            <div className="px-3 py-2 space-y-2">
              <textarea
                value={commitMessage}
                onChange={(e) => setCommitMessage(e.target.value)}
                placeholder="Commit message..."
                className="w-full bg-vscode-surface text-white text-xs p-2 rounded border border-vscode-border-soft focus:border-vscode-accent outline-none resize-none h-20"
              />

              <div className={`flex w-full ${commitShake ? 'animate-shake' : ''}`}>
                <button
                  onClick={handleCommit}
                  className={`flex-1 bg-vscode-accent hover:bg-vscode-accent-hover text-white text-xs py-1.5 font-semibold flex items-center justify-center rounded-l border-r border-vscode-border-soft transition-colors ${stagedFiles.length === 0 || !commitMessage.trim() ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <Check size={16} className="mr-1" /> Commit
                </button>
                <button className="bg-vscode-accent hover:bg-vscode-accent-hover px-2 rounded-r flex items-center transition-colors">
                  <ChevronDown size={14} className="text-white" />
                </button>
              </div>
              {commitShake && (
                <span className="text-[11px] text-red-400 -mt-1">Please enter a commit message.</span>
              )}

              {features.remote && (
                <button
                  onClick={handlePush}
                  className={`w-full flex items-center justify-center text-xs py-1.5 font-semibold rounded border transition-colors ${aheadCount > 0 ? 'bg-[#1e5a1e] hover:bg-[#256325] border-[#2a7a2a] text-green-300' : 'bg-vscode-surface border-vscode-border-soft text-gray-500 cursor-not-allowed'}`}
                >
                  <ArrowUp size={14} className="mr-1" />
                  Sync Changes {aheadCount > 0 ? `(${aheadCount})` : ''}
                </button>
              )}
            </div>

            {/* File lists */}
            <div className="flex-1 overflow-y-auto mt-2">
              {stagedFiles.length > 0 && (
                <div className="mb-2">
                  <div className="flex items-center px-2 py-1 bg-vscode-hover text-[11px] font-bold">
                    <ChevronDown size={14} className="mr-1" />
                    <span className="flex-1">STAGED CHANGES</span>
                    <span className="bg-vscode-border-soft px-1.5 rounded-full text-[10px] mr-1">{stagedFiles.length}</span>
                  </div>
                  <div className="py-1">
                    {stagedFiles.map((file) => (
                      <div
                        key={file.name}
                        onClick={() => { if (features.diff) { setDiffFile(file.name); setOpenFile(null); } }}
                        className={`flex items-center px-4 py-0.5 group text-[13px] ${features.diff ? 'hover:bg-vscode-hover cursor-pointer' : ''} ${diffFile === file.name ? 'bg-vscode-selected' : ''}`}
                      >
                        <div className="mr-2">{getFileIcon(file.type)}</div>
                        <span className="flex-1 text-vscode-text truncate">{file.name}</span>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleUnstageFile(file); }}
                          className="opacity-0 group-hover:opacity-100 pr-2"
                        >
                          <Undo2 size={14} className="text-gray-400 hover:text-white rotate-90" />
                        </button>
                        <span className="text-[11px] font-bold w-4 text-center text-blue-400">A</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center px-2 py-1 bg-vscode-hover text-[11px] font-bold">
                  <ChevronDown size={14} className="mr-1" />
                  <span className="flex-1">CHANGES</span>
                  <span className="bg-vscode-border-soft px-1.5 rounded-full text-[10px] mr-1">{changedFiles.length}</span>
                </div>
                <div className="py-1">
                  {changedFiles.map((file) => (
                    <div
                      key={file.name}
                      onClick={() => {
                        if (features.diff) { setDiffFile(file.name); setOpenFile(null); }
                      }}
                      className={`flex items-center px-4 py-0.5 group text-[13px]
                        ${features.diff ? 'hover:bg-vscode-hover cursor-pointer' : ''}
                        ${stepData?.highlight === file.name ? 'bg-blue-900/20' : ''}
                        ${diffFile === file.name ? 'bg-vscode-selected' : ''}`}
                    >
                      <div className="mr-2">{getFileIcon(file.type)}</div>
                      <span className="flex-1 text-vscode-text truncate">{file.name}</span>
                      {features.discard && (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDiscardFile(file); }}
                          title="Discard Changes"
                          className="pr-1 opacity-0 group-hover:opacity-100"
                        >
                          <Undo2 size={14} className="text-gray-400 hover:text-white" />
                        </button>
                      )}
                      <button
                        onClick={(e) => { e.stopPropagation(); handleStageFile(file); }}
                        title="Stage Changes"
                        className="pr-2 opacity-0 group-hover:opacity-100"
                      >
                        <Plus size={14} className="text-gray-400 hover:text-white" />
                      </button>
                      <span className={`text-[11px] font-bold w-4 text-center ${file.status === 'U' ? 'text-green-500' : 'text-purple-400'}`}>
                        {file.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col bg-vscode-canvas">

        {/* Tab bar */}
        <div className="h-9 bg-vscode-shell flex items-center border-b border-vscode-border">
          <div
            onClick={() => { setDiffFile(null); setOpenFile(null); setRevertView(null); }}
            className={`flex items-center px-3 h-full border-r border-vscode-border text-xs cursor-pointer ${showGitGraph ? 'text-purple-400 bg-vscode-bg' : 'text-gray-500 hover:bg-vscode-surface'}`}
          >
            <GitGraph size={14} className="mr-2" /> Git Graph
          </div>
          {revertView && (
            <div
              onClick={() => { setDiffFile(null); setOpenFile(null); }}
              className={`flex items-center px-3 h-full border-r border-vscode-border text-xs cursor-pointer ${showRevertPane ? 'text-white bg-vscode-bg' : 'text-gray-500 hover:bg-vscode-surface'}`}
            >
              <Undo2 size={14} className="mr-2 text-purple-400" />
              {revertView.fileName} (revert)
              <button onClick={(e) => { e.stopPropagation(); setRevertView(null); }} className="ml-2 text-gray-500 hover:text-white">
                <X size={12} />
              </button>
            </div>
          )}
          {diffFile && (
            <div className="flex items-center px-3 h-full border-r border-vscode-border text-xs text-white bg-vscode-bg">
              <FileCode size={14} className="mr-2 text-yellow-400" />
              {diffFile}
              <button onClick={() => setDiffFile(null)} className="ml-2 text-gray-500 hover:text-white">
                <X size={12} />
              </button>
            </div>
          )}
          {openFile && (
            <div
              onClick={() => setDiffFile(null)}
              className={`flex items-center px-3 h-full border-r border-vscode-border text-xs cursor-pointer ${showFileViewer ? 'text-white bg-vscode-bg' : 'text-gray-500 hover:bg-vscode-surface'}`}
            >
              {getFileIcon(getTypeFromName(openFile), 14)}
              <span className="ml-2">{openFile}</span>
              {sandboxMode && changedFiles.some(f => f.name === openFile) && (
                <span className="ml-1 text-[10px] text-purple-400">●</span>
              )}
              <button onClick={(e) => { e.stopPropagation(); setOpenFile(null); }} className="ml-2 text-gray-500 hover:text-white">
                <X size={12} />
              </button>
            </div>
          )}
        </div>

        {/* Diff view */}
        {diffFile && (
          <div className="flex-1 overflow-auto bg-vscode-bg font-mono text-xs">
            <div className="px-4 py-2 border-b border-vscode-border text-[11px]">
              <span className="text-red-400">--- a/{diffFile}</span>
              <span className="mx-4 text-gray-600">|</span>
              <span className="text-green-400">+++ b/{diffFile}</span>
            </div>
            <table className="w-full border-collapse">
              <tbody>
                {(sandboxMode
                  ? computeDiff(originalContents[diffFile] ?? '', fileContents[diffFile] ?? '')
                  : (FILE_DIFFS[diffFile] || [])
                ).map((line, i) => {
                  if (line.type === 'hunk') return (
                    <tr key={i} className="bg-[#0d2a3a]">
                      <td className="w-8 px-2 text-right text-[#4a7a9b] select-none border-r border-vscode-border" />
                      <td className="w-8 px-2 text-right text-[#4a7a9b] select-none border-r border-vscode-border" />
                      <td className="px-4 py-0.5 text-[#4a9ac4]">{line.content}</td>
                    </tr>
                  );
                  const bg        = line.type === 'added' ? 'bg-[#0f2a0f]' : line.type === 'removed' ? 'bg-[#2a0f0f]' : '';
                  const prefix    = line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' ';
                  const textColor = line.type === 'added' ? 'text-green-300' : line.type === 'removed' ? 'text-red-300' : 'text-gray-300';
                  const numColor  = line.type === 'added' ? 'text-green-600' : line.type === 'removed' ? 'text-red-600' : 'text-gray-600';
                  return (
                    <tr key={i} className={`${bg} hover:brightness-110`}>
                      <td className={`w-8 px-2 text-right ${numColor} select-none border-r border-vscode-border`}>{line.type !== 'added'   ? line.ln : ''}</td>
                      <td className={`w-8 px-2 text-right ${numColor} select-none border-r border-vscode-border`}>{line.type !== 'removed' ? (line.lnNew ?? line.ln) : ''}</td>
                      <td className={`px-4 py-0.5 whitespace-pre ${textColor}`}>
                        <span className="select-none mr-2 opacity-60">{prefix}</span>{line.content}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* File viewer / editor */}
        {showFileViewer && (() => {
          const content  = fileContents[openFile] || '';
          const fileType = getTypeFromName(openFile);
          const highlighted = highlightCode(content, fileType);
          return (
            <div className="flex-1 flex flex-col overflow-hidden bg-vscode-bg">
              {/* Header bar */}
              <div className="h-8 flex items-center px-4 border-b border-vscode-border text-[11px] text-gray-500 shrink-0">
                <span className="text-gray-400">MY PROJECT</span>
                <ChevronRight size={12} className="mx-1" />
                <span className={`${changedFiles.some(f => f.name === openFile) ? 'text-purple-300' : 'text-gray-300'}`}>
                  {openFile}
                </span>
                <span className="ml-3 px-1.5 py-0.5 rounded bg-vscode-hover border border-vscode-border-soft text-[10px]">
                  {sandboxMode ? 'editable' : 'read-only'}
                </span>
              </div>

              {/* Content */}
              <div className="flex-1 flex overflow-hidden font-mono text-xs">
                {/* Line numbers — scrolls with content via shared wrapper */}
                <div className="py-4 px-3 text-right text-gray-600 select-none border-r border-vscode-border min-w-[3rem] shrink-0">
                  {content.split('\n').map((_, i) => (
                    <div key={i} className="leading-5">{i + 1}</div>
                  ))}
                </div>

                {/* Editor area */}
                {sandboxMode ? (
                  // Overlay: highlighted <pre> (overflow-hidden, positioned by textarea scroll)
                  // behind a transparent <textarea> that is the single scroll driver.
                  <div className="relative flex-1">
                    <pre
                      ref={highlightPreRef}
                      className="absolute inset-0 m-0 py-4 px-4 leading-5 whitespace-pre pointer-events-none overflow-hidden"
                      dangerouslySetInnerHTML={{ __html: highlighted + '\n' }}
                    />
                    <textarea
                      value={content}
                      onChange={(e) => handleFileEdit(openFile, e.target.value)}
                      onScroll={(e) => {
                        if (highlightPreRef.current) {
                          highlightPreRef.current.scrollTop = e.target.scrollTop;
                          highlightPreRef.current.scrollLeft = e.target.scrollLeft;
                        }
                      }}
                      className="absolute inset-0 w-full h-full py-4 px-4 leading-5 bg-transparent text-transparent caret-white outline-none resize-none whitespace-pre overflow-auto"
                      spellCheck={false}
                      autoCorrect="off"
                      autoCapitalize="off"
                    />
                  </div>
                ) : (
                  <pre
                    className="flex-1 m-0 py-4 px-4 leading-5 overflow-auto whitespace-pre"
                    dangerouslySetInnerHTML={{ __html: highlighted }}
                  />
                )}
              </div>
            </div>
          );
        })()}

        {/* Revert split view */}
        {showRevertPane && (
          <div className="flex-1 flex overflow-hidden">
            {/* Left pane — before revert */}
            <div className="flex-1 flex flex-col border-r border-vscode-border min-w-0">
              <div className="h-8 bg-[#2a0f0f] flex items-center px-4 text-[11px] border-b border-vscode-border shrink-0">
                <span className="text-red-400 font-semibold">BEFORE</span>
                <span className="text-gray-500 mx-2">—</span>
                <span className="text-gray-400">{revertView.fileName}</span>
                <span className="text-gray-600 mx-2">•</span>
                <span className="text-gray-500 italic">{revertView.commitMsg}</span>
              </div>
              <div className="flex-1 overflow-auto bg-vscode-bg font-mono text-xs">
                <table className="w-full border-collapse">
                  <tbody>
                    {[
                      { ln: 1,  code: 'function renderPage() {' },
                      { ln: 2,  code: '  const title = "Welcome to the App";' },
                      { ln: 3,  code: '  const el = document.getElementById("app");' },
                      { ln: 4,  code: '' },
                      { ln: 5,  code: '  // ── broken feature ──────────────────', hl: 'red' },
                      { ln: 6,  code: '  const data = fetchSync("/api/data");',    hl: 'red' },
                      { ln: 7,  code: '  if (data.status = 200) {',                hl: 'red' },
                      { ln: 8,  code: '    el.innerHTML = data.body;',              hl: 'red' },
                      { ln: 9,  code: '  }',                                        hl: 'red' },
                      { ln: 10, code: '  // ────────────────────────────────────', hl: 'red' },
                      { ln: 11, code: '' },
                      { ln: 12, code: '  el.innerHTML = `<h1>${title}</h1>`;' },
                      { ln: 13, code: '  el.setAttribute("data-version", "2.0");' },
                      { ln: 14, code: '}' },
                    ].map((line) => (
                      <tr key={line.ln} className={line.hl === 'red' ? 'bg-[#2a0f0f]' : ''}>
                        <td className="w-10 px-3 text-right text-gray-600 select-none border-r border-vscode-border">{line.ln}</td>
                        <td className={`px-4 py-0.5 whitespace-pre ${line.hl === 'red' ? 'text-red-300' : 'text-gray-300'}`}>{line.code}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            {/* Right pane — after revert */}
            <div className="flex-1 flex flex-col min-w-0">
              <div className="h-8 bg-[#0f2a0f] flex items-center px-4 text-[11px] border-b border-vscode-border shrink-0">
                <span className="text-green-400 font-semibold">AFTER REVERT</span>
                <span className="text-gray-500 mx-2">—</span>
                <span className="text-gray-400">{revertView.fileName}</span>
                <span className="text-gray-600 mx-2">•</span>
                <span className="text-gray-500 italic">broken code removed</span>
              </div>
              <div className="flex-1 overflow-auto bg-vscode-bg font-mono text-xs">
                <table className="w-full border-collapse">
                  <tbody>
                    {[
                      { ln: 1, code: 'function renderPage() {' },
                      { ln: 2, code: '  const title = "Welcome to the App";' },
                      { ln: 3, code: '  const el = document.getElementById("app");' },
                      { ln: 4, code: '' },
                      { ln: 5, code: '  el.innerHTML = `<h1>${title}</h1>`;' },
                      { ln: 6, code: '  el.setAttribute("data-version", "2.0");' },
                      { ln: 7, code: '}' },
                    ].map((line) => (
                      <tr key={line.ln}>
                        <td className="w-10 px-3 text-right text-gray-600 select-none border-r border-vscode-border">{line.ln}</td>
                        <td className="px-4 py-0.5 whitespace-pre text-gray-300">{line.code}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Git Graph (hidden when diff, file viewer, or revert view is open) */}
        {showGitGraph && <>
          <div className="h-10 bg-vscode-bg flex items-center px-4 space-x-6 text-xs border-b border-vscode-border text-gray-400">
            <div className="flex items-center">
              <span className="mr-2">Branches:</span>
              <div className="bg-vscode-surface border border-vscode-border-soft px-2 py-0.5 rounded w-48 flex justify-between items-center">
                {currentBranch} <ChevronDown size={12} />
              </div>
            </div>
            {features.remote && (
              <div className="flex items-center space-x-2">
                <input type="checkbox" checked readOnly className="accent-vscode-accent" />
                <span>Remote Branches</span>
              </div>
            )}
            <div className="flex-1 flex justify-end space-x-4">
              <Search size={14} /><Filter size={14} /><RefreshCw size={14} />
            </div>
          </div>

          <div className="flex-1 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-vscode-bg text-gray-400 border-b border-vscode-border">
                <tr>
                  <th className="px-4 py-2 font-normal w-24">Graph</th>
                  <th className="px-4 py-2 font-normal">Description</th>
                  <th className="px-4 py-2 font-normal w-32">Date</th>
                  <th className="px-4 py-2 font-normal w-24">Author</th>
                  <th className="px-4 py-2 font-normal w-24">Commit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-vscode-border">
                <tr className="bg-vscode-bg/40 hover:bg-vscode-hover cursor-pointer transition-colors">
                  <td className="px-4 py-3 relative">
                    <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-blue-400" />
                    <div className="absolute left-[21px] top-4 w-2.5 h-2.5 rounded-full border-2 border-blue-400 bg-vscode-bg" />
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-bold text-white">Uncommitted Changes ({changedFiles.length + stagedFiles.length})</span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">Working Directory</td>
                  <td className="px-4 py-3 text-gray-500">*</td>
                  <td className="px-4 py-3 text-gray-500">*</td>
                </tr>
                {history.map((c) => (
                  <tr key={c.id} onContextMenu={(e) => handleCommitRightClick(e, c)} className="hover:bg-vscode-hover cursor-pointer transition-colors group/row">
                    <td className="px-4 py-2 relative">
                      <div className={`absolute left-6 top-0 bottom-0 w-0.5 ${c.dot}`} />
                      <div className={`absolute left-[21px] top-3 w-2.5 h-2.5 rounded-full ${c.dot}`} />
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex items-center flex-wrap gap-1">
                        {Object.entries(branchHeads)
                          .filter(([, headId]) => headId === c.id)
                          .map(([name]) => (
                            <BranchLabel key={name} name={name} isCurrent={name === currentBranch} />
                          ))}
                        {features.remote && c.id === originHeadId && <BranchLabel name="origin/main" variant="remote" />}
                        <span className="text-gray-300">{c.msg}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2 text-gray-500">{c.date}</td>
                    <td className="px-4 py-2 text-gray-500">{c.author}</td>
                    <td className="px-4 py-2 text-gray-500 font-mono underline decoration-dotted decoration-gray-700">{c.id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>}

        {/* ── Tutorial Overlay ─────────────────────────────────────────────── */}
        {!sandboxMode && (
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-[660px] bg-vscode-overlay border border-vscode-accent shadow-2xl rounded-2xl overflow-hidden z-50">

            <div className="flex items-center justify-between px-6 pt-5 pb-3">
              <div className="flex gap-2">
                {LEVELS.map((lvl, i) => {
                  const isPast = i < currentLevel;
                  return (
                    <div
                      key={lvl.id}
                      onClick={isPast ? () => { setCurrentLevel(i); setupLevel(i); } : undefined}
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-colors ${
                        i === currentLevel
                          ? 'bg-vscode-accent border-vscode-overlay-accent text-white'
                          : isPast
                          ? 'bg-vscode-tutorial-surface border-vscode-tutorial-mid text-vscode-overlay-accent cursor-pointer hover:bg-vscode-tutorial-hover hover:border-vscode-accent-hover'
                          : 'bg-transparent border-vscode-tutorial-track text-gray-600'
                      }`}
                    >
                      Level {i + 1}
                    </div>
                  );
                })}
              </div>
              <span className="text-[11px] text-gray-500">
                {isLevelComplete ? '✓' : `${currentStep + 1} / ${steps.length}`}
              </span>
            </div>

            <div className="h-1 bg-vscode-tutorial-track mx-6 rounded-full mb-5">
              <div
                className="h-1 bg-vscode-overlay-accent rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, (currentStep / steps.length) * 100)}%` }}
              />
            </div>

            <div className="px-6 pb-6">
              {isTutorialComplete ? (
                <>
                  <p className="text-vscode-overlay-heading font-bold text-lg mb-3">Tutorial Complete!</p>
                  <p className="text-sm leading-relaxed text-gray-300 mb-5">
                    You've mastered the core Git workflow: stage → commit → read diffs → discard mistakes → branch → push. These concepts cover 90% of what you'll do every day as a developer.
                  </p>
                  <p className="text-sm leading-relaxed text-gray-400 mb-5">
                    Want to keep practising? Open the sandbox — the workspace is yours. Edit real files, stage changes, commit, push, and revert freely.
                  </p>
                  <div className="flex justify-between items-center">
                    <button onClick={handleRestart} className="text-xs text-gray-400 hover:text-white px-3 py-2 rounded-lg border border-vscode-tutorial-mid hover:border-vscode-accent-hover transition-colors">
                      Restart from Level 1
                    </button>
                    <button onClick={handleEnterSandbox} className="text-sm bg-vscode-accent hover:bg-vscode-accent-hover text-white px-6 py-2 rounded-lg font-bold transition-colors">
                      Open Sandbox →
                    </button>
                  </div>
                </>
              ) : isLevelComplete ? (
                <>
                  <p className="text-vscode-overlay-heading font-bold text-lg mb-3">
                    Level {currentLevel + 1}: {level.subtitle} — Complete!
                  </p>
                  <p className="text-sm leading-relaxed text-gray-300 mb-5">{level.completeMsg}</p>
                  <div className="flex justify-between items-center">
                    <button
                      onClick={() => goBack(currentStep - 1)}
                      className="text-xs text-gray-400 hover:text-white px-3 py-2 rounded-lg border border-vscode-tutorial-mid hover:border-vscode-accent-hover transition-colors"
                    >
                      ← Back
                    </button>
                    <button onClick={handleNextLevel} className="text-sm bg-vscode-accent hover:bg-vscode-accent-hover text-white px-6 py-2 rounded-lg font-bold transition-colors">
                      Level {currentLevel + 2}: {LEVELS[currentLevel + 1].subtitle} →
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start mb-4">
                    <div className="w-8 h-8 rounded-full bg-vscode-accent flex items-center justify-center text-sm font-bold text-white mr-4 shrink-0">
                      {currentStep + 1}
                    </div>
                    <span className="text-vscode-overlay-heading font-bold text-base leading-tight pt-1">
                      {stepData.title}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-gray-300 mb-4">{typeof stepData.content === 'function' ? stepData.content({ currentBranch }) : stepData.content}</p>

                  {stepData.action && (
                    <div className="flex items-start bg-[#0f2a3a] border border-[#1e4a6a] rounded-lg px-4 py-3 mb-5">
                      <span className="text-[11px] text-[#60b8e0] font-semibold uppercase tracking-wide mr-3 shrink-0 mt-0.5">Your turn:</span>
                      <span className="text-sm text-[#a0d4f0]">{typeof stepData.action === 'function' ? stepData.action({ currentBranch }) : stepData.action}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => goBack(Math.max(0, currentStep - 1))}
                        disabled={currentStep === 0}
                        className="text-xs text-gray-400 hover:text-white disabled:opacity-25 disabled:cursor-not-allowed px-3 py-2 rounded-lg border border-vscode-tutorial-mid hover:border-vscode-accent-hover transition-colors"
                      >
                        ← Back
                      </button>
                      <div className="flex gap-1.5">
                        {steps.map((_, i) => (
                          <button
                            key={i}
                            onClick={() => { if (i < currentStep) goBack(i); }}
                            className={`w-2 h-2 rounded-full transition-colors ${i === currentStep ? 'bg-vscode-overlay-accent' : i < currentStep ? 'bg-vscode-accent hover:bg-vscode-accent-hover cursor-pointer' : 'bg-vscode-tutorial-track cursor-default'}`}
                          />
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={() => setCurrentStep(prev => prev + 1)}
                      className="text-sm bg-vscode-accent hover:bg-vscode-accent-hover text-white px-6 py-2 rounded-lg font-bold transition-colors"
                    >
                      {stepData.action ? 'Skip →' : 'Next →'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ── Sandbox banner ───────────────────────────────────────────────── */}
        {sandboxMode && (
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-vscode-overlay border border-vscode-accent shadow-xl rounded-xl px-5 py-3 z-50 flex items-center gap-4">
            <span className="text-vscode-overlay-heading font-bold text-sm">Sandbox Mode</span>
            <span className="text-gray-400 text-xs">Edit files in the Explorer, then stage → commit → push.</span>
            <button
              onClick={handleRestart}
              className="text-xs text-gray-400 hover:text-white px-3 py-1.5 rounded-lg border border-vscode-tutorial-mid hover:border-vscode-accent-hover transition-colors ml-2"
            >
              Restart Tutorial
            </button>
          </div>
        )}

        {/* Status Bar */}
        <div className="h-6 bg-vscode-status-bar flex items-center px-3 text-white text-[11px] justify-between">
          <div className="flex items-center space-x-3">
            <div className="flex items-center"><GitBranch size={12} className="mr-1" /> {currentBranch}{changedFiles.length + stagedFiles.length > 0 ? '*' : ''}</div>
            {features.remote && (
              <div className="flex items-center cursor-pointer hover:underline" onClick={handlePush} title="Sync Changes">
                <ArrowDown size={12} className="mr-0.5" /> 0
                <ArrowUp   size={12} className="ml-1 mr-0.5" /> {aheadCount}
              </div>
            )}
          </div>
          <div className="flex items-center space-x-4">
            <Terminal size={12} /><Layout size={12} /><span>UTF-8</span>
          </div>
        </div>
      </div>

      {/* Commit toast */}
      {showCommitToast && (
        <div className="absolute bottom-16 right-8 bg-vscode-bg border border-green-500/50 p-4 rounded-lg shadow-2xl flex items-center space-x-3">
          <div className="h-6 w-6 bg-green-500 rounded-full flex items-center justify-center">
            <Check size={14} className="text-white" />
          </div>
          <div className="text-xs font-bold text-white">Snapshot Saved to History!</div>
        </div>
      )}

      {/* Discard toast */}
      {showDiscardToast && (
        <div className="absolute bottom-16 right-8 bg-vscode-bg border border-yellow-500/50 p-4 rounded-lg shadow-2xl flex items-center space-x-3">
          <div className="h-6 w-6 bg-yellow-500 rounded-full flex items-center justify-center">
            <Undo2 size={14} className="text-white" />
          </div>
          <div className="text-xs font-bold text-white">Changes Discarded</div>
        </div>
      )}

      {/* Revert toast */}
      {showRevertToast && (
        <div className="absolute bottom-16 right-8 bg-vscode-bg border border-purple-500/50 p-4 rounded-lg shadow-2xl flex items-center space-x-3">
          <div className="h-6 w-6 bg-purple-500 rounded-full flex items-center justify-center">
            <Undo2 size={14} className="text-white" />
          </div>
          <div className="text-xs font-bold text-white">Commit Reverted!</div>
        </div>
      )}

      {/* Push toast */}
      {showPushToast && (
        <div className="absolute bottom-28 right-8 bg-vscode-bg border border-orange-500/50 p-4 rounded-lg shadow-2xl flex items-center space-x-3">
          <div className="h-6 w-6 bg-orange-500 rounded-full flex items-center justify-center">
            <ArrowUp size={14} className="text-white" />
          </div>
          <div className="text-xs font-bold text-white">Pushed to origin/main!</div>
        </div>
      )}

      {/* Right-click context menu */}
      {contextMenu && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setContextMenu(null)} />
          <div
            className="fixed z-50 bg-vscode-surface border border-vscode-menu-border rounded shadow-2xl py-1 min-w-[200px] text-[13px]"
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            <button
              onClick={handleOpenBranchInput}
              className="w-full text-left px-4 py-1.5 hover:bg-vscode-menu-hover text-white flex items-center gap-2"
            >
              <GitBranch size={14} className="text-gray-400" />
              Create Branch...
            </button>
            {features.revertCommit && (() => {
              const isHead = contextMenu.commit.id === branchHeads[currentBranch];
              const isBaseCommit = BASE_HISTORY_IDS.has(contextMenu.commit.id);
              const isUserMadeSandboxCommit = sandboxMode && !sandboxBaseIds.includes(contextMenu.commit.id);
              const enabled = sandboxMode ? isUserMadeSandboxCommit : (isHead && !isBaseCommit);
              return (
                <button
                  onClick={enabled ? handleRevertCommit : undefined}
                  className={`w-full text-left px-4 py-1.5 flex items-center gap-2 ${enabled ? 'hover:bg-vscode-menu-hover text-white cursor-pointer' : 'text-gray-500 cursor-not-allowed'}`}
                >
                  <Undo2 size={14} className={enabled ? 'text-gray-400' : 'text-gray-600'} />
                  Revert Commit
                </button>
              );
            })()}
            <div className="my-1 border-t border-vscode-menu-border" />
            <button className="w-full text-left px-4 py-1.5 text-gray-500 flex items-center gap-2 cursor-not-allowed">
              <Check size={14} className="text-gray-600" />
              Checkout...
            </button>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(contextMenu.commit.id);
                setContextMenu(null);
              }}
              className="w-full text-left px-4 py-1.5 hover:bg-vscode-menu-hover text-white flex items-center gap-2"
            >
              <FileCode size={14} className="text-gray-400" />
              Copy Commit Hash
            </button>
          </div>
        </>
      )}

      {/* Branch name quick-input */}
      {branchInput && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setBranchInput(null)} />
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[480px] bg-vscode-surface border border-vscode-menu-border rounded-lg shadow-2xl overflow-hidden">
            <div className="px-4 py-2 text-[11px] text-gray-400 border-b border-vscode-border-soft">
              Branch name — will branch from <span className="font-mono text-gray-300">{branchInput.commitId}</span>
            </div>
            <input
              autoFocus
              value={branchName}
              onChange={(e) => { setBranchName(e.target.value); setBranchError(''); }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleConfirmBranch();
                if (e.key === 'Escape') setBranchInput(null);
              }}
              placeholder="Branch name..."
              className={`w-full bg-transparent text-white text-sm px-4 py-3 outline-none placeholder-gray-600 ${branchError ? 'text-red-300' : ''}`}
            />
            {branchError && (
              <div className="px-4 py-1.5 text-[11px] text-red-400 bg-red-900/20">{branchError}</div>
            )}
            <div className="flex justify-end gap-2 px-4 py-2 border-t border-vscode-border-soft bg-vscode-bg">
              <button onClick={() => setBranchInput(null)} className="text-xs text-gray-400 hover:text-white px-3 py-1 rounded border border-vscode-border-soft hover:border-vscode-accent-hover transition-colors">
                Cancel
              </button>
              <button onClick={handleConfirmBranch} className="text-xs bg-[#0e639c] hover:bg-[#1177bb] text-white px-4 py-1 rounded font-semibold transition-colors">
                Create Branch
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default App;
