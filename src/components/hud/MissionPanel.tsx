import type { FarmGame, Snapshot } from '../../game/farmGame.ts';
import { MISSION } from '../../game/mission.ts';
import { Bar } from './Bar.tsx';
import { CropPicker } from './CropPicker.tsx';

export function MissionPanel({ game, snapshot }: { game: FarmGame; snapshot: Snapshot }) {
  const { phase, cropsDone, foodKg } = snapshot.mission;
  const finished = phase === 'won' || phase === 'free';
  return (
    <section aria-label="Mission" className="hud-panel flex flex-col gap-2 p-3">
      <h2 className="text-sm font-bold text-rust-glow">{finished ? 'Mission complete ✓' : 'Mission: feed the first crew'}</h2>
      {!finished && (
        <>
          <p className="text-[13px]">
            Harvest lettuce, radish and tomato ({cropsDone} of {MISSION.crops.length}), and {MISSION.foodKg} kg of food in all.
          </p>
          <Bar label={`Food ${foodKg.toFixed(2)} of ${MISSION.foodKg} kg`} value={foodKg / MISSION.foodKg} colour="#8bd35a" />
        </>
      )}
      <CropPicker game={game} snapshot={snapshot} />
    </section>
  );
}
