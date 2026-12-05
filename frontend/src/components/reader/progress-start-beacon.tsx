"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { api } from "@/lib/api/api-client";
import type { SessionIdentity } from "@/lib/api/api-client";
import { ApiError } from "@/lib/api/errors";
import { recordLearningAction } from "@/lib/gamification/activity";

/**
 * Progress-start beacon (Phase 5 decision — "module start" clarification):
 *
 * Opening a module's reader records engagement with the server
 * (POST /me/progress/:moduleId/start). Opening NEVER completes a module and
 * never introduces a new status; the backend refreshes the activity
 * timestamp of the UNLOCKED row (or creates it).
 *
 * The same mount also records a real "read" action for the session-scoped
 * activity/streak/heatmap. Guests are skipped entirely (no 401 noise, no
 * fabricated local progress).
 *
 * Failure policy: the reader is public content.
 *  - 403 (locked module)  → expected, silently skipped (direct navigation);
 *  - anything else        → reported to the console, never surfaced as UI
 *                           noise for a background beacon.
 * The POST is idempotent server-side, so React StrictMode's double-mount is
 * harmless.
 */
export function ProgressStartBeacon({ moduleId }: { moduleId: string }) {
  const { data: session } = useSession();
  const userId = session?.user?.id;

  React.useEffect(() => {
    if (!userId) return;
    recordLearningAction(userId, "read");
  }, [moduleId, userId]);

  React.useEffect(() => {
    if (!session?.user?.id) return;

    const identity: SessionIdentity = {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      image: session.user.image,
    };

    let cancelled = false;
    void (async () => {
      try {
        await api.startModule(moduleId, identity);
      } catch (error) {
        if (cancelled) return;
        const status = error instanceof ApiError ? error.status : undefined;
        if (status !== 401 && status !== 403) {
          console.error(
            "[devpulse progress-start]",
            moduleId,
            status ?? "unexpected error"
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [moduleId, session?.user?.id, session?.user?.name, session?.user?.email, session?.user?.image]);

  return null;
}
