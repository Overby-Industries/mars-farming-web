'use client';

// The How to play tutorial on the page (the lessons are in game/training.ts): the coach's panel, the ring around the control to use,
// and the pointer that "Show me" moves over the real controls. The same file in both farming sims, apart from place.ts.

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { slotKey } from '../game/slotAnchors.ts';
import { PLACE } from '../game/place.ts';
import { LESSON_COUNT, SKIP_DAYS } from '../game/training.ts';
import type { Coach, Target, Training } from '../game/training.ts';
import { coachVoice } from './coachVoice.ts';
import { VoiceButton } from './hud/VoiceButton.tsx';

const SETTLE = 7; // how quickly the pointer settles on its target, per second
const PLANT_BELOW = 28; // a plant is this far below its slot's button, in pixels

export function TutorialPanel({ training, compact, onEnd }: { training: Training; compact: boolean; onEnd: () => void }) {
  const view = useSyncExternalStore(training.subscribe, training.getView, training.getView);

  // each new line is spoken as it arrives
  const lineId = view.line?.id;
  useEffect(() => {
    const line = training.getView().line;
    if (line) coachVoice.say(line.text);
  }, [training, lineId]);

  const welcome = view.id === 'welcome';
  const finish = view.id === 'finish';
  const button = compact ? 'hud-btn min-h-8 px-2 text-[13px]' : 'hud-btn';
  const main = `${button} !border-rust-glow !bg-rust font-semibold !text-white`;
  return (
    <section aria-label="Tutorial" className={`hud-panel pointer-events-auto flex w-full max-w-[36rem] flex-col text-left ${compact ? 'gap-1 p-2' : 'gap-2 p-3'}`}>
      <div className="flex items-baseline gap-2">
        <span className="text-[11px] font-bold tracking-[0.2em] text-rust-glow">TUTORIAL</span>
        <h2 className={`flex-1 font-bold ${compact ? 'text-sm' : 'text-base'}`}>{view.title}</h2>
        {view.lesson > 0 && <span className="text-xs text-sand">Lesson {view.lesson} of {LESSON_COUNT}</span>}
      </div>
      {/* on a small screen a note takes the lesson's place, so the bed stays in view */}
      {!(compact && view.note) && <p aria-live="polite" className={compact ? 'text-[13px] leading-5' : 'text-sm'}>{view.text}</p>}
      {view.note && <p className={`border-l-2 border-rust pl-2 ${compact ? 'text-[12px] leading-4' : 'text-[13px]'}`}>{view.note}</p>}
      <p className={`${compact ? 'text-[12px] leading-4' : 'text-xs'} ${view.done ? 'font-semibold text-[#8fd68a]' : 'text-sand'}`}>{view.hint}</p>
      <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: LESSON_COUNT }, (_, i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${finish || i + 1 < view.lesson ? 'bg-rust' : i + 1 === view.lesson ? 'bg-rust-glow' : 'bg-rust/25'}`} />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {welcome && <button type="button" className={main} onClick={() => training.pressStart()}>Start</button>}
        {!welcome && !finish && (
          <button type="button" className={button} disabled={view.done} onClick={() => training.showMe()}>Show me</button>
        )}
        {view.waiting && (
          <button type="button" className={button} onClick={() => training.skipDays()}>Skip {SKIP_DAYS} {PLACE.days}</button>
        )}
        {!finish && (
          <button type="button" className={button} aria-pressed={view.auto} onClick={() => training.toggleWatch()}>
            {view.auto ? (compact ? 'Stop' : 'Stop watching') : welcome ? 'Watch it all' : compact ? 'Watch' : 'Watch the rest'}
          </button>
        )}
        <VoiceButton className={button} />
        <span className="flex-1" />
        {finish ? (
          <button type="button" className={main} onClick={onEnd}>{view.returnsTo === 'playing' || view.returnsTo === 'free' ? 'Back to my farm' : 'Go to the mission'}</button>
        ) : (
          <button type="button" className={button} onClick={onEnd}>{compact ? 'Skip' : 'Skip tutorial'}</button>
        )}
      </div>
    </section>
  );
}

const find = (selector: string) => document.querySelector<HTMLElement>(selector);

function shown(element: HTMLElement | null): DOMRect | null {
  if (!element || getComputedStyle(element).visibility === 'hidden') return null;
  const rect = element.getBoundingClientRect();
  return rect.width > 0 ? rect : null;
}

// where a target is on the screen now, or null while it is not there
function rectOf(target: Target): { rect: DOMRect; element: HTMLElement } | null {
  if (target.kind === 'speeds') {
    const a = find('[data-train="speed-16"]');
    const b = find('[data-train="speed-64"]');
    const ra = shown(a);
    const rb = shown(b);
    if (!a || !ra || !rb) return null;
    const left = Math.min(ra.left, rb.left);
    const top = Math.min(ra.top, rb.top);
    return { element: a, rect: new DOMRect(left, top, Math.max(ra.right, rb.right) - left, Math.max(ra.bottom, rb.bottom) - top) };
  }
  const element = target.kind === 'control' ? find(`[data-train="${target.name}"]`) : find(`[data-slot="${slotKey(target.bed, target.slot)}"]`);
  const rect = shown(element);
  if (!element || !rect) return null;
  if (target.kind !== 'plant') return { element, rect };
  // the plant under its button: a round patch
  const x = rect.left + rect.width / 2;
  const y = rect.bottom + PLANT_BELOW;
  return { element, rect: new DOMRect(x - 24, y - 24, 48, 48) };
}

// The ring and the pointer, drawn over everything, and the tutorial's clock.
export function TutorialPointer({ training, held }: { training: Training; held: boolean }) {
  const ring = useRef<HTMLDivElement>(null);
  const arrow = useRef<HTMLDivElement>(null);
  const ripple = useRef<HTMLDivElement>(null);
  const heldRef = useRef(held);
  heldRef.current = held;

  useEffect(() => {
    const pointer = { x: window.innerWidth / 2, y: 140, shown: false };
    let scrolledTo = '';
    const coach: Coach = {
      pointTo(target, dt) {
        const at = rectOf(target);
        if (!at) return false;
        if (!pointer.shown) {
          const start = shown(find('[aria-label="Tutorial"] button'));
          if (start) Object.assign(pointer, { x: start.left + start.width / 2, y: start.top + start.height / 2 });
          pointer.shown = true;
        }
        const goal = { x: at.rect.left + at.rect.width / 2, y: at.rect.top + at.rect.height / 2 };
        const k = 1 - Math.exp(-dt * SETTLE);
        pointer.x += (goal.x - pointer.x) * k;
        pointer.y += (goal.y - pointer.y) * k;
        return Math.hypot(goal.x - pointer.x, goal.y - pointer.y) < 3;
      },
      click() {
        const element = ripple.current;
        if (!element) return;
        element.style.left = `${pointer.x}px`;
        element.style.top = `${pointer.y}px`;
        element.animate([{ transform: 'translate(-50%,-50%) scale(0.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.8)', opacity: 0 }], 420);
      },
      busy: () => coachVoice.busy(),
    };

    const draw = () => {
      const target = training.getView().target;
      const at = target ? rectOf(target) : null;
      const box = ring.current!;
      if (target && at) {
        // a control in a scrolling panel is brought into view once
        const name = JSON.stringify(target);
        if (target.kind === 'control' && name !== scrolledTo) {
          scrolledTo = name;
          at.element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
        const pad = target.kind === 'plant' ? 4 : 5;
        box.style.display = 'block';
        box.style.transform = `translate(${at.rect.left - pad}px, ${at.rect.top - pad}px)`;
        box.style.width = `${at.rect.width + pad * 2}px`;
        box.style.height = `${at.rect.height + pad * 2}px`;
        box.style.borderRadius = target.kind === 'speeds' || target.kind === 'control' ? '10px' : '999px';
      } else {
        box.style.display = 'none';
      }
      if (!training.pointing) pointer.shown = false;
      arrow.current!.style.display = pointer.shown && training.pointing ? 'block' : 'none';
      arrow.current!.style.transform = `translate(${pointer.x}px, ${pointer.y}px)`;
    };

    let last = performance.now();
    let frame = requestAnimationFrame(function loop(time) {
      const dt = Math.min(0.1, Math.max(0, (time - last) / 1000));
      last = time;
      if (!heldRef.current && !document.hidden) training.tick(dt, coach);
      draw();
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [training]);

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      <div ref={ring} className="animate-ring absolute left-0 top-0 hidden border-[3px] border-[#ffe08a]" />
      <div ref={ripple} className="absolute size-12 rounded-full border-[3px] border-white opacity-0" />
      <div ref={arrow} className="absolute left-0 top-0 hidden">
        <svg width="22" height="32" viewBox="-1 -1 18 28" className="drop-shadow-[2px_3px_2px_rgb(0_0_0/0.45)]">
          <path d="M0 0 L0 21 L5 16.5 L8.5 25 L12 23.5 L8.5 15.5 L15 15.5 Z" fill="#fff" stroke="#0a0a0d" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
