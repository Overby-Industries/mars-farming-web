'use client';

import { useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import type { FarmGame } from '../../game/farmGame.ts';
import { MISSION } from '../../game/mission.ts';
import { AdviceBubble } from './AdviceBubble.tsx';
import { CropPicker } from './CropPicker.tsx';
import { clock } from './format.ts';
import { HelpButtons } from './HelpButtons.tsx';
import { HomeLink } from './HomeLink.tsx';
import { MissionPanel } from './MissionPanel.tsx';
import { SlotPanel } from './SlotPanel.tsx';
import { SpeedBar } from './SpeedBar.tsx';
import { StatusPanel } from './StatusPanel.tsx';

export function Hud({ game, compact, coach, onHowToPlay }: {
  game: FarmGame;
  compact: boolean;
  coach: ReactNode; // the tutorial's panel, while it is running
  onHowToPlay: () => void;
}) {
  const snapshot = useSyncExternalStore(game.subscribe, game.getSnapshot, game.getSnapshot);
  const s = snapshot.status;
  const message = snapshot.message;
  const inTutorial = snapshot.mission.phase === 'training';
  const toast = message && (
    <div key={message.id} role="status" className="animate-toast w-fit max-w-[90%] self-center rounded-md bg-black/55 px-3 py-1 text-center text-base text-rust-glow [text-shadow:0_1px_2px_#000]">
      {message.text}
    </div>
  );
  const bar = (
    <>
      <div className="pointer-events-auto">
        <SpeedBar game={game} snapshot={snapshot} compact={compact} />
      </div>
      <div className="pointer-events-auto">
        <HelpButtons game={game} compact={compact} inTutorial={inTutorial} onHowToPlay={onHowToPlay} />
      </div>
    </>
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-30 [&_section]:pointer-events-auto">
      {compact ? (
        <>
          {/* a phone: a strip on top, with the tutorial, hints and messages under it; the slot panel and the speeds at the bottom
              (beside the dome when held sideways) */}
          <div className="absolute inset-x-2 top-2 flex flex-col items-start gap-1.5 landscape:right-[19.5rem]">
            <section aria-label="Dome status" className="hud-panel flex flex-wrap items-center gap-x-3 px-3 py-1.5 text-[13px] leading-5">
              <span className="font-semibold">Sol {s.day} {clock(s.clockH)}</span>
              <span>Water {s.tankL.toFixed(0)} L</span>
              {snapshot.mission.phase === 'playing' ? (
                <span className="text-rust-glow">Crops {snapshot.mission.cropsDone}/{MISSION.crops.length} · {s.harvestedKg.toFixed(2)}/{MISSION.foodKg} kg</span>
              ) : (
                <span>Harvest {s.harvestedKg.toFixed(2)} kg</span>
              )}
              <HomeLink />
            </section>
            {coach}
            <AdviceBubble game={game} snapshot={snapshot} />
            {toast}
          </div>
          {/* the slot panel scrolls if it must; the crops and speeds always stay in view */}
          <div className="absolute inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] flex max-h-[60%] flex-col justify-end gap-1.5 landscape:left-auto landscape:top-2 landscape:max-h-none landscape:w-72">
            <div className="pointer-events-auto min-h-0 overflow-y-auto">
              <SlotPanel game={game} snapshot={snapshot} compact />
            </div>
            <section aria-label="Crops" className="hud-panel shrink-0 p-1.5">
              <CropPicker game={game} snapshot={snapshot} />
            </section>
            <div className="flex shrink-0 flex-wrap justify-center gap-1">{bar}</div>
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
          {/* between the side panels: the tutorial and the game's messages at the top, the speeds and hints at the bottom */}
          <div className={`absolute left-[21.625rem] right-[19.625rem] flex flex-col items-center gap-2 ${coach ? 'top-3.5' : 'top-16'}`}>
            {coach}
            {toast}
          </div>
          <div className="absolute bottom-3.5 left-[21.625rem] right-[19.625rem] flex flex-col-reverse items-center gap-2">
            <div className="flex flex-wrap justify-center gap-2">{bar}</div>
            <AdviceBubble game={game} snapshot={snapshot} />
          </div>
        </>
      )}
    </div>
  );
}
