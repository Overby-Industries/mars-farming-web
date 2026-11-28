import type { FarmGame } from '../../game/farmGame.ts';

// Beside the speeds: ask what to do next, or play the How to play tutorial (hidden while it is running, as on the desktop).
export function HelpButtons({ game, compact, inTutorial, onHowToPlay }: {
  game: FarmGame;
  compact: boolean;
  inTutorial: boolean;
  onHowToPlay: () => void;
}) {
  const button = compact ? 'hud-btn px-2 text-[13px]' : 'hud-btn px-3';
  return (
    <div className="hud-panel flex justify-center gap-1 p-1.5">
      <button type="button" className={button} data-train="what-now" onClick={() => game.askWhatNow()}>What now?</button>
      {!inTutorial && (
        <button type="button" className={button} aria-label="How to play" title="How to play: the tutorial" onClick={onHowToPlay}>
          {compact ? 'Help' : 'How to play'}
        </button>
      )}
    </div>
  );
}
