"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import type { Track, UserProfile } from "@/lib/contracts";
import { api, isMockAdapterActive } from "@/lib/api/api-client";
import type { SessionIdentity } from "@/lib/api/api-client";
import { zeroedUserProfile } from "@/lib/profile/guest-profile";
import { LearningTrail } from "./learning-trail";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft } from "lucide-react";

interface TrackOverviewProps {
  track: Track;
  /** Server-composed profile (live mode) or zeroed guest profile (mock). */
  initialUser: UserProfile;
}

/**
 * Track page body.
 *
 * In live mode the server already composed the real signed-in profile, so the
 * initial render is authoritative and no client fetch happens. In mock mode
 * progress lives only in localStorage, which the server cannot read — the
 * effect hydrates the same per-user profile the dashboard and reader use, so
 * a signed-in learner sees their real unlock/completion state instead of the
 * guest view.
 */
export function TrackOverview({ track, initialUser }: TrackOverviewProps) {
  const { data: session, status } = useSession();
  const [user, setUser] = React.useState<UserProfile>(initialUser);

  const mockMode = isMockAdapterActive();
  const userId = session?.user?.id;
  const userName = session?.user?.name;
  const userEmail = session?.user?.email;
  const userImage = session?.user?.image;

  React.useEffect(() => {
    if (!mockMode || status === "loading") return;

    if (!userId) {
      setUser(zeroedUserProfile());
      return;
    }

    const identity: SessionIdentity = {
      id: userId,
      name: userName,
      email: userEmail,
      image: userImage,
    };

    let cancelled = false;
    api
      .getUserProfile(identity)
      .then((profile) => {
        if (!cancelled) setUser(profile);
      })
      .catch(() => {
        // Progress is an enhancement here; the trail still renders the
        // first-module guest view rather than blocking the page.
        if (!cancelled) setUser(zeroedUserProfile());
      });

    return () => {
      cancelled = true;
    };
  }, [mockMode, status, userId, userName, userEmail, userImage]);

  const completedCount = track.modules.filter((m) =>
    user.completedModuleIds.includes(m.id)
  ).length;
  const pct =
    track.modules.length > 0
      ? Math.round((completedCount / track.modules.length) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      {/* Back button */}
      <div>
        <Link
          href="/learn"
          className="inline-flex items-center gap-1.5 text-xs text-foreground/60 hover:text-foreground transition-colors font-mono"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to All Tracks
        </Link>
      </div>

      {/* Track Header Card */}
      <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl relative overflow-hidden bg-aurora">
        <div className="space-y-3 max-w-2xl">
          <div className="flex items-center gap-2">
            <Badge variant={track.color} className="text-xs font-mono">
              Track {track.trackNumber}
            </Badge>
            <span className="text-foreground/30">•</span>
            <span className="text-xs font-medium text-foreground/60">
              {track.subtitle}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-foreground">
            {track.title}
          </h1>

          <p className="text-sm sm:text-base text-foreground/70 leading-relaxed">
            {track.description}
          </p>

          <div className="flex items-center gap-6 pt-1 text-xs text-foreground/60 font-mono">
            <span>{track.moduleCount} total modules</span>
            <span>~{track.estimatedHours} hours</span>
            <span className="text-mint font-semibold">{pct}% Completed</span>
          </div>
        </div>

        {/* Quick summary stats */}
        <div className="p-4 rounded-2xl border border-border bg-card-subtle/80 text-center shrink-0 w-full md:w-auto">
          <span className="font-display text-3xl font-bold text-mint">
            {completedCount} / {track.modules.length}
          </span>
          <p className="text-xs text-foreground/60 mt-0.5">Modules Completed</p>
        </div>
      </div>

      {/* Interactive Learning Trail with Hex Nodes */}
      <LearningTrail track={track} user={user} />
    </div>
  );
}
