'use client';

import { useSyncExternalStore } from 'react';
import { coachVoice } from '../coachVoice.ts';

const SILENT = { choice: 'off' as const, options: ['off' as const] };

// The coach's voice: male, female or off, whichever the device has. Hidden where the browser cannot speak.
export function VoiceButton({ className }: { className: string }) {
  const { choice, options } = useSyncExternalStore(coachVoice.subscribe, coachVoice.getSnapshot, () => SILENT);
  if (options.length < 2) return null;
  return (
    <button type="button" className={className} title="The coach's voice" onClick={() => coachVoice.cycle()}>
      Voice: {choice}
    </button>
  );
}
