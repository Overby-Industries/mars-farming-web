'use client';

import { useSyncExternalStore } from 'react';
import type { FarmGame } from '../../game/farmGame.ts';
import { MISSION } from '../../game/mission.ts';
import { CropPicker } from './CropPicker.tsx';
import { clock } from './format.ts';
import { LiteBadge } from './LiteBadge.tsx';
import { MissionPanel } from './MissionPanel.tsx';
import { SlotPanel } from './SlotPanel.tsx';
import { SpeedBar } from './SpeedBar.tsx';
import { StatusPanel } from './StatusPanel.tsx';

export function Hud({ game, compact }: { game: FarmGame; compact: boolean }) {
  const snapshot = useSyncExternalStore(game.subscribe, game.getSnapshot, game.getSnapshot);
  const s = snapshot.status;
  const message = snapshot.message;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 [&_section]:pointer-events-auto">
      {compact ? (
        <>
          {/* a phone: a strip on top, the slot panel and the speeds at the bottom (beside the dome when held sideways) */}
          <section aria-label="Dome status" className="hud-panel absolute left-2 top-2 flex max-w-[calc(100%-1rem)] flex-wrap items-center gap-x-3 px-3 py-1.5 text-[13px] leading-5 landscape:max-w-[calc(100%-20rem)]">
            <span className="font-semibold">Sol {s.day} {clock(s.clockH)}</span>
            <span>Water {s.tankL.toFixed(0)} L</span>
            {snapshot.mission.phase === 'playing' ? (
              <span className="text-rust-glow">Crops {snapshot.mission.cropsDone}/{MISSION.crops.length} · {s.harvestedKg.toFixed(2)}/{MISSION.foodKg} kg</span>
            ) : (
              <span>Harvest {s.harvestedKg.toFixed(2)} kg</span>
            )}
            <LiteBadge />
          </section>
          {/* the slot panel scrolls if it must; the crops and speeds always stay in view */}
          <div className="absolute inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] flex max-h-[60%] flex-col justify-end gap-1.5 landscape:left-auto landscape:top-2 landscape:max-h-none landscape:w-72">
            <div className="pointer-events-auto min-h-0 overflow-y-auto">
              <SlotPanel game={game} snapshot={snapshot} compact />
            </div>
            <section aria-label="Crops" className="hud-panel shrink-0 p-1.5">
              <CropPicker game={game} snapshot={snapshot} />
            </section>
            <div className="pointer-events-auto shrink-0">
              <SpeedBar game={game} snapshot={snapshot} />
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="absolute left-3.5 top-3.5 flex max-h-[calc(100%-1.75rem)] w-80 flex-col gap-2 overflow-y-auto">
            <StatusPanel game={game} snapshot={snapshot} />
            <MissionPanel game={game} snapshot={snapshot} />
          </div>
          <div className="absolute right-3.5 top-3.5 max-h-[calc(100%-5rem)] w-72 overflow-y-auto">
            <SlotPanel game={game} snapshot={snapshot} compact={false} />
          </div>
          <div className="pointer-events-auto absolute bottom-3.5 left-1/2 -translate-x-1/2">
            <SpeedBar game={game} snapshot={snapshot} />
          </div>
        </>
      )}
      {message && (
        <div key={message.id} role="status" className="animate-toast absolute inset-x-0 top-16 mx-auto w-fit max-w-[90%] rounded-md bg-black/55 px-3 py-1 text-center text-base text-rust-glow [text-shadow:0_1px_2px_#000]">
          {message.text}
        </div>
      )}
    </div>
  );
}
