'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { keepBest, loadBest } from '../game/best.ts';
import { FarmGame } from '../game/farmGame.ts';
import type { MissionResult } from '../game/mission.ts';
import { SlotAnchors } from '../game/slotAnchors.ts';
import { Training } from '../game/training.ts';
import { onPortalPause, reportGameStart, reportLoading, reportReady, reportWin } from '../portal/gamepix.ts';
import { loadFarmRules } from '../rules/load.ts';
import { coachVoice } from './coachVoice.ts';
import { Hud } from './hud/Hud.tsx';
import { BriefingCard, WinCard } from './MissionCards.tsx';
import { SlotButtons } from './SlotButtons.tsx';
import { TutorialPanel, TutorialPointer } from './Tutorial.tsx';
import { useMediaQuery } from './useMediaQuery.ts';

const newSeed = () => 1 + Math.floor(Math.random() * 1_000_000);
const never = () => () => {};

// where the round stands; the page only redraws these when that changes
function useMissionPhase(game: FarmGame | null) {
  return useSyncExternalStore(game ? game.subscribe : never, () => game?.getSnapshot().mission.phase ?? null, () => null);
}

// three.js needs the browser, so the scene is never rendered while the site is built
const DomeCanvas = dynamic(() => import('../scene/DomeCanvas.tsx'), { ssr: false });

// Phones and small windows get the compact layout: too narrow for two side panels beside the bed, or short when held sideways.
const COMPACT = '(max-width: 979px), (max-height: 559px)';

export function Game() {
  const [game, setGame] = useState<FarmGame | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [anchors] = useState(() => new SlotAnchors());
  const [held, setHeld] = useState(false);
  const [best, setBest] = useState<MissionResult | null>(null);
  const compact = useMediaQuery(COMPACT);
  const phase = useMissionPhase(game);
  const [training, setTraining] = useState<Training | null>(null);
  const compactNow = useRef(compact);
  compactNow.current = compact;

  // the browser lists its voices a moment after it is first asked
  useEffect(() => {
    coachVoice.subscribe(() => {})();
  }, []);

  // How to play: the tutorial on a practice bed; the round (or the briefing) waits and comes back when it ends
  const startTutorial = useCallback(() => {
    if (!game || game.getSnapshot().mission.phase === 'training') return;
    game.startTraining(newSeed());
    setTraining(new Training(game, () => compactNow.current));
    reportGameStart();
  }, [game]);
  const endTutorial = useCallback(() => {
    coachVoice.stop();
    game?.endTraining();
    setTraining(null);
  }, [game]);

  useEffect(() => {
    setBest(loadBest());
  }, []);

  // a round just won: keep it if it is the best, and tell GamePix
  useEffect(() => {
    const result = game?.getSnapshot().mission.result;
    if (phase !== 'won' || !result) return;
    setBest(keepBest(result));
    reportWin();
  }, [game, phase]);

  // in the GamePix build: no time passes and no clicks land while GamePix has paused the game
  useEffect(() => {
    if (!game) return;
    return onPortalPause((paused) => {
      game.setHeld(paused);
      setHeld(paused);
      if (paused) coachVoice.stop();
    });
  }, [game]);

  useEffect(() => {
    let wanted = true;
    let made: FarmGame | null = null;
    reportLoading(0);
    loadFarmRules().then(
      (rules) => {
        if (!wanted) return;
        reportLoading(50);
        made = new FarmGame(rules, { seed: newSeed() });
        // for testing in the browser during development only
        if (process.env.NODE_ENV !== 'production') Object.assign(window, { __farm: made });
        setGame(made);
      },
      (error: unknown) => {
        if (wanted) setProblem(error instanceof Error ? error.message : String(error));
      },
    );
    return () => {
      wanted = false;
      made?.dispose();
    };
  }, []);

  return (
    <main className="fixed inset-0 touch-none" inert={held}>
      {game ? (
        <>
          <DomeCanvas game={game} anchors={anchors} compact={compact} coach={!!training} onReady={reportReady} />
          <SlotButtons game={game} anchors={anchors} />
          <Hud
            game={game}
            compact={compact}
            coach={training && <TutorialPanel training={training} compact={compact} onEnd={endTutorial} />}
            onHowToPlay={startTutorial}
          />
          {training && <TutorialPointer training={training} held={held} />}
          {phase === 'briefing' && (
            <BriefingCard
              best={best}
              onStart={() => {
                game.start();
                reportGameStart();
              }}
              onTutorial={startTutorial}
            />
          )}
          {phase === 'won' && game.getSnapshot().mission.result && (
            <WinCard
              result={game.getSnapshot().mission.result!}
              best={best}
              onPlayAgain={() => game.restart(newSeed())}
              onKeepGrowing={() => game.keepGrowing()}
            />
          )}
        </>
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
          <h1 className="text-xl font-bold tracking-wide text-rust">MARS FARMING</h1>
          {problem ? (
            <>
              <p className="max-w-sm text-sm text-sand">The farm could not start: {problem}</p>
              <button type="button" className="hud-btn" onClick={() => window.location.reload()}>Try again</button>
            </>
          ) : (
            <p className="text-sm text-sand">Building the dome…</p>
          )}
        </div>
      )}
    </main>
  );
}
