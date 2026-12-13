import { DodecahedronGeometry, IcosahedronGeometry } from 'three';
import { Drawing, corners, wafer } from './machineGeometry.js';

const horizontalAxis = [0, 0, Math.PI / 2];

function polysilicon(d) {
  const chunks = [
    [-1.8, 0.43, 0.05, 0.7, 0], [-0.88, 0.63, -0.39, 0.96, 1],
    [0.23, 0.61, -0.51, 0.88, 2], [1.3, 0.57, 0.07, 0.83, 3],
    [-1.23, 0.31, 0.72, 0.52, 4], [-0.48, 0.48, 0.7, 0.74, 5],
    [0.52, 0.34, 0.69, 0.57, 6], [1.67, 0.26, 0.83, 0.43, 7],
    [0.95, 0.23, 1.09, 0.39, 8], [0.84, 0.49, -0.91, 0.73, 9],
    [-1.62, 0.27, -0.91, 0.46, 10], [-2.03, 0.22, 0.66, 0.37, 11],
    [-0.61, 0.29, 1.37, 0.38, 12], [1.76, 0.29, -0.66, 0.46, 13],
    [-0.02, 0.46, -1.19, 0.7, 14],
  ];
  for (const [x, y, z, radius, index] of chunks) {
    const fragment = index % 2 ? new IcosahedronGeometry(radius, 0) : new DodecahedronGeometry(radius, 0);
    fragment.scale(1.15, 0.87, 0.94);
    d.add(fragment, [x, y, z], index % 3 ? 'silicon' : 'crystal', [index * 0.37, index * 0.47, index * 0.29]);
  }
}

function ingot(d) {
  d.cylinder([-0.19, 0.92, 0], 0.92, 3.5, 'silicon', horizontalAxis, 0.92, 64);
  d.cylinder([-2.21, 0.92, 0], 0.92, 0.56, 'crystal', horizontalAxis, 0.2);
  d.cylinder([1.7, 0.92, 0], 0.63, 0.31, 'silicon', horizontalAxis, 0.92);
  d.cylinder([-2.48, 0.92, 0], 0.2, 0.28, 'dark', horizontalAxis);
  d.cylinder([1.863, 0.92, 0], 0.55, 0.035, 'crystal', horizontalAxis);
  for (const x of [-1.88, -1.7, 1.26, 1.47]) d.ring([x, 0.92, 0], 0.92, 0.012, 'rail', [0, Math.PI / 2, 0]);
  for (const angle of [0.29, 1.17, 2.27, 3.16, 4.1, 5.21]) {
    const y = 0.92 + 0.923 * Math.sin(angle);
    const z = 0.923 * Math.cos(angle);
    d.rod([-1.87, y, z], [1.49, y, z], 0.008, 'steel');
  }
}

function cleanWafer(d) {
  const slices = [
    [-0.64, 0.07, 0.39], [-0.48, 0.17, 0.24], [-0.32, 0.27, 0.09],
    [-0.16, 0.37, -0.06], [0, 0.47, -0.21],
  ];
  for (const [x, y, z] of slices) wafer(d, x, y, z, 1.67, 'crystal');
  d.ring([0, 0.503, -0.21], 1.59, 0.009, 'wafer');
}

const phases = {
  oxidation: { top: 'oxide', layers: ['oxide'] },
  deposition: { top: 'oxide', layers: ['oxide', 'gold', 'die'] },
  coat: { top: 'resist', layers: ['oxide', 'die', 'resist'] },
  lithography: { top: 'resist', layers: ['oxide', 'die'], stripes: 'resist' },
  etch: { top: 'die', layers: ['oxide'], stripes: 'die', stripeTop: 'resist' },
  strip: { top: 'oxide', layers: ['oxide'], stripes: 'die' },
  implant: { top: 'die', layers: ['oxide'], stripes: 'die', implants: true },
  anneal: { top: 'wafer', layers: ['oxide'], stripes: 'die', implants: true, activated: true },
  clean: { top: 'oxide', layers: ['oxide', 'die'], stripes: 'oxide' },
  cmp: { top: 'crystal', layers: ['oxide', 'die', 'crystal'], stripes: 'gold', planar: true },
  metal: { top: 'gold', layers: ['oxide', 'die'], stripes: 'copper', wires: true },
};

