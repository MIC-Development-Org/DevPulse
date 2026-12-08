import * as React from "react";
import type { LessonPart, LessonParts, PracticeData } from "./types";
import { fundamentals } from "./module-1-fundamentals";
import { bitcoin } from "./module-2-bitcoin";
import { ethHyperledger } from "./module-3-ethereum-hyperledger";
import { security } from "./module-4-security";
import { storage } from "./module-5-storage";
import { capstone } from "./module-6-capstone";

/* Registry of authored Track 2 lessons, keyed by module slug.
   Add each new lesson here as it is written; modules not listed fall back to
   the reader's default content. */
const LESSONS: Record<string, LessonParts> = {
  "blockchain-fundamentals": fundamentals,
  "bitcoin-network-and-transactions": bitcoin,
  "ethereum-and-hyperledger": ethHyperledger,
  "security-and-privacy": security,
  "storage-models-and-use-cases": storage,
  "blockchain-capstone": capstone,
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