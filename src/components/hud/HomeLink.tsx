import { GAMEPIX } from '../../portal/gamepix.ts';

// The way back to Overby Industries, where the Lite label used to be. Game portals do not allow links that lead out of a game
// (GamePix: "Games must not contain external links"), so the GamePix build shows nothing here.
export function HomeLink({ className = '' }: { className?: string }) {
  if (GAMEPIX) return null;
  return (
    <a
      href="https://overbyindustries.space/"
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-rust-glow/70 px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-rust-glow no-underline hover:bg-rust/25 pointer-coarse:py-1 ${className}`}
    >
      <span aria-hidden="true">←</span>
      Overby Industries
    </a>
  );
}
