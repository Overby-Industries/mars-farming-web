import { SPEEDS } from '../../game/farmGame.ts';
import type { FarmGame, Snapshot } from '../../game/farmGame.ts';

export function SpeedBar({ game, snapshot }: { game: FarmGame; snapshot: Snapshot }) {
  return (
    <div role="group" aria-label="Game speed" className="hud-panel flex justify-center gap-1.5 p-1.5">
      {SPEEDS.map((speed) => (
        <button key={speed.label} type="button" className="hud-btn min-w-11 px-2" aria-pressed={snapshot.speed === speed.hoursPerSecond}
          title={speed.hoursPerSecond === 0 ? 'Pause' : `${speed.hoursPerSecond} hours of game time each second`}
          onClick={() => game.setSpeed(speed.hoursPerSecond)}>
          {speed.label}
        </button>
      ))}
    </div>
  );
}
