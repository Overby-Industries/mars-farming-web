'use client';

import { useSyncExternalStore } from 'react';
import type { FarmGame } from '../game/farmGame.ts';
import { slotKey } from '../game/slotAnchors.ts';
import type { SlotAnchors } from '../game/slotAnchors.ts';
import type { SlotState } from '../game/slotState.ts';

// The look of the desktop game's floating buttons (godot/scripts/slot_buttons.gd): a dim pill for "+" and the growth percentage,
// a bright one when the plant wants something.
const COLOURS: Record<SlotState['kind'], string> = {
  sow: 'bg-[rgb(31_18_13/0.7)] text-cloud',
  growing: 'bg-[rgb(31_18_13/0.7)] text-cloud',
  harvest: 'bg-[#58b44f] text-[#0b1a0a] font-semibold',
  water: 'bg-[#3b8fd4] text-white font-semibold',
  feed: 'bg-rust text-white font-semibold',
  clear: 'bg-[#c4472f] text-white font-semibold',
};

export function SlotButtons({ game, anchors }: { game: FarmGame; anchors: SlotAnchors }) {
  const snapshot = useSyncExternalStore(game.subscribe, game.getSnapshot, game.getSnapshot);
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {snapshot.slots.map(({ bed, slot, state }) => {
        const key = slotKey(bed, slot);
        const selected = snapshot.selected?.bed === bed && snapshot.selected.slot === slot;
        const quiet = state.kind === 'sow' || state.kind === 'growing';
        return (
          // the scene moves this holder above the plant (scene/SlotButtonPlacer.tsx); it stays hidden until it has a place
          <div key={key} ref={anchors.ref(key)} className="invisible absolute left-0 top-0 will-change-transform">
            <button
              type="button"
              data-slot={key}
              data-kind={state.kind}
              aria-label={`Bed ${bed + 1}, slot ${slot + 1}: ${state.tip}`}
              title={state.tip}
              onClick={() => game.press({ bed, slot })}
              className={[
                'pointer-events-auto block cursor-pointer touch-manipulation select-none whitespace-nowrap rounded-full leading-none',
                'shadow-[0_1px_4px_rgb(0_0_0/0.45)] hover:brightness-125 active:brightness-90',
                // bigger under a finger than under a mouse pointer
                'pointer-coarse:min-h-7 pointer-coarse:min-w-9',
                quiet ? 'min-w-7 px-1.5 py-1 text-[11px]' : 'animate-pulse-soft px-2.5 py-1.5 text-xs',
                selected ? 'border-2 border-rust-glow' : 'border border-white/40',
                COLOURS[state.kind],
              ].join(' ')}
            >
              {state.text}
            </button>
          </div>
        );
      })}
    </div>
  );
}