function patternedWafer(d, stage) {
  const phase = phases[stage];
  const patterned = Boolean(phase.stripes);
  wafer(d, -0.93, 0.17, 0.16, 1.49, 'silicon');
  wafer(d, -0.93, 0.224, 0.16, 1.46, phase.top, patterned);
  if (stage === 'metal') {
    for (let row = -3; row <= 3; row++) {
      for (let col = -3; col <= 3; col++) {
        if (Math.hypot(row, col) >= 3.65) continue;
        for (let trace = -1; trace <= 1; trace++) {
          d.box([-0.93 + row * 0.351, 0.271, 0.16 + col * 0.351 + trace * 0.059], [0.25, 0.012, 0.027], 'copper', 0.003);
        }
      }
    }
  }

  const x = 1.56;
  const z = -0.21;
  d.box([x, 0.19, z], [1.75, 0.52, 1.84], 'silicon', 0.036);
  let top = 0.45;
  for (const metal of phase.layers) {
    d.box([x, top + 0.052, z], [1.75, 0.107, 1.84], metal, 0.009);
    top += 0.106;
  }
  if (!patterned) return;

  for (const offset of [-0.64, -0.32, 0, 0.32, 0.64]) {
    const extension = Math.abs(offset) === 0.64 ? 1.29 : 1.81;
    const height = phase.planar ? 0.039 : 0.135;
    d.box([x + offset, top + height / 2, z], [0.169, height, extension], phase.stripes, 0.012);
    if (phase.stripeTop) {
      d.box([x + offset, top + 0.18, z], [0.158, 0.07, extension], phase.stripeTop, 0.009);
    }
  }
  if (phase.implants) {
    for (const offset of [-0.48, -0.16, 0.16, 0.48]) {
      if (phase.activated) {
        d.box([x + offset, top - 0.01, z + 0.25], [0.1, 0.044, 1.31], 'rose', 0.014);
      } else {
        for (let i = 0; i < 9; i++) d.sphere([x + offset, top + 0.026, z - 0.69 + i * 0.169], 0.037, 'amber');
      }
    }
  }
  if (phase.wires) {
    for (const offset of [-0.68, -0.34, 0, 0.34, 0.68]) {
      d.cylinder([x - 0.31, top + 0.2, z + offset], 0.053, 0.18, 'gold');
      d.cylinder([x + 0.35, top + 0.2, z + offset], 0.053, 0.18, 'gold');
      d.box([x, top + 0.313, z + offset], [1.67, 0.075, 0.113], 'gold', 0.017);
    }
  }
}

function waferMap(d, tested) {
  wafer(d, 0, 0.18, 0, 2.05, 'silicon');
  wafer(d, 0, 0.238, 0, 2.023, 'black');
  const cell = 0.264;
  const alerts = new Set(['-5,2', '-3,-4', '-3,-3', '1,2', '1,3', '2,3', '5,-1', '4,4']);
  for (let row = -7; row <= 7; row++) {
    for (let col = -7; col <= 7; col++) {
      if (Math.hypot(row, col) > 7.1) continue;
      const alert = alerts.has([row, col].join(','));
      const color = tested ? (alert ? 'rose' : 'teal') : (row + col) % 2 ? 'die' : 'oxide';
      d.box([row * cell, 0.285, col * cell], [cell - 0.038, 0.042, cell - 0.038], color, 0.005);
      if (alert && !tested) d.sphere([row * cell, 0.328, col * cell], 0.042, 'amber', [1, 0.5, 1]);
    }
  }
}

function dicedWafer(d) {
  d.ring([0, 0.125, 0], 2.12, 0.13, 'rail');
  d.ring([0, 0.138, 0], 2.12, 0.032, 'gold');
  for (const [x, z] of [[-2.13, 0], [2.13, 0], [0, -2.13], [0, 2.13]]) {
    d.box([x, 0.1, z], [0.27, 0.135, 0.27], 'rail');
  }
  wafer(d, 0, 0.113, 0, 1.997, 'water');
  const pitch = 0.39;
  for (let row = -4; row <= 4; row++) {
    for (let col = -4; col <= 4; col++) {
      if (Math.hypot(row, col) > 4.75 || (row === 2 && col > 2)) continue;
      d.box([row * pitch, 0.209, col * pitch], [0.324, 0.126, 0.324], 'silicon', 0.011);
      d.box([row * pitch, 0.279, col * pitch], [0.295, 0.028, 0.295], 'die', 0.006);
      d.box([row * pitch, 0.298, col * pitch], [0.21, 0.01, 0.183], 'teal', 0.005);
    }
  }
}

