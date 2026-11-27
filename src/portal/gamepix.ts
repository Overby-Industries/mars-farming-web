// GamePix, used only in the GamePix build (npm run gamepix): scripts/package-gamepix.mjs puts the GamePix SDK on the page ahead of the
// game's scripts, with a manual lifecycle, so the game says when it has loaded and when play begins, and pauses when GamePix asks
// (around its ads). Guide: https://partners.gamepix.com/sdk/doc/javascript. Outside that build, or without the SDK, nothing happens.

export const GAMEPIX = process.env.NEXT_PUBLIC_PORTAL === 'gamepix';

interface GamePixSdk {
  lifecycle: {
    loading(percentage: number): void;
    loaded(): Promise<unknown>;
    gameStart(): void;
  };
  happyMoment(type?: string): void;
  events: {
    on(event: 'pause' | 'resume', callback: () => void): unknown;
    off(event: 'pause' | 'resume', callback: () => void): void;
  };
}

declare global {
  interface Window {
    GamePix?: GamePixSdk;
  }
}

const sdk = (): GamePixSdk | undefined => (GAMEPIX && typeof window !== 'undefined' ? window.GamePix : undefined);

export function reportLoading(percentage: number): void {
  sdk()?.lifecycle.loading(percentage);
}

// the scene is drawn: GamePix may show the game (the mission briefing comes first)
export async function reportReady(): Promise<void> {
  const gamepix = sdk();
  if (!gamepix) return;
  gamepix.lifecycle.loading(100);
  await gamepix.lifecycle.loaded();
}

// play has begun (GamePix counts it once)
export function reportGameStart(): void {
  sdk()?.lifecycle.gameStart();
}

// a good moment to tell GamePix about: the mission is won
export function reportWin(): void {
  sdk()?.happyMoment('mission_complete');
}

// calls hold(true) when GamePix pauses the game and hold(false) when it resumes it; returns how to stop listening
export function onPortalPause(hold: (held: boolean) => void): () => void {
  const gamepix = sdk();
  if (!gamepix) return () => {};
  const pause = () => hold(true);
  const resume = () => hold(false);
  gamepix.events.on('pause', pause);
  gamepix.events.on('resume', resume);
  return () => {
    gamepix.events.off('pause', pause);
    gamepix.events.off('resume', resume);
  };
}
