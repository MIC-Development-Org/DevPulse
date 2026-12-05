"use client";

import * as React from "react";
import {
  GitBranch,
  GitCommit,
  GitMerge,
  RotateCcw,
  Play,
  CheckCircle2,
  AlertTriangle,
  Terminal,
  HelpCircle,
  Eye,
  FileCode,
  ArrowRight,
  Sparkles,
  Info,
  Copy,
  Check,
  X,
  Zap,
  Bug,
  LayoutGrid,
  Maximize,
  History,
  Clock,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { cn } from "@/lib/utils";
import { recordLearningAction } from "@/lib/gamification/activity";
import {
  DEFAULT_GIT_AUTHOR,
  useGitEngine,
  type CommitNode,
  type DagVerification,
} from "./useGitEngine";

export function GitVisualizer({ className }: { className?: string }) {
  const { data: session } = useSession();
  // Commits the learner creates carry their real signed-in identity; guests
  // get a neutral generated identity instead of a hardcoded demo name.
  const gitAuthor = session?.user?.name
    ? `${session.user.name} <${session.user.email ?? "learner@devpulse.dev"}>`
    : DEFAULT_GIT_AUTHOR;
  const {
    commits,
    branches,
    headBranch,
    selectedCommitId,
    terminalLogs,
    commandHistory,
    commandInput,
    errorMsg,
    dagVerification,
    clipboard,
    stats,
    activeCommitId,
    inspectedCommit,
    setCommandInput,
    executeCommand,
    resetSession,
    clearTerminal,
    verifyDag,
    copySha,
    handleHistoryNavigate,
  } = useGitEngine({ author: gitAuthor });

  const canvasRef = React.useRef<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  // Focus the terminal without scrolling the page. Plain focus() scrolled the
  // homepage down to this embedded tool whenever the logo/navigation landed
  // on "/" — the real cause of the "logo jumps to the bottom" bug.
  React.useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  // Opening the Git visualiser is a real learning action (daily missions).
  React.useEffect(() => {
    if (session?.user?.id) {
      recordLearningAction(session.user.id, "git");
    }
  }, [session?.user?.id]);

  // Auto-scroll canvas to rightmost commit when commits change
  React.useEffect(() => {
    if (canvasRef.current) {
      canvasRef.current.scrollTo({
        left: canvasRef.current.scrollWidth,
        behavior: "smooth",
      });
    }
  }, [commits]);

  // Keyboard shortcuts: Ctrl+Enter run, Up/Down history, Escape clear, Ctrl+L clear terminal
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!inputRef.current) return;

      // Only handle shortcuts when focus is inside the visualizer
      const target = e.target as HTMLElement;
      const insideVisualizer = target.closest("[data-git-visualizer]");
      if (!insideVisualizer) return;

      // Ctrl/Cmd + Enter: run command
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        if (commandInput.trim()) {
          executeCommand(commandInput);
        }
        return;
      }

      // Escape: clear input + error
      if (e.key === "Escape" && document.activeElement === inputRef.current) {
        e.preventDefault();
        setCommandInput("");
        return;
      }

      // Up/Down: command history (only when input focused)
      if (document.activeElement === inputRef.current) {
        if (e.key === "ArrowUp") {
          e.preventDefault();
          handleHistoryNavigate("up");
          return;
        }
        if (e.key === "ArrowDown") {
          e.preventDefault();
          handleHistoryNavigate("down");
          return;
        }
      }

      // Ctrl/Cmd + L: clear terminal (when input focused)
      if ((e.ctrlKey || e.metaKey) && e.key === "l" && document.activeElement === inputRef.current) {
        e.preventDefault();
        clearTerminal();
        return;
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [commandInput, executeCommand, clearTerminal, handleHistoryNavigate, setCommandInput]);

  // Node coordinate calculations
  const maxStep = Math.max(...commits.map((c) => c.step), 4);
  const svgWidth = Math.max(820, (maxStep + 2) * 140);
  const svgHeight = 300;

  const getCoordinates = (step: number, lane: number) => {
    const x = 90 + step * 140;
    const y = 150 + lane * 70;
    return { x, y };
  };

  const isDagValid = dagVerification?.valid ?? true;

  const branchRefsForCommit = (commit: CommitNode) =>
    Object.entries(branches).filter(([_, sha]) => sha === commit.id);

  const handleCopySha = (sha: string) => {
    copySha(sha);
  };

  return (
    <div
      data-git-visualizer
      className={cn(
        "rounded-2xl border border-border bg-card overflow-hidden shadow-xl flex flex-col",
        className
      )}
    >
      {/* HEALTH BANNER */}
      <div
        className={cn(
          "flex items-center justify-between px-5 py-2.5 border-b border-border bg-muted text-xs font-mono",
          isDagValid
            ? "bg-mint/10 text-emerald-800 border-mint/30"
            : "bg-rose-50/10 text-rose-800 border-rose-50/30"
        )}
      >
        <div className="flex items-center gap-2">
          {isDagValid ? (
            <CheckCircle2 className="w-3.5 h-3.5 fill-emerald-600" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 fill-rose-600" />
          )}
          <span className="font-semibold">
            {isDagValid ? "DAG healthy" : "DAG issues detected"}
          </span>
          <span className="text-foreground/50">|</span>
          <span>
            {stats.commitCount} commits • {stats.branchCount} branches • {stats.mergeCount} merges
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={verifyDag}
            disabled={!isDagValid && dagVerification === null}
            className="text-[10px] h-6 px-2"
          >
            <Bug className="w-3 h-3 mr-1" /> Verify DAG
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={resetSession}
            title="Reset session"
            className="h-6 w-6 p-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* 1. TOP TOOLBAR & PRESETS */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-border bg-card-subtle">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-mint/15 text-mint border border-mint/30">
            <GitBranch className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-foreground flex items-center gap-2">
              Interactive Git Visualiser
              <Badge variant="mint" className="text-[10px] py-0 px-1.5 font-mono">
                LIVE DAG
              </Badge>
            </h3>
            <p className="text-xs text-foreground/70 font-mono">
              Branch:{" "}
              <span className="font-bold text-mint">{headBranch}</span>{" "}
              | HEAD: <span className="text-foreground">{activeCommitId}</span>
            </p>
          </div>
        </div>

        {/* Quick Simulator Preset Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            onClick={() => executeCommand('git commit -m "Refactor state selector hooks"')}
            className="text-xs h-8 px-2.5"
          >
            <GitCommit className="w-3.5 h-3.5 text-mint mr-1" /> Commit
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              headBranch === "main"
                ? executeCommand("git checkout feature/auth")
                : executeCommand("git checkout main")
            }
            className="text-xs h-8 px-2.5"
          >
            <GitBranch className="w-3.5 h-3.5 text-track-1 mr-1" />
            {headBranch === "main" ? "Switch Auth" : "Switch Main"}
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              headBranch === "main"
                ? executeCommand("git merge feature/auth")
                : executeCommand("git merge main")
            }
            className="text-xs h-8 px-2.5"
          >
            <GitMerge className="w-3.5 h-3.5 text-track-2 mr-1" /> Merge
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => executeCommand("git reset --soft HEAD~1")}
            className="text-xs h-8 px-2.5"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-500 mr-1" /> Soft Reset
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => executeCommand("git branch feature/api")}
            className="text-xs h-8 px-2.5"
          >
            <Zap className="w-3.5 h-3.5 text-track-1 mr-1" /> New Branch
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={clearTerminal}
            title="Clear terminal"
            className="text-xs h-8 px-2"
          >
            <Clock className="w-3.5 h-3.5 text-foreground/60" />
          </Button>
        </div>
      </div>

      {/* 2. DYNAMIC HORIZONTAL SCROLLABLE DAG CANVAS */}
      <div
        ref={canvasRef}
        className="relative w-full h-72 sm:h-80 overflow-x-auto bg-slate-50 dark:bg-ink-950/70 border-b border-border hex-grid-pattern transition-colors"
      >
        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-full min-w-full"
        >
          <defs>
            <linearGradient id="gitEdgeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0D9488" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#6366F1" stopOpacity="0.6" />
            </linearGradient>
            <filter id="gitGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#5EEAD4" floodOpacity="0.7" />
            </filter>
          </defs>

          {/* Lane Guide Lines */}
          <line x1="0" y1="80" x2={svgWidth} y2="80" stroke="currentColor" strokeOpacity="0.04" strokeDasharray="4 4" />
          <line x1="0" y1="150" x2={svgWidth} y2="150" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="2 2" />
          <line x1="0" y1="220" x2={svgWidth} y2="220" stroke="currentColor" strokeOpacity="0.04" strokeDasharray="4 4" />

          {/* Lane Labels */}
          <text x="15" y="84" className="font-mono text-[10px] fill-foreground/40 font-semibold select-none">
            feature/ui
          </text>
          <text x="15" y="154" className="font-mono text-[10px] fill-teal-700 dark:fill-mint font-bold select-none">
            main
          </text>
          <text x="15" y="224" className="font-mono text-[10px] fill-foreground/40 font-semibold select-none">
            feature/auth
          </text>

          {/* Render Parent-Child Bezier Edges */}
          {commits.map((commit) => {
            const { x: childX, y: childY } = getCoordinates(commit.step, commit.lane);

            return commit.parents.map((pSha) => {
              const parent = commits.find((c) => c.id === pSha);
              if (!parent) return null;
              const { x: parentX, y: parentY } = getCoordinates(parent.step, parent.lane);

              const cX1 = parentX + (childX - parentX) * 0.5;
              const cY1 = parentY;
              const cX2 = parentX + (childX - parentX) * 0.5;
              const cY2 = childY;

              return (
                <path
                  key={`${pSha}->${commit.id}`}
                  d={`M ${parentX} ${parentY} C ${cX1} ${cY1}, ${cX2} ${cY2}, ${childX} ${childY}`}
                  fill="none"
                  stroke="url(#gitEdgeGradient)"
                  strokeWidth="2.5"
                  strokeDasharray={commit.parents.length > 1 ? "6 4" : "none"}
                  strokeLinecap="round"
                />
              );
            });
          })}

          {/* Render Commit Nodes */}
          {commits.map((commit) => {
            const { x, y } = getCoordinates(commit.step, commit.lane);
            const isHead = commit.id === activeCommitId;
            const isSelected = commit.id === selectedCommitId;
            const refs = branchRefsForCommit(commit);

            return (
              <g
                key={commit.id}
                onClick={() => {
                  setCommandInput("");
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  (window as any).requestAnimationFrame?.(() => {});
                }}
                onDoubleClick={() => copySha(commit.id)}
                className="cursor-pointer group"
              >
                {/* Node Body */}
                <circle
                  cx={x}
                  cy={y}
                  r={isHead ? "19" : isSelected ? "17" : "15"}
                  className={cn(
                    "transition-all duration-200",
                    isHead
                      ? "fill-card stroke-mint stroke-[3px]"
                      : isSelected
                      ? "fill-card stroke-track-1 stroke-[2.5px]"
                      : "fill-card stroke-slate-300 dark:stroke-slate-700 stroke-2 group-hover:stroke-mint"
                  )}
                  filter={isHead ? "url(#gitGlow)" : undefined}
                  onClick={(e) => {
                    e.stopPropagation();
                    copySha(commit.id);
                  }}
                />

                {/* Center Core Pip */}
                <circle
                  cx={x}
                  cy={y}
                  r="5"
                  className={cn(
                    isHead ? "fill-mint" : isSelected ? "fill-track-1" : "fill-slate-500 dark:fill-slate-400"
                  )}
                />

                {/* Short SHA Label */}
                <text
                  x={x}
                  y={y + 32}
                  textAnchor="middle"
                  className={cn(
                    "font-mono text-[11px] font-bold select-none",
                    isSelected ? "fill-mint font-extrabold" : "fill-foreground"
                  )}
                >
                  {commit.id}
                </text>

                {/* Branch Reference Badges */}
                {refs.map(([bName], idx) => {
                  const isCurrentHead = bName === headBranch;
                  const badgeY = y - 40 - idx * 24;

                  return (
                    <g key={bName} transform={`translate(${x - 45}, ${badgeY})`}>
                      <rect
                        width="90"
                        height="22"
                        rx="6"
                        className={cn(
                          isCurrentHead
                            ? "fill-mint text-ink-950 shadow-md"
                            : "fill-white dark:fill-ink-900 stroke-slate-300 dark:stroke-slate-700 stroke-1"
                        )}
                      />
                      <text
                        x="45"
                        y="15"
                        textAnchor="middle"
                        className={cn(
                          "font-mono text-[10px] font-bold select-none",
                          isCurrentHead ? "fill-ink-950 font-extrabold" : "fill-foreground"
                        )}
                      >
                        {isCurrentHead ? `HEAD → ${bName}` : bName}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      {/* 3. COMMIT INSPECTOR & TERMINAL (2-Column Grid) */}
      <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-border bg-card">
        {/* Left Column: Interactive Commit Inspector */}
        <div className="md:col-span-5 p-4 space-y-3 bg-card-subtle/50">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <div className="flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-mint" />
              <span className="text-xs font-semibold uppercase font-mono tracking-wider text-foreground/70">
                Commit Inspector
              </span>
            </div>
            <Badge
              variant={isDagValid ? "mint" : "secondary"}
              className="text-[10px] font-mono"
            >
              {inspectedCommit.id}
            </Badge>
          </div>

          <div className="space-y-1.5 text-xs">
            <p className="font-semibold text-foreground text-sm leading-snug">
              {inspectedCommit.message}
            </p>
            <div className="font-mono text-[11px] text-foreground/70 space-y-0.5">
              <p>Author: <span className="text-foreground">{inspectedCommit.author}</span></p>
              <p>
                SHA:{ " "}
                <span
                  className="text-teal-700 dark:text-mint font-semibold cursor-pointer select-text"
                  title="Double-click node or click to copy"
                  onClick={() => copySha(inspectedCommit.fullSha)}
                >
                  {inspectedCommit.fullSha.substring(0, 18)}…
                </span>
              </p>
              <p>Parents: <span className="text-foreground">{inspectedCommit.parents.join(", ") || "Root"}</span></p>
            </div>
          </div>

          {/* Files Changed */}
          {inspectedCommit.filesChanged && inspectedCommit.filesChanged.length > 0 && (
            <div className="pt-2 border-t border-border/60">
              <span className="text-[11px] font-semibold text-foreground/60 uppercase tracking-wider block mb-1">
                Modified Files
              </span>
              <div className="space-y-1">
                {inspectedCommit.filesChanged.map((f, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between font-mono text-[11px] p-1.5 rounded bg-card border border-border"
                  >
                    <span className="text-foreground flex items-center gap-1">
                      <FileCode className="w-3 h-3 text-mint" /> {f.name}
                    </span>
                    <span className="text-emerald-500 font-bold">+{f.additions}</span>{" "}
                    <span className="text-rose-500 font-bold">-{f.deletions}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Context Actions */}
          <div className="pt-2 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => executeCommand(`git checkout ${inspectedCommit.id}`)}
              className="text-xs h-7 flex-1 md:flex-auto"
            >
              Checkout Commit SHA
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => copySha(inspectedCommit.fullSha)}
              className="text-xs h-7 flex-1 md:flex-auto"
            >
              <Copy className="w-3.5 h-3.5 mr-1.5" /> Copy SHA
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => executeCommand(`git show ${inspectedCommit.id}`)}
              className="text-xs h-7 flex-1 md:flex-auto"
            >
              <Info className="w-3.5 h-3.5 mr-1.5" /> Show Details
            </Button>
          </div>
        </div>

        {/* Right Column: Terminal Console */}
        <div className="md:col-span-7 p-4 bg-slate-900 dark:bg-black font-mono text-xs flex flex-col min-h-[320px]">
          <div className="flex items-center justify-between text-slate-400 text-[11px] border-b border-slate-800 pb-2 mb-2">
            <div className="flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-mint" />
              <span>bash — git terminal session</span>
            </div>
            <span className="text-foreground/50">Ctrl+Enter to run • ↑↓ history • Esc to clear</span>
          </div>

          {/* DAG verification result banner (within terminal area) */}
          {dagVerification && !dagVerification.valid && (
            <div className="mb-2 p-2 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] leading-tight">
              <AlertTriangle className="w-3 h-3 mr-1 shrink-0" />
              <span>{dagVerification.message}</span>
            </div>
          )}
          {dagVerification && dagVerification.valid && dagVerification.checks.length > 0 && (
            <div className="mb-2 p-2 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] leading-tight">
              <Check className="w-3 h-3 mr-1 shrink-0" />
              <span>{dagVerification.message}</span>
            </div>
          )}

          <div className="flex-1 overflow-y-auto pr-2 space-y-1 text-[11px]">
            {terminalLogs.map((log, i) => (
              <div
                key={i}
                className={cn(
                  log.startsWith("$")
                    ? "text-mint font-bold"
                    : log.startsWith("✓")
                    ? "text-emerald-400 font-semibold"
                    : log.startsWith("✗")
                    ? "text-rose-400 font-semibold"
                    : log.startsWith("ERR:")
                    ? "text-rose-400 font-semibold"
                    : "text-slate-300"
                )}
              >
                {log}
              </div>
            ))}
          </div>

          {errorMsg && (
            <div className="flex items-center gap-2 p-2 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[11px]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {clipboard && (
            <div className="flex items-center gap-2 p-2 rounded bg-mint/10 border border-mint/30 text-mint text-[11px]">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>Copied {clipboard} to clipboard</span>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeCommand(commandInput);
            }}
            className="flex items-center gap-2 pt-2 border-t border-slate-800"
          >
            <span className="text-mint font-bold">$</span>
            <input
              ref={inputRef}
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  executeCommand(commandInput);
                }
              }}
              placeholder="e.g. git commit -m 'Update schema', git branch, git status, help"
              className="flex-1 bg-transparent text-white placeholder:text-slate-500 text-xs focus:outline-none"
            />
            <Button
              size="sm"
              type="submit"
              disabled={!commandInput.trim()}
              className="h-7 text-xs px-3"
            >
              <Play className="w-3 h-3 mr-1" /> Run
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
