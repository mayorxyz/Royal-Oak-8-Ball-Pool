/**
 * Pure 3x3 orientation matrix helpers for visual 3D ball rolling.
 * Matrices are row-major 9-element number arrays representing proper SO(3) rotations.
 */

export function createIdentityMat3(): number[] {
  return [1, 0, 0, 0, 1, 0, 0, 0, 1];
}

/**
 * Deterministic uniform random 3D rotation matrix (Shoemake quaternion method)
 * so every racked ball begins at a distinct natural orientation.
 */
export function createRandomOrientation(seed: number): number[] {
  let a = (seed >>> 0) || 1;
  const nextRand = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const u1 = nextRand();
  const u2 = nextRand() * Math.PI * 2;
  const u3 = nextRand() * Math.PI * 2;

  const s1 = Math.sqrt(Math.max(0, 1 - u1));
  const s2 = Math.sqrt(Math.max(0, u1));

  const x = Math.sin(u2) * s1;
  const y = Math.cos(u2) * s1;
  const z = Math.sin(u3) * s2;
  const w = Math.cos(u3) * s2;

  const xx = x * x;
  const yy = y * y;
  const zz = z * z;
  const xy = x * y;
  const xz = x * z;
  const yz = y * z;
  const wx = w * x;
  const wy = w * y;
  const wz = w * z;

  return [
    1 - 2 * (yy + zz),
    2 * (xy - wz),
    2 * (xz + wy),
    2 * (xy + wz),
    1 - 2 * (xx + zz),
    2 * (yz - wx),
    2 * (xz - wy),
    2 * (yz + wx),
    1 - 2 * (xx + yy),
  ];
}

/**
 * Rotates a 3x3 orientation matrix `m` in place by a world-space axis (ux, uy, uz)
 * (must be unit length) and angle (radians): m = R(axis, angle) * m.
 */
export function rotateMat3AxisAngleInPlace(
  m: number[],
  ux: number,
  uy: number,
  uz: number,
  angle: number
): void {
  if (Math.abs(angle) < 1e-8) return;

  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;

  const r00 = c + ux * ux * t;
  const r01 = ux * uy * t - uz * s;
  const r02 = ux * uz * t + uy * s;

  const r10 = uy * ux * t + uz * s;
  const r11 = c + uy * uy * t;
  const r12 = uy * uz * t - ux * s;

  const r20 = uz * ux * t - uy * s;
  const r21 = uz * uy * t + ux * s;
  const r22 = c + uz * uz * t;

  const m0 = m[0], m1 = m[1], m2 = m[2];
  const m3 = m[3], m4 = m[4], m5 = m[5];
  const m6 = m[6], m7 = m[7], m8 = m[8];

  m[0] = r00 * m0 + r01 * m3 + r02 * m6;
  m[1] = r00 * m1 + r01 * m4 + r02 * m7;
  m[2] = r00 * m2 + r01 * m5 + r02 * m8;

  m[3] = r10 * m0 + r11 * m3 + r12 * m6;
  m[4] = r10 * m1 + r11 * m4 + r12 * m7;
  m[5] = r10 * m2 + r11 * m5 + r12 * m8;

  m[6] = r20 * m0 + r21 * m3 + r22 * m6;
  m[7] = r20 * m1 + r21 * m4 + r22 * m7;
  m[8] = r20 * m2 + r21 * m5 + r22 * m8;
}

/**
 * Re-orthonormalizes a 3x3 matrix in place via Gram-Schmidt so floating-point
 * rounding never introduces shear or scale drift over thousands of substeps.
 */
export function orthonormalizeMat3InPlace(m: number[]): void {
  // Row 0
  let x0 = m[0], y0 = m[1], z0 = m[2];
  const l0 = Math.hypot(x0, y0, z0) || 1;
  x0 /= l0;
  y0 /= l0;
  z0 /= l0;

  // Row 1 orthogonalized against Row 0
  let x1 = m[3], y1 = m[4], z1 = m[5];
  const dot01 = x0 * x1 + y0 * y1 + z0 * z1;
  x1 -= dot01 * x0;
  y1 -= dot01 * y0;
  z1 -= dot01 * z0;
  const l1 = Math.hypot(x1, y1, z1) || 1;
  x1 /= l1;
  y1 /= l1;
  z1 /= l1;

  // Row 2 = Row 0 x Row 1 (guarantees right-handed det = +1)
  const x2 = y0 * z1 - z0 * y1;
  const y2 = z0 * x1 - x0 * z1;
  const z2 = x0 * y1 - y0 * x1;

  m[0] = x0; m[1] = y0; m[2] = z0;
  m[3] = x1; m[4] = y1; m[5] = z1;
  m[6] = x2; m[7] = y2; m[8] = z2;
}
