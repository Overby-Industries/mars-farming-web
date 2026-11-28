import type { FarmGame, Snapshot } from '../../game/farmGame.ts';
import { Bar } from './Bar.tsx';
import { clock } from './format.ts';
import { HomeLink } from './HomeLink.tsx';

export function StatusPanel({ game, snapshot }: { game: FarmGame; snapshot: Snapshot }) {
  const s = snapshot.status;
  const harvested = Object.entries(s.harvestedBySpecies).filter(([, kg]) => kg > 0);
  return (
    <section aria-label="Dome status" className="hud-panel flex flex-col gap-2 p-3">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <h1 className="text-base font-bold tracking-wide text-rust">DOME GREENHOUSE 1</h1>
        <HomeLink />
      </div>
      <dl className="text-sm leading-6">
        <div className="font-semibold">Sol {s.day}   {clock(s.clockH)}</div>
        <div>Sunlight {s.sunPpfd.toFixed(0)} µmol/m²/s</div>
        <div>Inside {s.tempC.toFixed(1)} °C   LEDs {s.lightsOn ? 'on' : 'off'}</div>
        <div>Power {s.powerDemandW.toFixed(0)} of {s.powerBudgetW.toFixed(0)} W ({s.energyKwh.toFixed(1)} kWh used)</div>
        <div>Nutrient stock {s.nutrientStock.toFixed(1)} units</div>
        <div>Water {s.tankL.toFixed(0)} / {s.tankCapacityL.toFixed(0)} L (lost {s.waterLostL.toFixed(1)} L)</div>
      </dl>
      <Bar label="Ice-melt reserve" value={s.tankL / Math.max(s.tankCapacityL, 0.001)} colour="#5fb6e8" />
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-rust" checked={s.autoIrrigate} onChange={(e) => game.setAutoIrrigate(e.target.checked)} />
        Automatic irrigation
      </label>
      <div className="text-[13px] text-[#d9f2bf]">
        Harvested {s.harvestedKg.toFixed(2)} kg
        {harvested.length > 0 && <div>{harvested.map(([key, kg]) => `${key} ${kg.toFixed(2)} kg`).join(', ')}</div>}
      </div>
    </section>
  );
}
