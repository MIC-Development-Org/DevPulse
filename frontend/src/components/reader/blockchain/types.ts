import type * as React from "react";

/** The three lesson sections the reader renders per module. */
export type LessonPart = "concept" | "example" | "mistakes";

export type LessonParts = Record<LessonPart, React.ComponentType>;
