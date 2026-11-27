import type { FarmGame, Snapshot } from '../../game/farmGame.ts';
import type { SpeciesKey } from '../../rules/types.ts';
import { Bar } from './Bar.tsx';

export function SlotPanel({ game, snapshot, compact }: { game: FarmGame; snapshot: Snapshot; compact: boolean }) {
  const { selected } = snapshot;
  const view = selected ? snapshot.slots.find((v) => v.bed === selected.bed && v.slot === selected.slot) : undefined;
  const bed = selected ? snapshot.beds[selected.bed] : undefined;
  const plant = view?.plant ?? null;

  if (!view || !bed) {
    return (
      <section aria-label="Selected slot" className="hud-panel flex flex-col gap-1 p-3">
        {!compact && <h2 className="text-base font-bold text-rust">Nothing selected</h2>}
        <p className="text-sm text-sand">
          {compact ? 'Tap a button over a plant, or tap a slot to see it.' : 'Click a slot in the bed. The button over each slot does what its plant needs: + sows, then Water, Feed and Harvest when it asks.'}
        </p>
      </section>
    );
  }

  const bedText = `Bed: water ${bed.waterL.toFixed(1)} / ${bed.waterCapacityL.toFixed(0)} L, nutrients ${(bed.nutrient * 100).toFixed(0)}%, light ${bed.ppfd.toFixed(0)} µmol/m²/s`;

  return (
    <section aria-label="Selected slot" className="hud-panel flex flex-col gap-2 p-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-rust">Bed {view.bed + 1}, slot {view.slot + 1}</h2>
        <button type="button" className="cursor-pointer px-1 text-lg leading-none text-sand hover:text-cloud" aria-label="Close" onClick={() => game.select(null)}>
          ×
        </button>
      </div>
      <p className="text-[13px] leading-5">
        {plant
          ? <>{plant.name}: {plant.stageName}<br />Age {plant.ageDays.toFixed(1)} days, quality {(plant.quality * 100).toFixed(0)}%</>
          : 'Empty.'}
        <br />
        <span className="text-sand">{bedText}</span>
      </p>
      <div className={compact ? 'grid grid-cols-2 gap-2' : 'flex flex-col gap-2'}>
        <Bar label="Growth" value={plant?.progress ?? 0} colour="#8bd35a" />
        <Bar label="Health" value={plant?.health ?? 0} colour="#e8a33d" />
      </div>
      <select className="hud-btn w-full" aria-label="Crop to sow" value={snapshot.crop} onChange={(e) => game.setCrop(e.target.value as SpeciesKey)}>
        {game.species.map((s) => (
          <option key={s.key} value={s.key}>{s.name} ({s.daysToMature.toFixed(0)} days)</option>
        ))}
      </select>
      <div className={compact ? 'grid grid-cols-3 gap-1.5 [&>button]:px-1 [&>button]:text-[13px]' : 'flex flex-col gap-1.5'}>
        <button type="button" className="hud-btn" disabled={!!plant} onClick={() => game.sow()}>{compact ? 'Sow' : 'Sow this slot'}</button>
        <button type="button" className="hud-btn" onClick={() => game.sowBed()}>{compact ? 'Sow bed' : 'Sow the whole bed'}</button>
        <button type="button" className="hud-btn" onClick={() => game.water()}>{compact ? 'Water +2 L' : 'Water the bed (+2 L)'}</button>
        <button type="button" className="hud-btn" onClick={() => game.feed()}>{compact ? 'Feed +1' : 'Feed the bed (+1 unit)'}</button>
        <button type="button" className="hud-btn" disabled={!plant?.ready} onClick={() => game.harvest()}>Harvest</button>
        <button type="button" className="hud-btn" disabled={!plant} onClick={() => game.clear()}>{compact ? 'Clear' : 'Clear the slot'}</button>
      </div>
    </section>
  );
}
