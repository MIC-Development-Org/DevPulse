import type * as React from "react";

/** The three lesson sections the reader renders per module. */
export type LessonPart = "concept" | "example" | "mistakes";

/** Hands-on task shown in the reader's "Hands-on Practice Task" card. */
export interface PracticeData {
  task: string;
  /** Collapsible solution block under the task. */
  filename: string;
  language: string;
  code: string;
}

export interface LessonParts extends Record<LessonPart, React.ComponentType> {
  practice: PracticeData;
}
