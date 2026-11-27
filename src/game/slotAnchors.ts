// What the floating slot buttons and the 3D scene share. The buttons are ordinary page elements above the canvas: the page registers
// them here, the plants report how tall they are, and every frame the scene moves each button above its plant.

export const slotKey = (bed: number, slot: number): string => `${bed}-${slot}`;

export class SlotAnchors {
  readonly elements = new Map<string, HTMLElement>();
  readonly plantHeights = new Map<string, number>();
  private readonly refs = new Map<string, (element: HTMLElement | null) => void>();

  // one stable ref per slot, so React does not take the element away and give it back on every redraw
  ref(key: string): (element: HTMLElement | null) => void {
    let ref = this.refs.get(key);
    if (!ref) {
      ref = (element) => {
        if (element) this.elements.set(key, element);
        else this.elements.delete(key);
      };
      this.refs.set(key, ref);
    }
    return ref;
  }
}
