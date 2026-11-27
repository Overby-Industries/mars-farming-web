// Pushes overlapping boxes apart, along the shorter way out, half each, until none touch (or a few rounds have passed), as the desktop
// game does with its slot buttons (godot/scripts/slot_buttons.gd).

export interface Box2 {
  x: number;
  y: number;
  w: number;
  h: number;
}

const GAP = 1;
const ROUNDS = 6;

export function declutter(boxes: Box2[]): void {
  for (let round = 0; round < ROUNDS; round++) {
    let moved = false;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const overlapX = Math.min(a.x + a.w + GAP, b.x + b.w) - Math.max(a.x - GAP, b.x);
        const overlapY = Math.min(a.y + a.h + GAP, b.y + b.h) - Math.max(a.y - GAP, b.y);
        if (overlapX <= 0 || overlapY <= 0) continue;
        if (overlapX < overlapY) {
          const push = overlapX / 2 + GAP;
          const side = a.x + a.w / 2 < b.x + b.w / 2 ? 1 : -1;
          a.x -= side * push;
          b.x += side * push;
        } else {
          const push = overlapY / 2 + GAP;
          const side = a.y + a.h / 2 < b.y + b.h / 2 ? 1 : -1;
          a.y -= side * push;
          b.y += side * push;
        }
        moved = true;
      }
    }
    if (!moved) return;
  }
}
