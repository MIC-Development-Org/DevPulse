"use client";

import * as React from "react";

export interface CommitNode {
  id: string;
  fullSha: string;
  message: string;
  author: string;
  timestamp: string;
  parents: string[];
  branchName?: string;
  filesChanged?: { name: string; additions: number; deletions: number }[];
  lane: number;
  step: number;
}

export interface BranchRef {
  name: string;
  sha: string;
  isHead: boolean;
}

export interface DagStats {
  commitCount: number;
  branchCount: number;
  mergeCount: number;
  rootCount: number;
}

export interface DagVerification {
  valid: boolean;
  message: string | null;
  checks: Array<{ name: string; passed: boolean; detail: string | null }>;
}

/** ------------------------------------------------------------------ */
/**  PURE GIT LOGIC (no React) — testable in isolation                */
/** ------------------------------------------------------------------ */

export interface GitState {
  commits: CommitNode[];
  branches: Record<string, string>;
  headBranch: string;
  selectedCommitId: string;
}

export interface GitCommandResult {
  state: GitState;
  logs: string[];
  error: string | null;
}

const INITIAL_COMMITS: CommitNode[] = [
  {
    id: "c18a4",
    fullSha: "c18a49f82d129038ba718921a902189031238910",
    message: "Initial repository commit",
    author: "DevPulse Learner <learner@devpulse.dev>",
    timestamp: "2 days ago",
    parents: [],
    lane: 0,
    step: 0,
    filesChanged: [{ name: "README.md", additions: 15, deletions: 0 }],
  },
  {
    id: "e92f1",
    fullSha: "e92f109283ba1290831a98210398120398120398",
    message: "Add basic HTML layout structure",
    author: "DevPulse Learner <learner@devpulse.dev>",
    timestamp: "1 day ago",
    parents: ["c18a4"],
    lane: 0,
    step: 1,
    filesChanged: [
      { name: "index.html", additions: 42, deletions: 0 },
      { name: "style.css", additions: 28, deletions: 0 },
    ],
  },
  {
    id: "3f7bc",
    fullSha: "3f7bc901a823901bcae812903123891023a98123",
    message: "Implement navigation bar and hero",
    author: "DevPulse Learner <learner@devpulse.dev>",
    timestamp: "18 hours ago",
    parents: ["e92f1"],
    lane: 0,
    step: 2,
    filesChanged: [{ name: "src/navbar.ts", additions: 35, deletions: 4 }],
  },
  {
    id: "b49de",
    fullSha: "b49de8a71923cb912048f0293e8912301fec841a",
    message: "Add responsive grid layout clamps",
    author: "DevPulse Learner <learner@devpulse.dev>",
    timestamp: "6 hours ago",
    parents: ["3f7bc"],
    lane: -1,
    step: 3,
    filesChanged: [{ name: "src/grid.css", additions: 19, deletions: 2 }],
  },
  {
    id: "7a15c",
    fullSha: "7a15c89120381092381209381209381209381209",
    message: "Draft auth token middleware validation",
    author: "DevPulse Learner <learner@devpulse.dev>",
    timestamp: "2 hours ago",
    parents: ["3f7bc"],
    lane: 1,
    step: 3,
    filesChanged: [{ name: "src/auth.ts", additions: 54, deletions: 0 }],
  },
];

const INITIAL_BRANCHES: Record<string, string> = {
  main: "3f7bc",
  "feature/ui": "b49de",
  "feature/auth": "7a15c",
};

const INITIAL_HEAD_BRANCH = "main";

const shortSha = () => Math.random().toString(36).substring(2, 7);
const fullSha = (prefix: string) =>
  `${prefix}${Math.random().toString(36).substring(2, 10)}${Math.random().toString(36).substring(2, 10)}`;

export const DEFAULT_GIT_AUTHOR = "DevPulse Learner <learner@devpulse.dev>";

const initialState: GitState = {
  commits: INITIAL_COMMITS,
  branches: INITIAL_BRANCHES,
  headBranch: INITIAL_HEAD_BRANCH,
  selectedCommitId: INITIAL_BRANCHES[INITIAL_HEAD_BRANCH],
};

