import { GAMEPIX } from '../../portal/gamepix.ts';

// This is the Lite edition of Mars Farming. No links or offers here: game portals such as GamePix do not list games that send players
// elsewhere to buy something. The GamePix build shows no badge either: GamePix does not approve demos, and "Lite" reads as one.
export function LiteBadge() {
  if (GAMEPIX) return null;
  return (
    <span className="rounded border border-rust-glow/70 px-1.5 py-px align-middle text-[10px] font-bold tracking-widest text-rust-glow">LITE</span>
  );
}
