// A port of the desktop game's MeshBuilder (mars-farming, src/mesh_builder.h): it collects triangles with a colour and a normal per
// vertex. One difference: three.js takes counter-clockwise triangles as front faces (Godot takes clockwise ones), so tri() orients
// each triangle counter-clockwise as seen from the side its normals point to. Callers never have to think about vertex order.

export type Vec3 = readonly [number, number, number];
export type Rgb = readonly [number, number, number];

export interface Vtx {
  p: Vec3;
  n: Vec3;
  c: Rgb;
}

export const v3 = (x: number, y: number, z: number): Vec3 => [x, y, z];
export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
export const neg = (a: Vec3): Vec3 => [-a[0], -a[1], -a[2]];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const length = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);

export function normalized(a: Vec3): Vec3 {
  const l = length(a);
  return l > 0 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0];
}

export const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export function mix(a: Rgb, b: Rgb, t: number): Rgb {
  const k = clamp01(t);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

export function smooth(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

const TAU = 6.28318530718;

// Two unit vectors perpendicular to `axis` and to each other.
function basisFor(axis: Vec3): [Vec3, Vec3] {
  const ref: Vec3 = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = normalized(cross(axis, ref));
  return [u, normalized(cross(axis, u))];
}

function sphereVtx(center: Vec3, radii: Vec3, v: number, a: number, top: Rgb, bottom: Rgb): Vtx {
  const sv = Math.sin(v);
  const cv = Math.cos(v);
  const unit: Vec3 = [sv * Math.cos(a), cv, sv * Math.sin(a)];
  return {
    p: [center[0] + unit[0] * radii[0], center[1] + unit[1] * radii[1], center[2] + unit[2] * radii[2]],
    n: normalized([unit[0] / radii[0], unit[1] / radii[1], unit[2] / radii[2]]),
    c: mix(top, bottom, 0.5 - 0.5 * cv),
  };
}

export class MeshBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly colors: number[] = [];

  // ---- the one primitive everything reduces to ------------------------------------------------
  tri(a: Vtx, b: Vtx, c: Vtx): void {
    const gn = cross(sub(b.p, a.p), sub(c.p, a.p));
    if (dot(gn, gn) < 1e-14) return; // degenerate
    if (dot(gn, add(add(a.n, b.n), c.n)) < 0) [b, c] = [c, b]; // clockwise from the normal side: flip
    for (const v of [a, b, c]) {
      this.positions.push(v.p[0], v.p[1], v.p[2]);
      this.normals.push(v.n[0], v.n[1], v.n[2]);
      this.colors.push(v.c[0], v.c[1], v.c[2]);
    }
  }

  // A quad a-b-c-d (in order around its edge) with a colour per corner and per-corner normals, for smooth, curved faces.
  quadSmooth(a: Vtx, b: Vtx, c: Vtx, d: Vtx): void {
    this.tri(a, b, c);
    this.tri(a, c, d);
  }

  // ---- shapes ---------------------------------------------------------------------------------

  // A frustum (cylinder when r0 == r1) from `base` along unit vector `axis`, with a colour at each end.
  frustum(base: Vec3, axis: Vec3, len: number, r0: number, r1: number, segs: number, c0: Rgb, c1: Rgb, cap0 = true, cap1 = true): void {
    const [u, w] = basisFor(axis);
    const slope = (r0 - r1) / (len > 1e-6 ? len : 1e-6); // how far the wall leans outward per metre
    const top = add(base, scale(axis, len));
    for (let i = 0; i < segs; i++) {
      const a0 = (TAU * i) / segs;
      const a1 = (TAU * (i + 1)) / segs;
      const d0 = add(scale(u, Math.cos(a0)), scale(w, Math.sin(a0)));
      const d1 = add(scale(u, Math.cos(a1)), scale(w, Math.sin(a1)));
      const n0 = normalized(add(d0, scale(axis, slope)));
      const n1 = normalized(add(d1, scale(axis, slope)));
      const b0: Vtx = { p: add(base, scale(d0, r0)), n: n0, c: c0 };
      const b1: Vtx = { p: add(base, scale(d1, r0)), n: n1, c: c0 };
      const t0: Vtx = { p: add(top, scale(d0, r1)), n: n0, c: c1 };
      const t1: Vtx = { p: add(top, scale(d1, r1)), n: n1, c: c1 };
      this.quadSmooth(b0, b1, t1, t0);
      if (cap0 && r0 > 1e-6) {
        const down = neg(axis);
        this.tri({ p: base, n: down, c: c0 }, { p: add(base, scale(d1, r0)), n: down, c: c0 }, { p: add(base, scale(d0, r0)), n: down, c: c0 });
      }
      if (cap1 && r1 > 1e-6) {
        this.tri({ p: top, n: axis, c: c1 }, { p: add(top, scale(d0, r1)), n: axis, c: c1 }, { p: add(top, scale(d1, r1)), n: axis, c: c1 });
      }
    }
  }

  // A rod between two points.
  rod(a: Vec3, b: Vec3, ra: number, rb: number, segs: number, ca: Rgb, cb: Rgb, caps = false): void {
    const d = sub(b, a);
    const len = length(d);
    if (len < 1e-6) return;
    this.frustum(a, scale(d, 1 / len), len, ra, rb, segs, ca, cb, caps, caps);
  }

  // An ellipsoid with a colour that blends from `bottom` to `top`.
  ellipsoid(center: Vec3, radii: Vec3, lon: number, lat: number, top: Rgb, bottom: Rgb): void {
    for (let j = 0; j < lat; j++) {
      const va = (Math.PI * j) / lat;
      const vb = (Math.PI * (j + 1)) / lat;
      for (let i = 0; i < lon; i++) {
        const a0 = (TAU * i) / lon;
        const a1 = (TAU * (i + 1)) / lon;
        const p00 = sphereVtx(center, radii, va, a0, top, bottom);
        const p01 = sphereVtx(center, radii, va, a1, top, bottom);
        const p10 = sphereVtx(center, radii, vb, a0, top, bottom);
        const p11 = sphereVtx(center, radii, vb, a1, top, bottom);
        this.tri(p00, p10, p11);
        if (j > 0) this.tri(p00, p11, p01);
      }
    }
  }

  // A leaf: a strip along a gentle curve, widest past the middle, folded along the midrib. Drawn single-sided (the material draws both
  // sides). `pitch` is the angle above horizontal in radians, `droop` bends the tip down.
  leaf(base: Vec3, yaw: number, pitch: number, len: number, width: number, droop: number, fold: number, c0: Rgb, c1: Rgb, segs = 5): void {
    const dir: Vec3 = [Math.cos(yaw), 0, Math.sin(yaw)];
    const side: Vec3 = [-Math.sin(yaw), 0, Math.cos(yaw)];
    const up: Vec3 = [0, 1, 0];
    const centerAt = (t: number): Vec3 => {
      const x = len * t * Math.cos(pitch);
      const y = len * (t * Math.sin(pitch) - 0.5 * droop * t * t);
      return add(add(base, scale(dir, x)), scale(up, y));
    };
    const halfWidth = (t: number): number => width * 0.5 * Math.sin(Math.PI * Math.pow(t, 1.3));

    const left: Vtx[] = [];
    const mid: Vtx[] = [];
    const right: Vtx[] = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const t2 = t + 0.01 < 1 ? t + 0.01 : 1;
      const tangent = normalized(sub(centerAt(t2), centerAt(t2 - 0.01)));
      let n = normalized(cross(side, tangent));
      if (n[1] < 0) n = neg(n);
      const p = centerAt(t);
      const w = halfWidth(t);
      const col = mix(c0, c1, t);
      const rib = mix(col, [1, 1, 1], 0.12);
      left.push({ p: add(sub(p, scale(side, w)), scale(up, fold * w)), n: normalized(sub(n, scale(side, fold))), c: col });
      mid.push({ p, n, c: rib });
      right.push({ p: add(add(p, scale(side, w)), scale(up, fold * w)), n: normalized(add(n, scale(side, fold))), c: col });
    }
    for (let i = 0; i < segs; i++) {
      this.quadSmooth(left[i], mid[i], mid[i + 1], left[i + 1]);
      this.quadSmooth(mid[i], right[i], right[i + 1], mid[i + 1]);
    }
  }

  // ---- result -----------------------------------------------------------------------------------
  triangleCount(): number {
    return this.positions.length / 9;
  }

  build(): { positions: Float32Array; normals: Float32Array; colors: Float32Array } {
    return {
      positions: new Float32Array(this.positions),
      normals: new Float32Array(this.normals),
      colors: new Float32Array(this.colors),
    };
  }
}
