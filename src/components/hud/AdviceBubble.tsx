'use client';

import { useEffect } from 'react';
import type { FarmGame, Snapshot } from '../../game/farmGame.ts';
import { coachVoice } from '../coachVoice.ts';
import { VoiceButton } from './VoiceButton.tsx';

// What "What now?" said: on screen long enough to read, and spoken if the voice is on.
export function AdviceBubble({ game, snapshot }: { game: FarmGame; snapshot: Snapshot }) {
  const advice = snapshot.advice;
  const id = advice?.id;

  useEffect(() => {
    const latest = game.getSnapshot().advice;
    if (!latest) return;
    coachVoice.say(latest.text);
    const timer = window.setTimeout(() => {
      if (game.getSnapshot().advice?.id === latest.id) game.dismissAdvice();
    }, (latest.text.length / 14 + 6) * 1000);
    return () => window.clearTimeout(timer);
  }, [game, id]);

  if (!advice) return null;
  return (
    <section aria-label="What now?" className="hud-panel pointer-events-auto flex w-full max-w-[36rem] items-start gap-2 border-rust-glow/60 px-3 py-2 text-left">
      <p role="status" className="flex-1 text-[13px] leading-5">{advice.text}</p>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <button type="button" className="cursor-pointer px-1 text-lg leading-none text-sand hover:text-cloud" aria-label="Close" onClick={() => { coachVoice.stop(); game.dismissAdvice(); }}>
          ×
        </button>
        <VoiceButton className="hud-btn min-h-7 px-1.5 py-0 text-[11px]" />
      </div>
    </section>
  );
}
