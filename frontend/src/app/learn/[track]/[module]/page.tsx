import { getModule, getTrack } from "@/lib/content/server-content";
import { ModuleReaderClient } from "./reader-client";

export default async function ModuleReaderPage({
  params,
}: {
  params: { track: string; module: string };
}) {
  // Mode-aware: seeded curriculum in mock mode, DB-backed Express content in
  // live mode. Both requests are independent, so they run in parallel.
  const [track, moduleData] = await Promise.all([
    getTrack(params.track),
    getModule(params.track, params.module),
  ]);

  // Find previous and next modules
  const currentIdx = track.modules.findIndex((m) => m.id === moduleData.id);
  const prevModule = currentIdx > 0 ? track.modules[currentIdx - 1] : null;
  const nextModule =
    currentIdx < track.modules.length - 1
      ? track.modules[currentIdx + 1]
      : null;

  return (
    <ModuleReaderClient
      track={track}
      moduleData={moduleData}
      prevModule={prevModule}
      nextModule={nextModule}
    />
  );
}

