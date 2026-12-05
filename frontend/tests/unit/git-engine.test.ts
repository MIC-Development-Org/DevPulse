import { describe, it, expect } from "vitest";
import {
  executeGitCommand,
  verifyDag,
  computeStats,
  initialState,
  type CommitNode,
} from "@/components/interactive/useGitEngine";

/**
 * Unit tests for the DevPulse Git DAG engine.
 *
 * All git plumbing logic is extracted into pure functions
 * (`executeGitCommand`, `verifyDag`, `computeStats`) with no React dependency,
 * so they can be verified deterministically in a Node environment.
 */

describe("Git DAG Engine — initial state", () => {
  it("starts with default commits and branches", () => {
    expect(initialState.commits.length).toBeGreaterThan(0);
    expect(initialState.branches.main).toBeDefined();
    expect(initialState.headBranch).toBe("main");
    expect(initialState.selectedCommitId).toBe(initialState.branches.main);
  });

  it("exposes aggregate stats", () => {
    const stats = computeStats(initialState.commits, initialState.branches);
    expect(stats.commitCount).toBe(5);
    expect(stats.branchCount).toBe(3);
    expect(stats.rootCount).toBe(1);
  });
});

describe("Git DAG Engine — commit", () => {
  it("creates a commit on the active branch and advances HEAD", () => {
    let result = executeGitCommand(initialState, 'git commit -m "Add new feature"');
    expect(result.error).toBeNull();

    result = executeGitCommand(result.state, 'git commit -m "Second commit"');
    expect(result.error).toBeNull();

    const head = result.state.branches.main;
    expect(head).not.toBe(initialState.branches.main);
    expect(result.state.selectedCommitId).toBe(head);
    expect(
      result.state.commits.some((c) => c.message === "Second commit")
    ).toBe(true);
    expect(result.logs.some((l) => l.includes("[main"))).toBe(true);
  });

  it("uses a default message when -m is omitted", () => {
    const result = executeGitCommand(initialState, "git commit");
    expect(result.error).toBeNull();
    expect(
      result.state.commits.some((c) => c.message === "Update module implementation")
    ).toBe(true);
  });
});

describe("Git DAG Engine — branch", () => {
  it("lists existing branches", () => {
    const result = executeGitCommand(initialState, "git branch");
    expect(result.error).toBeNull();
    const logs = result.logs.join("\n");
    expect(logs).toContain("main");
    expect(logs).toContain("feature/ui");
    expect(logs).toContain("feature/auth");
  });

  it("creates a new branch at the current HEAD", () => {
    const head = initialState.branches.main;
    const result = executeGitCommand(initialState, "git branch feature/api");
    expect(result.error).toBeNull();
    expect(result.state.branches["feature/api"]).toBe(head);
    expect(result.logs.join("\n")).toContain("Created branch 'feature/api'");
  });

  it("refuses to create a branch that already exists", () => {
    const result = executeGitCommand(initialState, "git branch main");
    expect(result.error).toContain("already exists");
    // state unchanged
    expect(result.state.branches).toEqual(initialState.branches);
  });
});

describe("Git DAG Engine — checkout / switch", () => {
  it("switches to an existing branch", () => {
    const result = executeGitCommand(initialState, "git checkout feature/auth");
    expect(result.error).toBeNull();
    expect(result.state.headBranch).toBe("feature/auth");
    expect(result.state.selectedCommitId).toBe(result.state.branches["feature/auth"]);
  });

  it("creates and switches to a new branch with -b", () => {
    const result = executeGitCommand(initialState, "git checkout -b feature/experiment");
    expect(result.error).toBeNull();
    expect(result.state.headBranch).toBe("feature/experiment");
    expect(result.state.branches["feature/experiment"]).toBe(result.state.selectedCommitId);
  });

  it("detaches HEAD when checking out a commit SHA", () => {
    const root = initialState.commits[0].id;
    const result = executeGitCommand(initialState, `git checkout ${root}`);
    expect(result.error).toBeNull();
    expect(result.state.selectedCommitId).toBe(root);
    expect(result.logs.join("\n")).toContain("detached");
  });

  it("errors on unknown checkout target", () => {
    const result = executeGitCommand(initialState, "git checkout nope");
    expect(result.error).toContain("did not match");
  });
});

describe("Git DAG Engine — merge", () => {
  it("creates a 3-way merge commit with two parents", () => {
    let result = executeGitCommand(initialState, "git checkout main");
    result = executeGitCommand(result.state, "git merge feature/auth");

    expect(result.error).toBeNull();
    const mergeCommit = result.state.commits.find((c) => c.parents.length === 2);
    expect(mergeCommit).toBeDefined();
    expect(result.state.branches.main).toBe(mergeCommit?.id);
  });

  it("refuses to merge a branch into itself", () => {
    const result = executeGitCommand(initialState, "git merge main");
    expect(result.error).toContain("Already up to date with self");
  });

  it("errors when merging an unknown branch", () => {
    const result = executeGitCommand(initialState, "git merge nonexistent");
    expect(result.error).toContain("not something we can merge");
  });
});

