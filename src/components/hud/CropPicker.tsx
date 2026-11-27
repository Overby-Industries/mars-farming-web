import type { FarmGame, Snapshot } from '../../game/farmGame.ts';
import { MISSION } from '../../game/mission.ts';

const SHORT: Record<string, string> = { lettuce: 'Lettuce', radish: 'Radish', tomato: 'Tomato', potato: 'Potato' };

// Picks the crop that + and "Sow" plant, and shows which of the mission's crops are in.
export function CropPicker({ game, snapshot }: { game: FarmGame; snapshot: Snapshot }) {
  const inRound = snapshot.mission.phase === 'playing';
  return (
    <div role="group" aria-label="Crop that + sows" className="flex flex-col gap-1">
      <span className="text-xs text-sand">+ sows:</span>
      <div className="grid grid-cols-4 gap-1">
        {game.species.map((species) => {
          const harvested = snapshot.status.harvestedBySpecies[species.key] > 0;
          const wanted = inRound && MISSION.crops.includes(species.key);
          const chosen = snapshot.crop === species.key;
          return (
            <button key={species.key} type="button" aria-pressed={chosen} onClick={() => game.setCrop(species.key)}
              title={`${species.name}: about ${species.daysToMature.toFixed(0)} days${wanted ? (harvested ? ' (harvested)' : ' (needed for the mission)') : ''}`}
              className="hud-btn flex flex-col items-center justify-center px-0.5 py-1 text-[13px] leading-tight">
              <span>{SHORT[species.key]}</span>
              <span className={`text-[11px] ${wanted && !harvested ? 'text-rust-glow' : 'text-sand'}`}>
                {harvested ? '✓' : wanted ? 'needed' : `${species.daysToMature.toFixed(0)} d`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
