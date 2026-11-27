// This is the free Lite edition; these send players to the full desktop game. No price is shown here: itch.io shows the current one.
export const FULL_GAME_URL = 'https://overby-industries.itch.io/mars-farming';

// what the full game (godot, mars-farming) has that this edition leaves out
const MORE = [
  'four growing beds',
  'a colony to feed, three difficulties, a score and a leaderboard',
  'dust storms, more domes and terraforming Mars',
  'a crew member who talks you through it, and training',
];

export function LiteBadge() {
  return (
    <span className="rounded border border-rust-glow/70 px-1.5 py-px align-middle text-[10px] font-bold tracking-widest text-rust-glow">LITE</span>
  );
}

function FullGameLink({ className, children }: { className?: string; children: string }) {
  return (
    <a href={FULL_GAME_URL} target="_blank" rel="noopener"
      className={`inline-flex items-center justify-center rounded border border-rust-glow bg-rust font-semibold text-white hover:brightness-110 active:brightness-90 ${className ?? 'min-h-9 px-3 py-1 text-sm'}`}>
      {children}
    </a>
  );
}

export function FullGameCard() {
  return (
    <section aria-label="The full game" className="hud-panel flex flex-col gap-2 p-3">
      <h2 className="text-sm font-bold text-rust-glow">You are playing the free Lite edition</h2>
      <p className="text-[13px] text-sand">The full game for Windows adds:</p>
      <ul className="list-disc space-y-0.5 pl-4 text-[13px]">
        {MORE.map((item) => <li key={item}>{item}</li>)}
      </ul>
      <FullGameLink>Get the full game on itch.io</FullGameLink>
    </section>
  );
}

export function FullGameButton() {
  return <FullGameLink className="min-h-8 shrink-0 whitespace-nowrap px-2.5 py-0.5 text-[13px]">Full game →</FullGameLink>;
}