const parseCommitMessage = (raw: string): string => {
  const match = raw.match(/-m\s+["'](.+)["']/);
  return match ? match[1] : "Update module implementation";
};

/** Execute a single git command against a GitState, returning new state + logs. */
export const executeGitCommand = (
  state: GitState,
  rawCmd: string,
  author: string = DEFAULT_GIT_AUTHOR
): GitCommandResult => {
  const trimmed = rawCmd.trim();
  if (!trimmed) return { state, logs: [], error: null };

  const logs: string[] = [];
  const add = (line: string | string[]) => {
    if (Array.isArray(line)) logs.push(...line);
    else logs.push(line);
  };
  const addMany = (lines: string[]) => logs.push(...lines);

  const { commits, branches, headBranch, selectedCommitId } = state;
  const activeCommitId = branches[headBranch] || commits[commits.length - 1]?.id || "";

  try {
    if (trimmed === "help" || trimmed === "git help") {
      addMany([
        `$ ${trimmed}`,
        "Available Commands:",
        "  git commit -m \"<message>\"   - Create a commit on active branch",
        "  git branch <name>             - Create new branch reference",
        "  git branch                    - List all branch heads",
        "  git checkout <name>           - Switch to branch / commit",
        "  git checkout -b <name>        - Create & switch to branch",
        "  git switch <name>             - Switch branch",
        "  git switch -c <name>          - Create & switch branch",
        "  git merge <branch>            - Create true 3-way merge commit",
        "  git reset --soft HEAD~1       - Move branch head back one commit",
        "  git log                       - Print commit history",
        "  git status                    - Show working tree state",
        "  git show <sha>                - Show commit details",
        "  git tag <name> [<sha>]        - Create/list tags",
        "  clear                         - Clear terminal screen",
      ]);
      return { state, logs, error: null };
    }

    if (!trimmed.startsWith("git") && trimmed !== "clear") {
      throw new Error("Command must start with 'git' or 'clear'");
    }

    const parts = trimmed.split(" ").filter(Boolean);
    const sub = parts[1];

    // --- clear ---
    if (trimmed === "clear") {
      addMany([
        "DevPulse Git DAG Engine v3.0 (Interactive Plumbing & Porcelain)",
        `HEAD pointing to branch '${headBranch}' (commit ${activeCommitId})`,
        "Terminal cleared. Type 'help' for commands.",
      ]);
      return { state, logs, error: null };
    }

    // --- git status ---
    if (sub === "status") {
      addMany([
        `On branch ${headBranch}`,
        `Your branch is up to date with 'origin/${headBranch}'.`,
        "nothing to commit, working tree clean",
      ]);
      return { state, logs, error: null };
    }

    // --- git log ---
    if (sub === "log") {
      const limit = parts.includes("--all") ? commits.length : 8;
      const logLines = commits
        .slice()
        .reverse()
        .map((c) => `* ${c.id} - (${c.author.split("<")[0].trim()}) ${c.message}`);
      addMany([
        `commit history (showing ${Math.min(limit, logLines.length)})`,
        ...logLines.slice(0, limit),
      ]);
      return { state, logs, error: null };
    }

    // --- git show <sha> ---
    if (sub === "show") {
      const target = parts[2];
      if (!target) throw new Error("usage: git show <sha>");
      const commit = commits.find((c) => c.id === target || c.fullSha.startsWith(target));
      if (!commit) throw new Error(`fatal: bad object ${target}`);
      addMany([
        `commit ${commit.fullSha}`,
        `Author: ${commit.author}`,
        `Date:   ${commit.timestamp}`,
        "",
        `    ${commit.message}`,
        "",
        `Parents: ${commit.parents.join(", ") || "Root"}`,
        `Files changed:`,
        ...(commit.filesChanged || []).map(
          (f) => `      ${f.additions} insertion(s), ${f.deletions} deletion(s) in ${f.name}`
        ),
      ]);
      return { state, logs, error: null };
    }

    // --- git tag ---
    if (sub === "tag") {
      const tagName = parts[2];
      const targetSha = parts[3] || activeCommitId;
      const commit = commits.find((c) => c.id === targetSha || c.fullSha.startsWith(targetSha));
      if (!commit) throw new Error(`fatal: bad revision ${targetSha}`);
      if (!tagName) {
        add([`${headBranch} -> ${activeCommitId}`]);
        return { state, logs, error: null };
      }
      add([`Tag '${tagName}' created at ${commit.id} (${commit.message})`]);
      return { state, logs, error: null };
    }

    // --- git branch (list) ---
    if (sub === "branch" && parts.length === 2) {
      const list = Object.entries(branches).map(
        ([b, sha]) => `${b === headBranch ? "*" : " "} ${b}  →  ${sha}`
      );
      addMany([`* ${headBranch}`, ...list]);
      return { state, logs, error: null };
    }

    // --- git branch <name> (create) ---
    if (sub === "branch" && parts.length > 2) {
      const newBranchName = parts[2];
      if (branches[newBranchName]) {
        throw new Error(`fatal: A branch named '${newBranchName}' already exists.`);
      }
      const newBranches = { ...branches, [newBranchName]: activeCommitId };
      add([`Created branch '${newBranchName}' at ${activeCommitId}`]);
      return {
        state: { ...state, branches: newBranches },
        logs,
        error: null,
      };
    }

    // --- git checkout / git switch ---
    if (sub === "checkout" || sub === "switch") {
      const isCreate = parts.includes("-b") || parts.includes("-c");
      const target = parts[parts.length - 1];

      if (isCreate) {
        const newBranches = { ...branches, [target]: activeCommitId };
        add([`Switched to a new branch '${target}'`]);
        return {
          state: {
            ...state,
            branches: newBranches,
            headBranch: target,
            selectedCommitId: activeCommitId,
          },
          logs,
          error: null,
        };
      }

      if (branches[target]) {
        add([`Switched to branch '${target}'`]);
        return {
          state: {
            ...state,
            headBranch: target,
            selectedCommitId: branches[target],
          },
          logs,
          error: null,
        };
      }

      // Detached HEAD at a commit SHA
      const commit = commits.find((c) => c.id === target || c.fullSha.startsWith(target));
      if (commit) {
        addMany([
          `Note: switching to '${target}'.`,
          `HEAD is now detached at ${commit.id}`,
        ]);
        return {
          state: { ...state, selectedCommitId: commit.id },
          logs,
          error: null,
        };
      }

      throw new Error(
        `error: pathspec '${target}' did not match any branch or commit known to git`
      );
    }

    // --- git commit ---
    if (sub === "commit") {
      const msg = parseCommitMessage(trimmed);
      const newSha = shortSha();
      const current =
        commits.find((c) => c.id === activeCommitId) || commits[commits.length - 1];
      if (!current) throw new Error("No current commit to parent from");

      const newStep = current.step + 1;
      const newCommit: CommitNode = {
        id: newSha,
        fullSha: fullSha(newSha),
        message: msg,
        author,
        timestamp: "just now",
        parents: [activeCommitId],
        lane: current.lane,
        step: newStep,
        filesChanged: [{ name: "src/changes.ts", additions: 14, deletions: 1 }],
      };

      const newCommits = [...commits, newCommit];
      const newBranches = { ...branches, [headBranch]: newSha };
      addMany([
        `[${headBranch} ${newSha}] ${msg}`,
        " 1 file changed, 14 insertions(+), 1 deletion(-)",
      ]);
      return {
        state: {
          ...state,
          commits: newCommits,
          branches: newBranches,
          selectedCommitId: newSha,
        },
        logs,
        error: null,
      };
    }

    // --- git merge ---
    if (sub === "merge") {
      const incoming = parts[2];
      const incomingSha = branches[incoming];
      if (!incomingSha) {
        throw new Error(`merge: ${incoming} - not something we can merge`);
      }
      if (incoming === headBranch) {
        throw new Error("Already up to date with self.");
      }

      const mergeSha = shortSha();
      const current =
        commits.find((c) => c.id === activeCommitId) || commits[commits.length - 1];
      const incomingCommit =
        commits.find((c) => c.id === incomingSha) || commits[commits.length - 1];
      const maxStep = Math.max(current.step, incomingCommit.step) + 1;

      const mergeCommit: CommitNode = {
        id: mergeSha,
        fullSha: fullSha(mergeSha),
        message: `Merge branch '${incoming}' into ${headBranch}`,
        author,
        timestamp: "just now",
        parents: [activeCommitId, incomingSha],
        lane: 0,
        step: maxStep,
        filesChanged: [{ name: "src/merged-feature.ts", additions: 68, deletions: 5 }],
      };

      const newCommits = [...commits, mergeCommit];
      const newBranches = { ...branches, [headBranch]: mergeSha };
      addMany([
        `Merge made by the 'ort' strategy.`,
        `Created 3-way merge commit ${mergeSha}`,
      ]);
      return {
        state: {
          ...state,
          commits: newCommits,
          branches: newBranches,
          selectedCommitId: mergeSha,
        },
        logs,
        error: null,
      };
    }

    // --- git reset ---
    if (sub === "reset") {
      const target = parts[parts.length - 1];

      // Detached HEAD: selectedCommitId differs from the branch head
      const currentHead =
        selectedCommitId !== branches[headBranch] ? selectedCommitId : activeCommitId;

      let targetSha: string;
      if (target === "HEAD~1") {
        const current = commits.find((c) => c.id === currentHead);
        if (!current || current.parents.length === 0) {
          throw new Error("Cannot reset root commit");
        }
        targetSha = current.parents[0];
      } else {
        const commit = commits.find((c) => c.id === target || c.fullSha.startsWith(target));
        if (!commit) throw new Error(`fatal: bad revision ${target}`);
        targetSha = commit.id;
      }

      // When detached, update selectedCommitId; otherwise move the branch head
      const isDetached = selectedCommitId !== branches[headBranch];
      const newBranches = isDetached
        ? branches
        : { ...branches, [headBranch]: targetSha };
      add([`HEAD is now at ${targetSha}`]);
      return {
        state: {
          ...state,
          branches: newBranches,
          selectedCommitId: targetSha,
        },
        logs,
        error: null,
      };
    }

    throw new Error(`git: '${sub}' is unrecognized. Type 'help' for available commands.`);
  } catch (err: unknown) {
    const error = err as Error;
    add(`ERR: ${error.message}`);
    return { state, logs, error: error.message };
  }
};

/** ------------------------------------------------------------------ */
/**  DAG verification (pure)                                           */
/** ------------------------------------------------------------------ */

export const verifyDag = (
  commits: CommitNode[],
  branches: Record<string, string>,
  headBranch: string,
  selectedCommitId: string
): DagVerification => {
  const byId = new Map(commits.map((c) => [c.id, c]));
  const checks: DagVerification["checks"] = [];

  // 1. All parents exist
  const missingParents: string[] = [];
  for (const c of commits) {
    for (const p of c.parents) {
      if (!byId.has(p)) missingParents.push(`${c.id} -> ${p}`);
    }
  }
  checks.push({
    name: "All parent commits exist",
    passed: missingParents.length === 0,
    detail: missingParents.length ? `Missing: ${missingParents.join(", ")}` : null,
  });

  // 2. No cycles (DFS 3-color)
  const WHITE = 0,
    GRAY = 1,
    BLACK = 2;
  const color = new Map<string, number>();
  commits.forEach((c) => color.set(c.id, WHITE));

  let hasCycle = false;
  const dfs = (sha: string) => {
    color.set(sha, GRAY);
    const commit = byId.get(sha);
    if (commit) {
      for (const p of commit.parents) {
        const cColor = color.get(p);
        if (cColor === GRAY) {
          hasCycle = true;
          return;
        }
        if (cColor === WHITE) {
          dfs(p);
          if (hasCycle) return;
        }
      }
    }
    color.set(sha, BLACK);
  };

  for (const c of commits) {
    if (color.get(c.id) === WHITE) {
      dfs(c.id);
      if (hasCycle) break;
    }
  }
  checks.push({
    name: "No cycles in commit graph",
    passed: !hasCycle,
    detail: hasCycle ? "Cycle detected in parent chain" : null,
  });

  // 3. All branch refs valid
  const invalidBranches: string[] = [];
  for (const [name, sha] of Object.entries(branches)) {
    if (!byId.has(sha)) invalidBranches.push(name);
  }
  checks.push({
    name: "All branch references valid",
    passed: invalidBranches.length === 0,
    detail: invalidBranches.length ? `Invalid: ${invalidBranches.join(", ")}` : null,
  });

  // 4. HEAD valid
  let headDetail: string | null = null;
  let headPassed = true;
  if (branches[headBranch]) {
    if (!byId.has(branches[headBranch])) {
      headPassed = false;
      headDetail = `HEAD branch '${headBranch}' points to missing commit`;
    }
  } else {
    headPassed = false;
    headDetail = `HEAD branch '${headBranch}' does not exist`;
  }
  checks.push({
    name: "HEAD reference valid",
    passed: headPassed,
    detail: headDetail,
  });

  const valid = checks.every((c) => c.passed);
  const failed = checks.find((c) => !c.passed);
  return {
    valid,
    message: valid
      ? "DAG is valid — all commits, branches and HEAD resolve correctly."
      : failed
      ? `DAG invalid: ${failed.detail}`
      : "DAG validation failed",
    checks,
  };
};

/** Aggregate DAG statistics. */
export const computeStats = (
  commits: CommitNode[],
  branches: Record<string, string>
): DagStats => {
  const mergeCount = commits.filter((c) => c.parents.length > 1).length;
  const rootCount = commits.filter((c) => c.parents.length === 0).length;
  return {
    commitCount: commits.length,
    branchCount: Object.keys(branches).length,
    mergeCount,
    rootCount,
  };
};

/** ------------------------------------------------------------------ */
/**  React hook (thin wrapper over pure logic)                         */
/** ------------------------------------------------------------------ */

interface UseGitEngineOptions {
  initialCommits?: CommitNode[];
  initialBranches?: Record<string, string>;
  initialHeadBranch?: string;
  /** Author applied to commits the learner creates in this session. */
  author?: string;
}

export function useGitEngine({
  initialCommits = INITIAL_COMMITS,
  initialBranches = INITIAL_BRANCHES,
  initialHeadBranch = INITIAL_HEAD_BRANCH,
  author = DEFAULT_GIT_AUTHOR,
}: UseGitEngineOptions = {}) {
  const [commits, setCommits] = React.useState<CommitNode[]>(initialCommits);
  const [branches, setBranches] = React.useState<Record<string, string>>(initialBranches);
  const [headBranch, setHeadBranch] = React.useState<string>(initialHeadBranch);
  const [selectedCommitId, setSelectedCommitId] = React.useState<string>(
    initialBranches[initialHeadBranch] ||
      initialCommits[initialCommits.length - 1]?.id ||
      ""
  );
  const [commandInput, setCommandInput] = React.useState<string>("");
  const [terminalLogs, setTerminalLogs] = React.useState<string[]>([
    "DevPulse Git DAG Engine v3.0 (Interactive Plumbing & Porcelain)",
    `HEAD pointing to branch '${initialHeadBranch}' (commit ${initialBranches[initialHeadBranch]})`,
    "Type 'help' or click presets to interact with the repository.",
  ]);
  const [commandHistory, setCommandHistory] = React.useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = React.useState<number>(-1);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [dagVerification, setDagVerification] = React.useState<DagVerification | null>(null);
  const [clipboard, setClipboard] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(false);

  const activeCommitId = branches[headBranch] || commits[commits.length - 1]?.id || "";
  const inspectedCommit =
    commits.find((c) => c.id === selectedCommitId) ||
    commits[commits.length - 1] ||
    commits[0] ||
    ({} as CommitNode);

  // Replace the neutral demo identity once the real session user is known.
  React.useEffect(() => {
    if (author === DEFAULT_GIT_AUTHOR) return;
    setCommits((prev) =>
      prev.map((commit) =>
        commit.author === DEFAULT_GIT_AUTHOR
          ? { ...commit, author }
          : commit
      )
    );
  }, [author]);

  React.useEffect(() => {
    setDagVerification(verifyDag(commits, branches, headBranch, selectedCommitId));
  }, [commits, branches, headBranch, selectedCommitId]);

  const stats = computeStats(commits, branches);

  const addTerminalLog = (lines: string | string[]) => {
    const arr = Array.isArray(lines) ? lines : [lines];
    setTerminalLogs((prev) => [...prev, ...arr]);
  };

  const pushHistory = (cmd: string) => {
    setCommandHistory((prev) => {
      const next = prev.filter((c) => c !== cmd);
      return [cmd, ...next].slice(0, 50);
    });
    setHistoryIndex(-1);
  };

  const executeCommand = (rawCmd: string) => {
    const trimmed = rawCmd.trim();
    if (!trimmed) return;

    setErrorMsg(null);
    setIsLoading(true);
    pushHistory(trimmed);

    const { state, logs, error } = executeGitCommand(
      { commits, branches, headBranch, selectedCommitId },
      trimmed,
      author
    );

    setCommits(state.commits);
    setBranches(state.branches);
    setHeadBranch(state.headBranch);
    setSelectedCommitId(state.selectedCommitId);
    addTerminalLog([`$ ${trimmed}`, ...logs]);

    if (error) {
      setErrorMsg(error);
      addTerminalLog([`ERR: ${error}`]);
    }

    setIsLoading(false);
    setCommandInput("");
  };

  const resetSession = () => {
    setCommits(initialCommits);
    setBranches(initialBranches);
    setHeadBranch(initialHeadBranch);
    setSelectedCommitId(
      initialBranches[initialHeadBranch] ||
        initialCommits[initialCommits.length - 1]?.id ||
        ""
    );
    setErrorMsg(null);
    setDagVerification(null);
    setTerminalLogs(["Session reset to default repository state."]);
    setCommandHistory([]);
    setHistoryIndex(-1);
    setClipboard(null);
  };

  const clearTerminal = () => {
    setTerminalLogs([
      "DevPulse Git DAG Engine v3.0 (Interactive Plumbing & Porcelain)",
      `HEAD pointing to branch '${headBranch}' (commit ${activeCommitId})`,
      "Terminal cleared. Type 'help' for commands.",
    ]);
    setErrorMsg(null);
  };

  const verifyDagAction = () => {
    const result = verifyDag(commits, branches, headBranch, selectedCommitId);
    setDagVerification(result);
    addTerminalLog([
      result.valid ? "✓ DAG verification passed" : "✗ DAG verification failed",
      result.message || "",
    ].filter(Boolean));
  };

  const copySha = (sha: string) => {
    setClipboard(sha);
    setTimeout(() => setClipboard(null), 1500);
    addTerminalLog(`Copied ${sha} to clipboard`);
  };

  const handleHistoryNavigate = (direction: "up" | "down") => {
    if (commandHistory.length === 0) return;
    if (direction === "up") {
      setHistoryIndex((prev) => Math.min(prev + 1, commandHistory.length - 1));
    } else {
      setHistoryIndex((prev) => Math.max(prev - 1, -1));
    }
    const idx = historyIndex;
    if (idx >= 0 && idx < commandHistory.length) {
      setCommandInput(commandHistory[idx]);
    } else if (idx === -1) {
      setCommandInput("");
    }
  };

  return {
    commits,
    branches,
    headBranch,
    selectedCommitId,
    terminalLogs,
    commandHistory,
    commandInput,
    errorMsg,
    isLoading,
    dagVerification,
    clipboard,
    stats,
    activeCommitId,
    inspectedCommit,
    setCommandInput,
    executeCommand,
    resetSession,
    clearTerminal,
    verifyDag: verifyDagAction,
    copySha,
    handleHistoryNavigate,
  };
}

export { initialState };
