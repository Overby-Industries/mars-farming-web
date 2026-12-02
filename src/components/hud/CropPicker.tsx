'use client';

import { useEffect, useRef, useState } from 'react';
import type { FarmGame, Snapshot } from '../../game/farmGame.ts';
import { MISSION } from '../../game/mission.ts';
import type { GroupKey, SpeciesKey } from '../../rules/types.ts';

// What a button says: the crop in a word or two (the rules' own names are longer: "Dwarf quinoa").
const SHORT: Record<SpeciesKey, string> = {
  lettuce: 'Lettuce', radish: 'Radish', tomato: 'Tomato', potato: 'Potato',
  lentil: 'Lentil', quinoa: 'Quinoa', chickpea: 'Chickpea', soybean: 'Soybean',
  wheat: 'Wheat', rice: 'Rice', maize: 'Maize', barley: 'Barley', oats: 'Oats',
  bean: 'Bean', pea: 'Pea', peanut: 'Peanut', sweet_potato: 'Sweet potato', sunflower: 'Sunflower',
  carrot: 'Carrot', beet: 'Beet', onion: 'Onion', cabbage: 'Cabbage', broccoli: 'Broccoli', pepper: 'Pepper', cucumber: 'Cucumber',
  zucchini: 'Zucchini', spinach: 'Spinach', kale: 'Kale', strawberry: 'Strawberry',
};

// Picks the crop that + and "Sow" plant, and shows which of the mission's crops are in. Twenty-nine crops are too many to scan at once, so
// tabs sort them into groups (leafy greens, roots, fruit, grains, legumes) of five to seven, and the group of the chosen crop shows first.
export function CropPicker({ game, snapshot }: { game: FarmGame; snapshot: Snapshot }) {
  const inRound = snapshot.mission.phase === 'playing';
  const harvested = snapshot.status.harvestedBySpecies;
  const chosen = game.speciesOf(snapshot.crop);
  // The group being looked at: the chosen crop's, until a tab is pressed. What was pressed counts only while the crop stays the one it was
  // pressed under, so a crop chosen from elsewhere (the tutorial picks the quickest) brings its own group back.
  const [browsing, setBrowsing] = useState<{ group: GroupKey; crop: SpeciesKey } | null>(null);
  const shown: GroupKey = browsing && browsing.crop === snapshot.crop ? browsing.group : chosen.group;
  const needed = (key: SpeciesKey) => inRound && MISSION.crops.includes(key) && !(harvested[key] > 0);
  // On a short screen (a phone held sideways) the crops of a group are one row to swipe along, so the chosen one is brought into view.
  const chosenButton = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    chosenButton.current?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' });
  }, [snapshot.crop, shown]);

  return (
    <div role="group" aria-label="Crop that + sows" className="flex flex-col gap-1">
      <span className="text-xs text-sand">+ sows: <b className="font-semibold text-cloud">{chosen.name}</b></span>
      <div role="tablist" aria-label="Kind of crop" className="grid grid-cols-5 gap-1">
        {game.groups.map((group) => {
          const open = group.key === shown;
          const holdsMissionCrop = MISSION.crops.some((key) => game.speciesOf(key).group === group.key && needed(key));
          return (
            <button key={group.key} type="button" role="tab" aria-selected={open} title={group.name}
              onClick={() => setBrowsing({ group: group.key, crop: snapshot.crop })}
              className="hud-btn min-h-8 px-0 py-0.5 text-[12px] leading-tight aria-selected:bg-btn-press short:min-h-7">
              <span className={holdsMissionCrop ? 'text-rust-glow' : ''}>{group.label}</span>
              {group.key === chosen.group && !open && <span aria-label="holds the chosen crop" className="text-rust-glow"> •</span>}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" aria-label={game.groups.find((group) => group.key === shown)?.name} className="grid grid-cols-4 gap-1 short:flex short:snap-x short:overflow-x-auto short:pb-0.5">
        {game.species.filter((species) => species.group === shown).map((species) => {
          const done = harvested[species.key] > 0;
          const wanted = needed(species.key);
          return (
            <button key={species.key} type="button" aria-pressed={snapshot.crop === species.key} onClick={() => game.setCrop(species.key)}
              ref={snapshot.crop === species.key ? chosenButton : undefined}
              title={`${species.name}: about ${species.daysToMature.toFixed(0)} days${inRound && MISSION.crops.includes(species.key) ? (done ? ' (harvested)' : ' (needed for the mission)') : ''}`}
              className="hud-btn flex flex-col items-center justify-center px-0.5 py-1 text-[13px] leading-tight short:min-h-9 short:min-w-14 short:shrink-0 short:snap-start short:px-1.5">
              <span>{SHORT[species.key]}</span>
              <span className={`text-[11px] ${wanted ? 'text-rust-glow' : 'text-sand'}`}>
                {inRound && MISSION.crops.includes(species.key) && done ? '✓' : wanted ? 'needed' : `${species.daysToMature.toFixed(0)} d`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