function stackedDie(d) {
  d.box([0, 0.16, 0], [3.58, 0.36, 3.05], 'teal', 0.06);
  d.box([0, 0.373, 0], [3.29, 0.16, 2.75], 'gold', 0.033);
  d.box([0, 0.492, 0], [3.29, 0.093, 2.75], 'oxide', 0.022);
  for (let column = -5; column <= 5; column++) {
    for (const z of [-1.07, 1.07]) d.sphere([column * 0.253, 0.583, z], 0.073, 'gold', [1, 0.68, 1]);
  }
  for (const [x, y, z, width, material] of [
    [0, 0.65, -0.08, 2.34, 'silicon'],
    [-0.08, 0.86, -0.19, 2.06, 'die'],
    [-0.2, 1.06, -0.32, 1.72, 'wafer'],
  ]) {
    d.box([x, y, z], [width, 0.15, width * 0.77], material, 0.028);
    d.box([x, y + 0.081, z], [width - 0.08, 0.04, width * 0.77 - 0.08], 'oxide', 0.012);
    for (let index = -3; index <= 3; index++) {
      d.box([x + index * 0.19, y + 0.115, z], [0.086, 0.025, width * 0.64], 'gold', 0.006);
    }
  }
}

function pinGrid(d, x, y, z, width) {
  for (let row = -4; row <= 4; row++) {
    for (let col = -4; col <= 4; col++) {
      if (Math.abs(row) < 2 && Math.abs(col) < 2) continue;
      d.sphere([x + row * width * 0.102, y, z + col * width * 0.102], width * 0.036, 'rail', [1, 0.76, 1]);
    }
  }
}

function chip(d, x, z, width, uncovered = false, upsideDown = false) {
  const surface = upsideDown ? 0.53 : 0.17;
  if (!uncovered) {
    d.box([x, upsideDown ? 0.24 : 0.44, z], [width * 0.91, 0.37, width * 0.91], 'black', 0.064);
    if (!upsideDown) {
      d.box([x, 0.636, z], [width * 0.83, 0.035, width * 0.83], 'dark', 0.025);
      d.box([x, 0.66, z], [width * 0.34, 0.013, width * 0.34], 'steel', 0.006);
      d.cylinder([x - width * 0.34, 0.66, z + width * 0.34], width * 0.033, 0.019, 'rail');
    }
  }
  d.box([x, surface, z], [width, 0.195, width], 'teal', 0.04);
  pinGrid(d, x, surface + (upsideDown ? 0.136 : -0.13), z, width);
  if (!uncovered) return;

  d.box([x, surface + 0.14, z], [width * 0.81, 0.094, width * 0.81], 'black', 0.031);
  d.box([x, surface + 0.25, z], [width * 0.47, 0.17, width * 0.47], 'die', 0.026);
  corners(width * 0.59, width * 0.59, (u, v) => d.cylinder([u, surface + 0.21, v], 0.052, 0.052, 'gold'), x, z);
  for (const side of [-1, 1]) {
    for (let index = -3; index <= 3; index++) {
      const u = x + index * width * 0.054;
      d.pipe([
        [u, surface + 0.335, z + side * width * 0.2], [u, surface + 0.43, z + side * width * 0.27],
        [u, surface + 0.27, z + side * width * 0.35], [u, surface + 0.19, z + side * width * 0.38],
      ], width * 0.008, 'gold');
    }
  }
}

function pack(d) {
  chip(d, -0.99, 0.21, 2.08);
  chip(d, 1.31, -0.68, 1.87, true);
}

function finishedChips(d) {
  chip(d, -1.23, 0.3, 1.82);
  chip(d, 0.86, 0.7, 1.49, false, true);
  chip(d, 0.89, -1.22, 1.54);
}

const outputs = {
  silicon: polysilicon,
  crystal: ingot,
  wafer: cleanWafer,
  inspect: drawing => waferMap(drawing, false),
  probe: drawing => waferMap(drawing, true),
  dice: dicedWafer,
  bond: stackedDie,
  package: pack,
  test: finishedChips,
};

export function makeProduct(stage) {
  const drawing = new Drawing();
  if (outputs[stage]) outputs[stage](drawing);
  else patternedWafer(drawing, stage);
  return drawing.finish();
}
