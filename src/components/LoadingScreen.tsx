// The game's own loading screen (GamePix: "include a loading screen during the initial game load"). It stays until the 3D scene has
// drawn, and its bar follows the steps the GamePix SDK is told about: the page, the rules, the scene.
export function LoadingScreen({ percent }: { percent: number }) {
  return (
    <div role="status" className="absolute inset-0 z-[60] flex flex-col items-center justify-center gap-4 bg-[#1b0f0a] p-6 text-center">
      <h1 className="text-xl font-bold tracking-wide text-rust">MARS FARMING</h1>
      <div className="h-1.5 w-56 max-w-full overflow-hidden rounded-full bg-rust/25" aria-hidden="true">
        <div className="h-full rounded-full bg-rust transition-[width] duration-500" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-sm text-sand">Building the dome… {percent}%</p>
    </div>
  );
}