describe("Git DAG Engine — reset", () => {
  it("moves branch head back to the parent commit", () => {
    const current = initialState.commits.find((c) => c.id === initialState.branches.main)!;
    const parent = current.parents[0];
    const result = executeGitCommand(initialState, "git reset --soft HEAD~1");
    expect(result.error).toBeNull();
    expect(result.state.branches.main).toBe(parent);
    expect(result.state.selectedCommitId).toBe(parent);
  });

  it("errors when resetting the root commit", () => {
    const root = initialState.commits[0].id;
    let result = executeGitCommand(initialState, `git checkout ${root}`);
    result = executeGitCommand(result.state, "git reset --soft HEAD~1");
    expect(result.error).toContain("root commit");
  });
});

describe("Git DAG Engine — status / log / show", () => {
  it("status reports clean working tree", () => {
    const result = executeGitCommand(initialState, "git status");
    expect(result.error).toBeNull();
    expect(result.logs.join("\n")).toContain("nothing to commit, working tree clean");
  });

  it("log lists recent commits", () => {
    const result = executeGitCommand(initialState, "git log");
    expect(result.error).toBeNull();
    const logs = result.logs.join("\n");
    expect(logs).toContain("commit history");
    expect(logs).toContain("Initial repository commit");
  });

  it("show displays commit details", () => {
    const sha = initialState.commits[0].id;
    const result = executeGitCommand(initialState, `git show ${sha}`);
    expect(result.error).toBeNull();
    const logs = result.logs.join("\n");
    expect(logs).toContain("commit");
    expect(logs).toContain("Author:");
    expect(logs).toContain("Initial repository commit");
  });
});

describe("Git DAG Engine — DAG verification", () => {
  it("reports a valid DAG for the initial state", () => {
    const vr = verifyDag(
      initialState.commits,
      initialState.branches,
      initialState.headBranch,
      initialState.selectedCommitId
    );
    expect(vr.valid).toBe(true);
    expect(vr.checks.every((c) => c.passed)).toBe(true);
  });

  it("detects missing parent commits", () => {
    const badCommits: CommitNode[] = [
      {
        id: "x1",
        fullSha: "x1full",
        message: "orphan",
        author: "A <a@b.c>",
        timestamp: "now",
        parents: ["nonexistent"],
        lane: 0,
        step: 1,
      },
    ];
    const vr = verifyDag(badCommits, { main: "x1" }, "main", "x1");
    expect(vr.valid).toBe(false);
    expect(vr.checks.find((c) => c.name === "All parent commits exist")?.passed).toBe(false);
  });

  it("detects cycles in the commit graph", () => {
    const cyclic: CommitNode[] = [
      {
        id: "a",
        fullSha: "afull",
        message: "a",
        author: "A <a@b.c>",
        timestamp: "now",
        parents: ["b"],
        lane: 0,
        step: 0,
      },
      {
        id: "b",
        fullSha: "bfull",
        message: "b",
        author: "A <a@b.c>",
        timestamp: "now",
        parents: ["a"],
        lane: 0,
        step: 1,
      },
    ];
    const vr = verifyDag(cyclic, { main: "b" }, "main", "b");
    expect(vr.valid).toBe(false);
    expect(vr.checks.find((c) => c.name === "No cycles in commit graph")?.passed).toBe(false);
  });

  it("detects invalid branch references", () => {
    const commits: CommitNode[] = [
      {
        id: "c1",
        fullSha: "c1full",
        message: "root",
        author: "A <a@b.c>",
        timestamp: "now",
        parents: [],
        lane: 0,
        step: 0,
      },
    ];
    const vr = verifyDag(commits, { main: "missing" }, "main", "c1");
    expect(vr.valid).toBe(false);
    expect(vr.checks.find((c) => c.name === "All branch references valid")?.passed).toBe(false);
  });

  it("detects invalid HEAD reference", () => {
    const commits: CommitNode[] = [
      {
        id: "c1",
        fullSha: "c1full",
        message: "root",
        author: "A <a@b.c>",
        timestamp: "now",
        parents: [],
        lane: 0,
        step: 0,
      },
    ];
    const vr = verifyDag(commits, { main: "c1" }, "nonexistent", "c1");
    expect(vr.valid).toBe(false);
    expect(vr.checks.find((c) => c.name === "HEAD reference valid")?.passed).toBe(false);
  });
});

describe("Git DAG Engine — computeStats", () => {
  it("counts merges correctly", () => {
    const commits: CommitNode[] = [
      {
        id: "c1",
        fullSha: "c1",
        message: "root",
        author: "A <a@b.c>",
        timestamp: "now",
        parents: [],
        lane: 0,
        step: 0,
      },
      {
        id: "c2",
        fullSha: "c2",
        message: "merge",
        author: "A <a@b.c>",
        timestamp: "now",
        parents: ["c1", "c1"],
        lane: 0,
        step: 1,
      },
    ];
    const stats = computeStats(commits, { main: "c2" });
    expect(stats.commitCount).toBe(2);
    expect(stats.mergeCount).toBe(1);
    expect(stats.rootCount).toBe(1);
  });
});
