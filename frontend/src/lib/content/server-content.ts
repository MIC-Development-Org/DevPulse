import "server-only";

import { notFound } from "next/navigation";
import {
  ModuleDetailSchema,
  PublicQuizQuestionListSchema,
  TrackDetailSchema,
} from "@devpulse/contracts";
import { QUIZ_BANKS, TRACKS } from "@devpulse/curriculum";
import type {
  ModuleDetail,
  PublicQuizQuestion,
  Track,
} from "@/lib/contracts";
import { backendFetchJson, withNotFound } from "@/lib/bff";
import { computeMockSelection } from "@/lib/api/selection";

/**
 * Mode-aware content loader for React Server Components.
 *
 * README contract: with `NEXT_PUBLIC_API_MOCK=true` the application runs from
 * the seeded curriculum shipped in `@devpulse/curriculum` — no Express
 * backend, database, or BFF hop is required to render a track, module reader
 * or quiz. With the flag set to `"false"` the exact same pages stream the real
 * DB-backed content from Express, validated against the shared contracts.
 *
 * Never used by browser code: quiz answer keys are stripped here, on the
 * server, before the questions cross the client boundary.
 */
const MOCK_CONTENT_ACTIVE = computeMockSelection().active;

function findModule(trackSlug: string, moduleSlug: string) {
  const track = TRACKS.find((candidate) => candidate.slug === trackSlug);
  const moduleMeta = track?.modules.find(
    (candidate) => candidate.slug === moduleSlug
  );
  return { track, moduleMeta };
}

export async function getTrack(trackSlug: string): Promise<Track> {
  if (MOCK_CONTENT_ACTIVE) {
    const track = TRACKS.find((candidate) => candidate.slug === trackSlug);
    if (!track) notFound();
    return track;
  }

  return withNotFound(
    backendFetchJson(
      `/tracks/${encodeURIComponent(trackSlug)}`,
      TrackDetailSchema
    )
  );
}

export async function getModule(
  trackSlug: string,
  moduleSlug: string
): Promise<ModuleDetail> {
  if (MOCK_CONTENT_ACTIVE) {
    const { moduleMeta } = findModule(trackSlug, moduleSlug);
    if (!moduleMeta) notFound();
    // Phase 4 parity: readers carry the authored question count so the UI can
    // show an honest "quiz coming soon" state.
    return {
      ...moduleMeta,
      quizQuestionCount: QUIZ_BANKS[moduleMeta.id]?.length ?? 0,
    };
  }

  return withNotFound(
    backendFetchJson(
      `/tracks/${encodeURIComponent(trackSlug)}/modules/${encodeURIComponent(moduleSlug)}`,
      ModuleDetailSchema
    )
  );
}

export async function getPublicQuizQuestions(
  trackSlug: string,
  moduleSlug: string
): Promise<PublicQuizQuestion[]> {
  if (MOCK_CONTENT_ACTIVE) {
    const { moduleMeta } = findModule(trackSlug, moduleSlug);
    if (!moduleMeta) notFound();
    const bank = QUIZ_BANKS[moduleMeta.id] ?? [];
    // Contract: the browser receives exactly PublicQuizQuestion — answer keys
    // and explanations never cross the server/client boundary.
    return bank.map(
      ({ correctOptionIndex: _correct, explanation: _explanation, ...safe }) =>
        safe
    );
  }

  return withNotFound(
    backendFetchJson(
      `/tracks/${encodeURIComponent(trackSlug)}/modules/${encodeURIComponent(moduleSlug)}/quiz`,
      PublicQuizQuestionListSchema
    )
  );
}
