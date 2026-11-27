export function Bar({ label, value, colour }: { label: string; value: number; colour: string }) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div>
      <div className="mb-0.5 text-xs text-sand">{label}</div>
      <div role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}
        className="h-2.5 overflow-hidden rounded-sm bg-black/45">
        <div className="h-full" style={{ width: `${percent}%`, background: colour }} />
      </div>
    </div>
  );
}
