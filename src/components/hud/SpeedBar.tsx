import { SPEEDS } from '../../game/farmGame.ts';
import type { FarmGame, Snapshot } from '../../game/farmGame.ts';

export function SpeedBar({ game, snapshot, compact }: { game: FarmGame; snapshot: Snapshot; compact: boolean }) {
  return (
    <div role="group" aria-label="Game speed" className={`hud-panel flex justify-center p-1.5 ${compact ? 'gap-1' : 'gap-1.5'}`}>
      {SPEEDS.map((speed) => (
        <button key={speed.label} type="button" className={`hud-btn ${compact ? 'min-w-9 px-1.5 text-[13px]' : 'min-w-11 px-2'}`}
          data-train={`speed-${speed.hoursPerSecond}`}
          aria-pressed={snapshot.speed === speed.hoursPerSecond}
          title={speed.hoursPerSecond === 0 ? 'Pause' : `${speed.hoursPerSecond} hours of game time each second`}
          onClick={() => game.setSpeed(speed.hoursPerSecond)}>
          {speed.label}
        </button>
      ))}
    </div>
  );
}
