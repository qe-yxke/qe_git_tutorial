const CONTEXT = 3;
const MAX_CELLS = 200_000; // ~450-line files — beyond this the O(M×N) LCS would freeze

export function computeDiff(original, modified) {
  if (original === modified) return [];

  const a = original === '' ? [] : original.split('\n');
  const b = modified  === '' ? [] : modified.split('\n');
  const m = a.length, n = b.length;

  if (m * n > MAX_CELLS) {
    return [{ type: 'hunk', content: `@@ file too large to diff (${m} / ${n} lines) @@` }];
  }

  // LCS table
  const dp = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i-1] === b[j-1]
        ? dp[i-1][j-1] + 1
        : Math.max(dp[i-1][j], dp[i][j-1]);

  // Backtrack
  const script = [];
  let i = m, j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i-1] === b[j-1]) {
      script.push({ op: '=', ai: i-1, bi: j-1 });
      i--; j--;
    } else if (j > 0 && (i === 0 || dp[i][j-1] >= dp[i-1][j])) {
      script.push({ op: '+', bi: j-1 });
      j--;
    } else {
      script.push({ op: '-', ai: i-1 });
      i--;
    }
  }
  script.reverse();

  // Assign line numbers
  const lines = [];
  let oldLn = 1, newLn = 1;
  for (const s of script) {
    if (s.op === '=') {
      lines.push({ type: 'context', content: a[s.ai], ln: oldLn, lnNew: newLn });
      oldLn++; newLn++;
    } else if (s.op === '-') {
      lines.push({ type: 'removed', content: a[s.ai], ln: oldLn });
      oldLn++;
    } else {
      lines.push({ type: 'added', content: b[s.bi], ln: newLn });
      newLn++;
    }
  }

  // Group into hunks with CONTEXT lines around changes
  const changedIdxs = lines.map((l, i) => l.type !== 'context' ? i : -1).filter(i => i >= 0);
  if (changedIdxs.length === 0) return [];

  const result = [];
  let ci = 0;
  while (ci < changedIdxs.length) {
    const start = Math.max(0, changedIdxs[ci] - CONTEXT);
    let end = changedIdxs[ci] + CONTEXT;
    ci++;
    while (ci < changedIdxs.length && changedIdxs[ci] <= end + CONTEXT) {
      end = changedIdxs[ci] + CONTEXT;
      ci++;
    }
    end = Math.min(lines.length - 1, end);

    const slice = lines.slice(start, end + 1);
    const oldStart = slice.find(l => l.type !== 'added')?.ln ?? 1;
    const newStart = slice.find(l => l.type !== 'removed')?.lnNew
      ?? slice.find(l => l.type !== 'removed')?.ln
      ?? 1;
    const oldCount = slice.filter(l => l.type !== 'added').length;
    const newCount = slice.filter(l => l.type !== 'removed').length;

    result.push({ type: 'hunk', content: `@@ -${oldStart},${oldCount} +${newStart},${newCount} @@` });
    result.push(...slice);
  }

  return result;
}
