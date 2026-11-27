'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { FarmGame } from '../game/farmGame.ts';
import { SlotAnchors } from '../game/slotAnchors.ts';
import { loadFarmRules } from '../rules/load.ts';
import { Hud } from './hud/Hud.tsx';
import { SlotButtons } from './SlotButtons.tsx';
import { useMediaQuery } from './useMediaQuery.ts';

// three.js needs the browser, so the scene is never rendered while the site is built
const DomeCanvas = dynamic(() => import('../scene/DomeCanvas.tsx'), { ssr: false });

// Phones and small windows get the compact layout: too narrow for two side panels beside the bed, or short when held sideways.
const COMPACT = '(max-width: 979px), (max-height: 559px)';

export function Game() {
  const [game, setGame] = useState<FarmGame | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [anchors] = useState(() => new SlotAnchors());
  const compact = useMediaQuery(COMPACT);

  useEffect(() => {
    let wanted = true;
    let made: FarmGame | null = null;
    loadFarmRules().then(
      (rules) => {
        if (!wanted) return;
        made = new FarmGame(rules, { seed: 1 + Math.floor(Math.random() * 1_000_000) });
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
    <main className="fixed inset-0 touch-none">
      {game ? (
        <>
          <DomeCanvas game={game} anchors={anchors} compact={compact} />
          <SlotButtons game={game} anchors={anchors} />
          <Hud game={game} compact={compact} />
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
