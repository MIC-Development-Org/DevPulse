import { UserProfileSchema } from "@devpulse/contracts";
import type { UserProfile } from "@/lib/contracts";
import { backendFetchJson, BackendHttpError, getSessionToken } from "@/lib/bff";
import { computeMockSelection } from "@/lib/api/selection";
import { getTrack } from "@/lib/content/server-content";
import { zeroedUserProfile } from "@/lib/profile/guest-profile";
import { TrackOverview } from "@/components/trail/track-overview";

/**
 * Authenticated profile for the track page (Phase 5 decision D1):
 *  - guests (no session cookie)          -> REAL zeroed progress;
 *  - signed-in users                     -> server-composed profile;
 *  - expired/stale session cookies (401) -> zeroed progress (guest view).
 * The mock user's progress is NEVER used — there is no phase-boundary mock
 * fallback anymore.
 *
 * Mock mode progress is localStorage-only, so the server cannot read it; the
 * TrackOverview client component hydrates the signed-in user's real profile
 * after mount. Live mode keeps this server-composed profile as authoritative.
 */
async function resolveProfile(): Promise<UserProfile> {
  if (computeMockSelection().active) {
    return zeroedUserProfile();
  }
  const sessionToken = await getSessionToken();
  if (!sessionToken) {
    return zeroedUserProfile();
  }
  try {
    return await backendFetchJson("/me/profile", UserProfileSchema);
  } catch (error) {
    if (error instanceof BackendHttpError && error.status === 401) {
      return zeroedUserProfile();
    }
    throw error;
  }
}

export default async function TrackPage({
  params,
}: {
  params: { track: string };
}) {
  // Mode-aware: seeded curriculum in mock mode, DB-backed Express content in
  // live mode. Unknown slugs render the 404 page inside the loader.
  const [track, user] = await Promise.all([
    getTrack(params.track),
    resolveProfile(),
  ]);

  return <TrackOverview track={track} initialUser={user} />;
}
