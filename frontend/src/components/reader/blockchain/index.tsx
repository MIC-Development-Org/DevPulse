import * as React from "react";
import type { LessonPart, LessonParts, PracticeData } from "./types";
import { fundamentals } from "./module-1-fundamentals";

/* Registry of authored Track 2 lessons, keyed by module slug.
   Add each new lesson here as it is written; modules not listed fall back to
   the reader's default content. */
const LESSONS: Record<string, LessonParts> = {
  "blockchain-fundamentals": fundamentals,
};

export function hasBlockchainLesson(trackSlug: string, moduleSlug: string): boolean {
  return trackSlug === "blockchain" && moduleSlug in LESSONS;
}

export function BlockchainLesson({ slug, part }: { slug: string; part: LessonPart }) {
  const lesson = LESSONS[slug];
  if (!lesson) return null;
  const Part = lesson[part];
  return <Part />;
}

export function getBlockchainPractice(trackSlug: string, moduleSlug: string): PracticeData | null {
  return hasBlockchainLesson(trackSlug, moduleSlug) ? LESSONS[moduleSlug].practice : null;
}