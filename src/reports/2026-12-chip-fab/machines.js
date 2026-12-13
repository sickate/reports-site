import { Drawing, boltRow, chamber, chassis, consoleTower, corners, display, panel, plate, spindle, vent, wafer } from './machineGeometry.js';

const sideways = [0, 0, Math.PI / 2];
const front = [Math.PI / 2, 0, 0];
const mirror = (d, x, y, z, radius, tilt) => {
  d.cylinder([x, y, z], radius, 0.17, 'gold', tilt);
  d.cylinder([x, y + 0.058, z], radius * 0.84, 0.17, 'glass', tilt);
  d.ring([x, y + 0.06, z], radius * 0.88, 0.032, 'rail', tilt);
};

const lithography = [
  d => {
    chassis(d, 7.15, 4.65);
    consoleTower(d, -2.66, -1.58, 2.22);
    panel(d, -2.55, 1.17, 1.68, 0.98, 0.62, 'trim');
    display(d, -2.55, 1.23, 1.8, 0.65);
    for (const x of [-2.1, -1.77, 1.9, 2.24]) {
      d.box([x, 1.03, -0.5], [0.105, 0.15, 3.36], 'dark');
      d.box([x, 1.12, -0.5], [0.053, 0.06, 3.36], 'rail');
    }
    for (const x of [-1.88, 1.68, 2.9]) {
      d.pipe([[x, 0.45, 2.34], [x, 0.93, 2.38], [x, 1.2, 2.25], [x, 1.2, 1.88]], 0.043, 'copper');
    }
    for (const z of [-1.55, 1.55]) {
      d.box([2.81, 1.22, z], [0.84, 0.45, 0.53], 'trim');
      vent(d, 2.81, 1.24, z + 0.27);
    }
  },
  d => {
    d.box([-0.18, 1.24, 0.36], [3.3, 0.24, 2.43], 'dark', 0.075);
    d.box([-0.18, 1.39, 0.36], [2.94, 0.15, 2.12], 'steel', 0.055);
    for (const x of [-1.47, 1.11]) {
      d.box([x, 1.43, 0.36], [0.105, 0.14, 1.84], 'gold');
      d.box([x, 1.48, 0.36], [0.043, 0.07, 1.78], 'rail');
    }
    plate(d, 1.52, 0.97, 'dark', -0.18, 0.43, 0.18);
    wafer(d, -0.18, 1.65, 0.43, 0.8, 'wafer', true);
    d.box([-0.18, 1.45, 1.61], [1.82, 0.24, 0.23], 'ivory');
    for (const x of [-0.8, 0, 0.8]) d.box([x, 1.48, 1.74], [0.087, 0.073, 0.022], 'light');
  },
  d => {
    const x = -0.3;
    const z = 0.35;
    d.cylinder([x, 1.82, z], 0.53, 0.24, 'rail', undefined, 0.65);
    d.cylinder([x, 2.19, z], 0.69, 0.57, 'ivory', undefined, 1.06);
    d.cylinder([x, 2.68, z], 1.05, 0.47, 'ivory', undefined, 1.17);
    // A cutaway leaves the projection mirrors visible through the front.
    d.box([x, 2.69, 0.7], [1.36, 0.82, 1.21], 'dark', 0.16);
    for (const side of [-1, 1]) {
      d.box([x + side * 0.97, 2.52, 0.52], [0.29, 0.82, 0.9], 'trim', 0.085);
      d.pipe([[x + side * 0.81, 1.95, 0.47], [x + side * 0.93, 2.22, 0.77], [x + side * 0.99, 2.57, 0.8], [x + side * 0.94, 2.92, 0.57]], 0.048, 'copper');
    }
    mirror(d, x - 0.32, 2.55, 1.23, 0.31, [0.91, 0, 0.47]);
    mirror(d, x + 0.23, 2.76, 1.3, 0.3, [1.1, 0, -0.34]);
    mirror(d, x - 0.04, 2.88, 1.22, 0.22, [0.85, 0, 0.02]);
    d.ring([x, 2.95, z], 1.07, 0.039, 'gold');
    boltRow(d, 2.91, 1.05, 'rail', 14, x, z);
  },
  (d, detailed) => {
    d.box([-0.44, 3.17, 0.02], [2.96, 0.34, 2.12], 'dark', 0.07);
    for (const z of [-0.74, 0.73]) {
      d.box([-0.44, 3.36, z], [2.68, 0.15, 0.23], 'steel');
      d.box([-0.44, 3.45, z], [2.68, 0.071, 0.078], 'rail');
    }
    d.box([-0.45, 3.36, 0], [1.37, 0.26, 1.14], 'ivory');
    if (!detailed) {
      d.box([-0.45, 3.51, 0], [0.83, 0.084, 0.83], 'gold');
      d.box([-0.45, 3.56, 0], [0.64, 0.053, 0.64], 'glass');
      for (let i = 0; i < 5; i++) d.box([-0.66 + i * 0.105, 3.597, 0], [0.012, 0.014, 0.5], 'rail', 0.002);
    }
    for (const x of [-1.76, 0.88]) {
      d.box([x, 3.24, 0.95], [0.19, 0.23, 0.29], 'ivory');
      d.box([x, 3.25, 1.105], [0.067, 0.054, 0.026], 'amber');
    }
  },
  d => {
    d.box([-0.1, 3.87, -0.43], [4.28, 0.43, 1.61], 'ivory', 0.12);
    d.box([-1.47, 3.68, -0.43], [1.3, 0.48, 1.58], 'ivory', 0.11);
    d.box([1.77, 3.75, -0.43], [0.9, 0.83, 1.59], 'trim', 0.1);
    d.box([-0.04, 3.92, 0.39], [2.96, 0.32, 0.12], 'black', 0.048);
    d.box([-0.05, 4.11, -0.42], [3.84, 0.094, 1.38], 'rail');
    d.box([0.5, 4.27, -0.41], [1.75, 0.21, 1.2], 'ivory');
    vent(d, 0.52, 4.24, 0.24, 10);
    for (const x of [-1.28, -0.6, 0.08, 0.76, 1.4]) {
      d.box([x, 3.92, 0.463], [0.42, 0.16, 0.045], 'teal');
      d.box([x, 3.988, 0.498], [0.26, 0.018, 0.028], 'light');
    }
    for (const z of [-0.92, -0.58, -0.24]) {
      d.pipe([[1.98, 3.96, z], [2.4, 3.91, z], [2.59, 3.63, z], [2.59, 3.28, z], [2.76, 3.08, z]], 0.067, 'copper');
    }
    d.box([2.82, 2.66, -0.56], [0.93, 0.88, 1.48], 'ivory', 0.092);
    d.box([2.82, 2.61, 0.202], [0.7, 0.61, 0.08], 'dark');
    vent(d, 2.82, 2.61, 0.252, 6);
    d.box([2.82, 2.35, 0.26], [0.41, 0.024, 0.029], 'light');
    d.pipe([[-1.9, 4.09, -0.91], [-1.97, 4.25, -0.74], [-1.97, 4.23, -0.12], [-1.9, 4.09, 0.03]], 0.047, 'copper');
  },
];

const silicon = [
  d => { chassis(d, 5.8, 4.45); chamber(d, 1.29, 1.66, 0.63); consoleTower(d, -2.25, -1.45, 1.8, 0.99); },
  d => {
    plate(d, 1.71, 1.46, 'steel');
    for (const r of [0.35, 0.7, 1.05]) d.ring([0, 1.81, 0], r, 0.033, 'copper');
    boltRow(d, 1.82, 0.89, 'teal', 14);
  },
  d => {
    for (const x of [-0.84, -0.35, 0.35, 0.84]) {
      for (const z of [-0.61, 0.61]) {
        d.cylinder([x, 1.91, z], 0.15, 0.27, 'ceramic');
        d.cylinder([x, 2.06, z], 0.11, 0.12, 'gold');
      }
    }
  },
  d => {
    for (const x of [-0.84, -0.35, 0.35, 0.84]) {
      d.pipe([[x, 2.1, -0.61], [x, 3.11, -0.61], [x, 3.34, -0.32], [x, 3.34, 0.32], [x, 3.11, 0.61], [x, 2.1, 0.61]], 0.078, 'rail');
    }
  },
  d => {
    d.cylinder([0, 2.86, -0.13], 1.57, 2.24, 'ivory', undefined, 1.48);
    d.sphere([0, 3.95, -0.13], 1.48, 'ivory', [1, 0.28, 1]);
    d.ring([0, 1.8, -0.13], 1.54, 0.069, 'rail');
    d.ring([0, 3.96, -0.13], 1.47, 0.055, 'copper');
    d.cylinder([0, 4.38, -0.13], 0.45, 0.34, 'dark');
    display(d, 0.3, 2.99, 1.43, 0.66);
    for (const x of [-1.27, 1.27]) d.pipe([[x, 1.82, 0.52], [x, 2.59, 0.93], [x, 3.57, 0.73], [x, 3.79, 0.34]], 0.065, 'copper');
  },
];

const crystal = [
  d => { chassis(d, 5.9, 4.65); spindle(d, 0, 1.23, 0.14, 0.61, null, 'dark', 0.52); consoleTower(d, -2.2, -1.2, 2.64); },
  d => {
    d.cylinder([0, 1.66, 0.14], 0.75, 0.56, 'black', undefined, 1.14);
    d.ring([0, 1.96, 0.14], 1.09, 0.076, 'dark');
    boltRow(d, 2, 0.96, 'rail', 10, 0, 0.14);
  },
  d => {
    d.cylinder([0, 1.94, 0.14], 0.8, 0.57, 'ceramic', undefined, 1.0);
    d.cylinder([0, 2.24, 0.14], 0.92, 0.053, 'amber');
    d.ring([0, 2.24, 0.14], 0.96, 0.053, 'ceramic');
    d.ring([0, 2.27, 0.14], 0.7, 0.019, 'gold');
  },
  d => {
    for (let i = 0; i < 20; i++) {
      const a = i * Math.PI / 10;
      d.box([1.29 * Math.cos(a), 2.39, 0.14 + 1.29 * Math.sin(a)], [0.285, 1.34, 0.17], i % 2 ? 'dark' : 'black', 0.028, [0, Math.PI / 2 - a, 0]);
    }
    d.ring([0, 3.05, 0.14], 1.29, 0.082, 'gold');
    d.ring([0, 1.77, 0.14], 1.29, 0.084, 'steel');
    for (const x of [-1.53, 1.53]) d.pipe([[x, 1.31, 0.8], [x, 1.79, 0.86], [x, 2.17, 0.67]], 0.074, 'copper');
  },
  d => {
    d.box([0, 3.76, -0.79], [3.72, 0.43, 1.39], 'ivory', 0.089);
    d.box([1.66, 2.36, -1.08], [0.48, 2.55, 0.52], 'ivory');
    d.box([-1.66, 2.36, -1.08], [0.48, 2.55, 0.52], 'ivory');
    spindle(d, 0, 3.61, 0.14, 0.49, null, 'dark', 0.56);
    d.cylinder([0, 3.0, 0.14], 0.19, 0.71, 'rail', undefined, 0.13);
    d.cylinder([0, 2.66, 0.14], 0.32, 0.52, 'steel', undefined, 0.12);
    display(d, 0, 3.78, -0.071);
  },
];

const waferCut = [
  d => { chassis(d, 6.55, 4.35); consoleTower(d, -2.52, -1.49, 1.75); },
  d => {
    for (const x of [-1.49, 1.49]) {
      d.box([x, 1.22, 0], [0.65, 0.4, 2.9], 'ivory');
      spindle(d, x, 1.61, 0.15, 0.34, 'z', 'dark', 2.6);
      for (let j = 0; j < 12; j++) d.ring([x, 1.61, -0.99 + j * 0.2], 0.34, 0.016, 'rail', front);
    }
  },
  d => {
    for (let j = 0; j < 21; j++) d.rod([-1.49, 1.96, -1.06 + j * 0.12], [1.49, 1.96, -1.06 + j * 0.12], 0.011, j % 4 ? 'rail' : 'gold');
  },
  d => {
    d.box([0, 2.64, 0.13], [1.39, 0.28, 2.6], 'black');
    spindle(d, 0, 2.23, 0.14, 0.52, 'z', 'steel', 1.77);
    for (let j = 0; j < 8; j++) d.ring([0, 2.23, 0.25 + j * 0.09], 0.52, 0.007, 'rail', front);
  },
  d => {
    d.box([0.86, 3.18, -1.35], [3.29, 0.5, 0.81], 'ivory', 0.076);
    d.box([2.28, 2.1, -1.35], [0.63, 2.15, 0.74], 'ivory');
    d.box([0, 3.11, -0.29], [1.53, 0.39, 1.61], 'trim');
    spindle(d, 0, 2.91, 0.14, 0.24, null, 'dark', 0.43);
    display(d, 1.6, 3.19, -0.9);
  },
];

const oxidation = [
  d => {
    chassis(d, 7, 4.0);
    d.box([-0.7, 1.93, -0.43], [3.82, 1.67, 2.08], 'ivory', 0.15);
    d.cylinder([1.23, 1.98, -0.43], 0.82, 0.12, 'dark', sideways);
    for (const x of [-2.01, -1.23, -0.45, 0.33]) vent(d, x, 1.68, 0.63, 5);
    d.box([1.96, 1.17, -0.43], [2.02, 0.23, 1.37], 'steel');
  },
  d => {
    d.cylinder([0.1, 1.98, -0.43], 0.51, 3.21, 'glass', sideways);
    for (const x of [-1.47, 1.67]) d.cylinder([x, 1.98, -0.43], 0.55, 0.087, 'ceramic', sideways);
  },
  d => {
    d.box([0.61, 1.69, -0.44], [2.6, 0.16, 0.51], 'ceramic');
    for (const z of [-0.67, -0.23]) d.rod([-0.69, 1.76, z], [1.91, 1.76, z], 0.054, 'rail');
  },
  d => {
    for (let i = 0; i < 13; i++) {
      d.cylinder([-0.65 + i * 0.165, 2.04, -0.44], 0.34, 0.054, i % 3 ? 'wafer' : 'oxide', sideways);
    }
    d.box([0.33, 1.84, -0.44], [2.33, 0.098, 0.28], 'ceramic');
  },
  d => {
    d.cylinder([2.23, 1.98, -0.43], 0.67, 0.3, 'ivory', sideways);
    d.cylinder([2.43, 1.98, -0.43], 0.51, 0.18, 'rail', sideways);
    d.cylinder([2.57, 1.98, -0.43], 0.22, 0.21, 'teal', sideways);
    for (const z of [-0.64, -0.33, -0.04]) d.pipe([[2.49, 2.01, z], [2.8, 2.01, z], [3.09, 1.77, z], [3.09, 1.21, z]], 0.052, 'copper');
    display(d, 2.2, 2.34, 0.255, 0.42);
  },
];

const shower = (d, y, radius) => {
  plate(d, y, radius, 'rail');
  for (const [r, n] of [[0.32, 8], [0.58, 12], [0.83, 16]]) {
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n;
      d.cylinder([Math.cos(a) * r * radius, y + 0.09, Math.sin(a) * r * radius], 0.026, 0.022, 'black', undefined, 0.026, 8);
    }
  }
};

const deposition = [
  d => { chassis(d, 5.8, 4.5); chamber(d, 1.37, 1.36, 0.7); consoleTower(d, -2.15, -1.39, 2.09); },
  d => { plate(d, 1.79, 1.02, 'dark'); wafer(d, 0, 1.91, 0, 0.86); },
  d => { d.ring([0, 1.98, 0], 1.06, 0.115, 'ceramic'); d.ring([0, 1.97, 0], 1.21, 0.035, 'copper'); },
  d => { shower(d, 2.28, 1.24); d.cylinder([0, 2.43, 0], 0.39, 0.2, 'steel'); },
  d => {
    d.cylinder([0, 2.66, 0], 1.48, 0.51, 'ivory', undefined, 1.33);
    plate(d, 2.95, 0.65, 'teal');
    for (const x of [-0.47, 0, 0.47]) d.pipe([[x, 3.02, 0], [x, 3.33, 0], [x, 3.35, -0.57], [x, 2.85, -1.38]], 0.063, 'copper');
    display(d, 0, 2.62, 1.45);
  },
];

const nozzle = (d, x, y, z, targetZ, metal = 'copper') => {
  d.cylinder([x, y - 0.13, targetZ], 0.11, 0.29, 'rail', undefined, 0.16);
  d.cylinder([x, y - 0.29, targetZ], 0.074, 0.12, metal);
  d.pipe([[x, y + 0.08, targetZ], [x, y + 0.31, targetZ], [x, y + 0.43, z], [x, y + 0.22, z]], 0.049, metal);
};

const coat = [
  d => { chassis(d, 6.1, 4.25); chamber(d, 1.27, 1.22, 0.59); consoleTower(d, -2.18, -1.18, 1.99); },
  d => { plate(d, 1.66, 0.82, 'teal'); wafer(d, 0, 1.8, 0, 0.76); },
  d => { d.box([0.94, 1.88, -0.79], [0.35, 0.38, 0.45], 'black'); nozzle(d, 0.77, 2.16, -0.86, -0.28); },
  d => { d.box([-0.21, 2.2, -0.82], [0.38, 0.32, 0.54], 'dark'); nozzle(d, -0.13, 2.36, -0.78, 0.19, 'teal'); },
  d => {
    d.box([1.79, 1.88, -0.84], [0.67, 1.74, 0.89], 'ivory');
    d.box([0.92, 2.8, -0.84], [2.26, 0.25, 0.45], 'ivory');
    d.box([0.08, 2.78, -0.56], [0.32, 0.25, 0.67], 'rail');
    d.pipe([[1.97, 1.36, -0.5], [2.05, 2.55, -0.43], [1.62, 2.98, -0.44], [0.25, 2.99, -0.37]], 0.066, 'copper');
  },
];

const etch = [
  d => { chassis(d, 5.85, 4.45); chamber(d, 1.37, 1.4, 0.61); consoleTower(d, -2.24, -1.45, 2.05, 0.96); },
  d => { plate(d, 1.77, 0.96, 'oxide'); wafer(d, 0, 1.89, 0, 0.81, 'wafer', true); },
  d => { d.ring([0, 1.93, 0], 1.03, 0.12, 'ceramic'); boltRow(d, 2.06, 1.04, 'gold'); },
  d => { shower(d, 2.12, 1.25); d.ring([0, 2.24, 0], 1.21, 0.059, 'dark'); },
  d => {
    d.cylinder([0, 2.43, 0], 1.35, 0.28, 'ceramic');
    for (const r of [0.35, 0.53, 0.71, 0.89, 1.07]) d.ring([0, 2.62, 0], r, 0.047, 'copper');
    d.box([0, 2.87, -0.89], [0.93, 0.53, 0.66], 'ivory');
    for (const x of [-0.24, 0.24]) d.pipe([[x, 2.62, 0.12], [x, 2.83, -0.12], [x, 2.95, -0.44]], 0.052, 'gold');
    for (const x of [-1.18, 1.18]) d.box([x, 2.42, 0.48], [0.17, 0.39, 0.58], 'steel');
  },
];

const strip = [
  d => { chassis(d, 5.65, 4.22); chamber(d, 1.31, 1.36, 0.63); consoleTower(d, -2.05, -1.23, 1.8); },
  d => { plate(d, 1.72, 1.05, 'dark'); wafer(d, 0, 1.86, 0, 0.91, 'oxide', true); d.ring([0, 1.89, 0], 0.97, 0.04, 'amber'); },
  d => { shower(d, 2.04, 1.2); d.ring([0, 2.18, 0], 1.16, 0.052, 'ceramic'); },
  d => {
    d.cylinder([0, 2.36, 0], 1.32, 0.31, 'ivory', undefined, 1.13);
    spindle(d, 0, 2.84, 0, 0.37, null, 'teal', 0.68);
    for (const y of [2.62, 2.78, 2.94, 3.1]) d.ring([0, y, 0], 0.37, 0.044, 'copper');
    display(d, 0, 2.37, 1.26);
  },
  d => {
    d.box([0, 3.28, -0.18], [1.14, 0.29, 0.72], 'rail');
    for (const x of [-0.32, 0, 0.32]) {
      d.cylinder([x, 3.45, -0.2], 0.096, 0.25, 'gold');
      d.pipe([[x, 3.53, -0.2], [x, 3.69, -0.39], [x, 3.63, -0.72], [x, 3.42, -0.89]], 0.053, 'copper');
    }
  },
];

const implant = [
  d => {
    chassis(d, 7.16, 4.25);
    chamber(d, 1.32, 0.92, 0.55, 2.35, 0.28); consoleTower(d, 2.47, -1.29, 2.54);
    for (const x of [-2.45, -0.58, 0.96]) d.box([x, 1.39, -0.45], [0.62, 0.82, 0.89], 'steel');
  },
  d => {
    d.box([2.31, 1.74, 0.28], [1.46, 0.21, 1.48], 'dark');
    plate(d, 1.92, 0.67, 'rail', 2.31, 0.28);
    wafer(d, 2.31, 2.03, 0.28, 0.59, 'oxide', true);
  },
  d => {
    spindle(d, 1.08, 2.05, -0.43, 0.34, 'x', 'steel', 1.6);
    for (const x of [0.51, 0.93, 1.35, 1.72]) d.ring([x, 2.05, -0.43], 0.34, 0.033, 'copper', sideways);
    d.box([1.81, 2.08, -0.42], [0.59, 0.9, 0.88], 'ivory');
  },
  d => {
    d.box([-0.64, 2.19, -0.42], [1.79, 1.33, 1.58], 'ivory', 0.15);
    d.cylinder([-0.64, 2.18, 0.4], 0.53, 0.14, 'dark', front);
    d.ring([-0.64, 2.18, 0.51], 0.46, 0.071, 'copper', front);
    d.cylinder([-0.64, 2.18, 0.48], 0.34, 0.08, 'teal', front);
    vent(d, -0.66, 2.2, 0.53, 5);
  },
  d => {
    spindle(d, -2.31, 2.08, -0.44, 0.45, 'x', 'dark', 1.24);
    d.box([-2.56, 2.91, -0.45], [1.53, 0.52, 1.16], 'ivory');
    display(d, -2.59, 2.9, 0.15, 0.65);
    for (const z of [-0.76, -0.46, -0.16]) d.pipe([[-2.97, 2.04, z], [-3.18, 2.28, z], [-3.13, 2.6, z], [-2.91, 2.66, z]], 0.055, 'copper');
  },
];

const anneal = [
  d => { chassis(d, 5.85, 4.3); chamber(d, 1.37, 1.38, 0.7); consoleTower(d, -2.23, -1.36, 1.89); },
  d => { d.ring([0, 1.82, 0], 1.03, 0.134, 'ceramic'); wafer(d, 0, 1.86, 0, 0.89, 'wafer', true); },
  d => { d.cylinder([0, 2.05, 0], 1.19, 0.13, 'glass'); d.ring([0, 2.09, 0], 1.15, 0.067, 'rail'); },
  d => {
    d.cylinder([0, 2.3, 0], 1.2, 0.23, 'dark');
    for (let j = -4; j <= 4; j++) {
      const z = j * 0.2;
      const x = Math.sqrt(1.07 ** 2 - z ** 2);
      d.rod([-x, 2.46, z], [x, 2.46, z], 0.041, 'amber');
    }
  },
  d => {
    d.cylinder([0, 2.74, 0], 1.38, 0.53, 'ivory', undefined, 1.18);
    d.ring([0, 2.52, 0], 1.33, 0.054, 'copper');
    d.box([0, 3.08, -0.33], [1.24, 0.25, 0.86], 'steel');
    for (const x of [-0.43, 0, 0.43]) d.pipe([[x, 3.15, -0.15], [x, 3.33, -0.36], [x, 3.16, -0.83]], 0.06, 'copper');
    display(d, 0, 2.72, 1.3);
  },
];

const clean = [
  d => { chassis(d, 6.0, 4.33); chamber(d, 1.31, 1.27, 0.61); consoleTower(d, -2.21, -1.3, 1.87); },
  d => { plate(d, 1.71, 0.91, 'steel'); wafer(d, 0, 1.85, 0, 0.85, 'oxide', true); },
  d => {
    for (let j = 0; j < 6; j++) {
      const angle = j * Math.PI / 3;
      d.cylinder([Math.cos(angle) * 0.88, 1.86, Math.sin(angle) * 0.88], 0.072, 0.2, 'gold');
    }
  },
  d => {
    d.box([1.61, 1.95, -0.66], [0.52, 0.96, 0.59], 'ivory');
    for (const x of [0.46, 0.88, 1.27]) nozzle(d, x, 2.36, -0.72, -0.13, 'copper');
    d.box([0.92, 2.62, -0.65], [1.92, 0.22, 0.36], 'rail');
  },
  d => {
    d.box([0.5, 2.88, -1.09], [2.62, 0.46, 0.61], 'ivory');
    d.box([0.43, 2.88, -0.77], [1.9, 0.2, 0.068], 'teal');
    for (const x of [-0.23, 0.09, 0.41, 0.73, 1.05]) d.box([x, 2.88, -0.73], [0.14, 0.048, 0.019], 'light');
  },
];

const cmp = [
  d => { chassis(d, 6.55, 4.5); chamber(d, 1.28, 1.51, 0.46, -0.35, 0.18); consoleTower(d, -2.33, -1.3, 2.29); },
  d => {
    plate(d, 1.59, 1.46, 'rubber', -0.35, 0.18, 0.12);
    for (const r of [0.32, 0.48, 0.66, 0.84, 1.02, 1.2, 1.35]) d.ring([-0.35, 1.66, 0.18], r, 0.008, 'rail');
  },
  d => {
    wafer(d, -0.62, 1.77, 0.22, 0.66, 'oxide');
    spindle(d, -0.62, 2.17, 0.22, 0.54, null, 'ivory', 0.65);
    d.box([-0.62, 2.72, -0.52], [0.74, 0.39, 2.03], 'ivory');
    d.box([-0.62, 2.71, -1.69], [0.94, 1.31, 0.46], 'dark');
    d.box([-0.62, 2.91, -0.53], [0.43, 0.092, 1.6], 'rail');
  },
  d => {
    d.box([1.36, 1.98, -0.99], [0.39, 1.14, 0.47], 'ivory');
    d.box([1.02, 2.46, -0.63], [1.24, 0.24, 0.53], 'ivory', 0.05, [0, Math.PI / 7, 0]);
    nozzle(d, 0.56, 2.31, -0.38, 0.42);
  },
  d => {
    plate(d, 1.86, 0.46, 'rail', 0.94, 0.75, 0.12);
    spindle(d, 0.94, 2.19, 0.75, 0.26, null, 'teal', 0.47);
    d.box([1.71, 2.58, 0.75], [1.71, 0.29, 0.42], 'ivory');
    d.box([2.47, 1.89, 0.75], [0.44, 1.36, 0.61], 'dark');
  },
];

const metal = [
  d => {
    chassis(d, 5.85, 4.59); chamber(d, 1.35, 1.35, 0.67); consoleTower(d, -2.22, -1.36, 1.89);
    d.cylinder([0, 1.73, 0], 1.05, 0.07, 'water');
    for (const x of [-0.89, 0.89]) d.pipe([[x, 1.38, 1.01], [x, 0.94, 1.54], [x, 0.94, 1.94]], 0.052, 'copper');
  },
  d => { plate(d, 1.85, 0.91, 'copper'); d.ring([0, 1.95, 0], 0.82, 0.051, 'gold'); d.ring([0, 1.96, 0], 0.59, 0.026, 'rail'); },
  d => { shower(d, 2.05, 1.04); d.ring([0, 2.18, 0], 1.04, 0.033, 'teal'); },
  d => {
    wafer(d, 0, 2.23, 0, 0.88, 'oxide', true);
    d.ring([0, 2.26, 0], 0.99, 0.108, 'gold');
    boltRow(d, 2.38, 0.99, 'copper', 16);
  },
  d => {
    plate(d, 2.59, 1.22, 'ivory', 0, 0, 0.26);
    spindle(d, 0, 2.96, 0, 0.47, null, 'dark', 0.65);
    d.box([0, 3.29, -0.74], [1.08, 0.34, 2.01], 'ivory');
    d.box([0, 2.39, -1.65], [1.13, 1.91, 0.62], 'ivory');
  },
];

const gantry = (d, x, y, z, width = 3.5) => {
  d.box([x, y, z], [width, 0.51, 1.13], 'ivory', 0.11);
  d.box([x, y + 0.24, z], [width - 0.13, 0.096, 1.02], 'rail');
  d.box([x + width * 0.41, (y + 0.93) / 2, z], [0.65, y - 0.94, 0.89], 'ivory', 0.09);
  d.box([x - width * 0.41, (y + 0.93) / 2, z], [0.65, y - 0.94, 0.89], 'ivory', 0.09);
  d.box([x, y, z + 0.594], [width - 0.52, 0.15, 0.065], 'dark');
  d.box([x, y, z + 0.63], [width - 0.93, 0.042, 0.041], 'copper');
};

const slide = (d, x, y, z, width = 2.6, depth = 2.06) => {
  d.box([x, y, z], [width, 0.28, depth], 'dark');
  d.box([x, y + 0.15, z], [width - 0.14, 0.11, depth - 0.1], 'steel');
  for (const u of [-width * 0.43, width * 0.43]) {
    d.box([x + u, y + 0.224, z], [0.11, 0.11, depth * 0.91], 'gold');
    d.box([x + u, y + 0.27, z], [0.057, 0.086, depth * 0.88], 'rail');
  }
};

const inspect = [
  d => { chassis(d, 6.4, 4.46); gantry(d, 0.32, 3.07, -1.21, 4.04); consoleTower(d, -2.43, -1.2, 2.08, 0.92); },
  d => { slide(d, 0.35, 1.15, 0.18, 2.91, 2.48); },
  d => { plate(d, 1.46, 0.97, 'dark', 0.35, 0.33); wafer(d, 0.35, 1.59, 0.33, 0.84, 'wafer', true); },
  d => {
    spindle(d, 0.35, 2.35, 0.31, 0.29, null, 'steel', 0.59);
    d.cylinder([0.35, 1.98, 0.31], 0.19, 0.14, 'glass');
    d.box([0.35, 2.76, -0.3], [0.64, 0.38, 1.76], 'ivory');
  },
  d => {
    d.box([0.35, 3.06, 0.25], [1.56, 0.58, 0.81], 'ivory', 0.09);
    spindle(d, 1.16, 3.07, 0.25, 0.22, 'x', 'teal', 0.46);
    d.box([0.34, 3.08, 0.68], [1.21, 0.31, 0.088], 'dark');
    mirror(d, 0.36, 3.07, 0.73, 0.19, front);
    d.pipe([[-0.11, 3.37, 0.26], [-0.12, 3.55, -0.36], [-0.12, 3.5, -1.07], [-0.18, 3.32, -1.36]], 0.061, 'copper');
  },
];

const probe = [
  d => { chassis(d, 6.22, 4.38); consoleTower(d, -2.22, -1.18, 2.02); gantry(d, 0.36, 3.05, -1.19, 3.49); },
  d => { slide(d, 0.34, 1.16, 0.32, 2.45, 2.35); plate(d, 1.5, 0.91, 'teal', 0.34, 0.32); wafer(d, 0.34, 1.64, 0.32, 0.83, 'wafer', true); },
  d => {
    plate(d, 1.99, 0.98, 'oxide', 0.34, 0.32, 0.1);
    d.box([0.34, 1.9, 0.32], [0.59, 0.09, 0.68], 'gold');
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) d.rod([0.34 + side * 0.25, 1.89, 0.035 + i * 0.08], [0.34 + side * 0.12, 1.73, 0.035 + i * 0.08], 0.014, 'gold');
    }
  },
  d => {
    d.box([0.34, 2.25, 0.32], [2.1, 0.32, 1.96], 'steel');
    corners(1.57, 1.58, (x, z) => d.cylinder([x, 2.39, z], 0.18, 0.17, 'gold'), 0.34, 0.32);
  },
  d => {
    d.box([0.34, 2.86, 0.32], [2.37, 0.74, 2.2], 'ivory', 0.12);
    d.box([0.34, 3.24, 0.32], [2.22, 0.14, 2.1], 'dark');
    panel(d, 0.34, 2.88, 1.43, 1.86, 0.5, 'trim');
    display(d, 0.34, 2.9, 1.55, 0.8);
    for (const x of [-0.26, 0, 0.26, 0.52, 0.78]) d.pipe([[x, 3.23, -0.58], [x, 3.51, -0.82], [x, 3.4, -1.18], [x, 3.14, -1.67]], 0.049, 'copper');
  },
];

const dice = [
  d => { chassis(d, 6.15, 4.5); consoleTower(d, -2.16, -1.29, 2.11); gantry(d, 0.1, 2.91, -1.28, 3.75); },
  d => { slide(d, 0.15, 1.21, 0.32, 2.65, 2.49); plate(d, 1.6, 0.95, 'dark', 0.15, 0.39); },
  d => {
    d.ring([0.15, 1.75, 0.39], 1.04, 0.067, 'rail');
    wafer(d, 0.15, 1.76, 0.39, 0.92, 'oxide', true);
    for (const x of [-0.86, 1.16]) d.box([x, 1.76, 0.39], [0.16, 0.074, 0.61], 'gold');
  },
  d => {
    d.cylinder([0.08, 2.26, 0.4], 0.53, 0.075, 'rail', front);
    d.ring([0.08, 2.26, 0.44], 0.504, 0.021, 'gold', front);
    d.cylinder([0.08, 2.26, 0.45], 0.12, 0.11, 'dark', front);
  },
  d => {
    spindle(d, 0.08, 2.26, -0.25, 0.35, 'z', 'teal', 1.12);
    d.box([0.01, 2.76, -0.59], [1.13, 0.45, 1.28], 'ivory');
    d.box([0.01, 2.78, 0.066], [0.77, 0.28, 0.065], 'dark');
    d.pipe([[0.67, 2.18, 0.37], [0.77, 2.56, 0.2], [0.72, 2.88, -0.22], [0.64, 2.93, -0.75]], 0.066, 'copper');
  },
];

const bond = [
  d => { chassis(d, 6.39, 4.51); gantry(d, 0.18, 3.55, -1.26, 3.81); consoleTower(d, -2.34, -1.29, 2.5, 0.96); },
  d => { slide(d, 0.26, 1.15, 0.45, 2.56); plate(d, 1.5, 0.96, 'dark', 0.26, 0.46); wafer(d, 0.26, 1.62, 0.46, 0.84, 'oxide', true); },
  d => { wafer(d, 0.26, 1.91, 0.46, 0.84, 'wafer', true); plate(d, 2.02, 0.96, 'ivory', 0.26, 0.46); },
  d => {
    spindle(d, 1.25, 2.06, -0.61, 0.24, 'x', 'teal', 0.91);
    d.box([1.49, 2.25, 0.28], [0.39, 0.27, 1.62], 'dark');
    mirror(d, 1.35, 2.24, 0.83, 0.24, [0.9, 0, 0.52]);
    mirror(d, 0.91, 2.26, 0.83, 0.2, [0.82, 0, -0.45]);
    d.pipe([[1.61, 2.11, -0.56], [1.92, 2.47, -0.56], [1.92, 2.89, -0.73]], 0.052, 'copper');
  },
  d => {
    spindle(d, 0.26, 2.68, 0.46, 0.46, null, 'dark', 1.01);
    plate(d, 3.3, 0.58, 'ivory', 0.26, 0.46, 0.21);
    d.box([0.26, 3.56, -0.31], [1.4, 0.42, 2.14], 'ivory');
    d.box([0.26, 3.57, 0.788], [1.06, 0.26, 0.065], 'glass');
    for (const x of [-0.34, 0.86]) d.pipe([[x, 2.88, 0.15], [x, 3.31, 0.2], [x, 3.49, -0.26]], 0.054, 'copper');
  },
];

const mold = (d, y, metal) => {
  d.box([0.25, y, 0.28], [2.93, 0.31, 2.11], metal, 0.076);
  corners(2.56, 1.8, (x, z) => d.cylinder([x, y + 0.18, z], 0.071, 0.08, 'gold'), 0.25, 0.28);
  for (const x of [-0.46, 0, 0.46, 0.92]) {
    for (const z of [-0.16, 0.38, 0.92]) d.box([x, y + 0.16, z], [0.31, 0.046, 0.36], 'black');
  }
};

const packaging = [
  d => { chassis(d, 6.43, 4.55); consoleTower(d, -2.36, -1.24, 2.22); gantry(d, 0.32, 3.33, -1.31, 3.83); },
  d => { mold(d, 1.28, 'steel'); },
  d => {
    d.box([0.24, 1.56, 0.39], [2.68, 0.1, 1.77], 'teal');
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 3; j++) {
        const x = -0.69 + i * 0.46;
        const z = -0.16 + j * 0.52;
        d.box([x, 1.637, z], [0.34, 0.078, 0.34], 'gold');
        d.box([x, 1.702, z], [0.23, 0.059, 0.23], 'die');
      }
    }
  },
  d => { mold(d, 1.98, 'trim'); d.box([0.26, 2.17, 0.32], [2.26, 0.125, 1.58], 'dark'); },
  d => {
    d.box([0.25, 2.55, 0.28], [2.95, 0.31, 2.09], 'ivory');
    spindle(d, 0.27, 2.98, 0.28, 0.43, null, 'dark', 0.59);
    d.box([0.25, 3.36, -0.28], [2.19, 0.35, 2.15], 'ivory');
    corners(2.54, 1.66, (x, z) => {
      d.cylinder([x, 2.5, z], 0.081, 0.96, 'rail');
      d.cylinder([x, 2.82, z], 0.145, 0.23, 'copper');
    }, 0.25, 0.28);
    display(d, 0.25, 2.56, 1.36, 0.69);
  },
];

const test = [
  d => {
    chassis(d, 6.45, 4.46);
    consoleTower(d, -2.38, -1.21, 2.18, 0.96);
    d.box([-1.63, 1.22, 0.53], [1.14, 0.4, 1.66], 'dark');
    for (let i = 0; i < 8; i++) d.box([-1.63, 1.45, -0.17 + i * 0.21], [1.05, 0.093, 0.133], 'rail');
  },
  d => {
    slide(d, 0.42, 1.2, 0.25, 2.83, 2.25);
    d.box([0.42, 1.52, 0.25], [1.6, 0.33, 1.38], 'copper');
    d.box([0.42, 1.71, 0.25], [1.36, 0.09, 1.14], 'rail');
  },
  d => {
    d.box([0.42, 1.85, 0.25], [1.17, 0.26, 1.16], 'black');
    d.box([0.42, 2.01, 0.25], [0.63, 0.092, 0.62], 'gold');
    d.box([0.42, 2.08, 0.25], [0.44, 0.069, 0.44], 'dark');
    for (let i = 0; i < 8; i++) {
      const t = -0.251 + i * 0.072;
      for (const sign of [-1, 1]) {
        d.box([0.42 + t, 2.065, 0.25 + sign * 0.265], [0.036, 0.04, 0.081], 'gold');
        d.box([0.42 + sign * 0.265, 2.065, 0.25 + t], [0.081, 0.04, 0.036], 'gold');
      }
    }
  },
  d => {
    d.box([0.42, 2.27, 0.25], [2.45, 0.19, 1.81], 'teal');
    corners(1.93, 1.35, (x, z) => d.box([x, 2.42, z], [0.24, 0.18, 0.29], 'dark'), 0.42, 0.25);
    for (let i = 0; i < 13; i++) d.box([-0.49 + i * 0.151, 2.365, 1.015], [0.105, 0.035, 0.19], 'gold', 0.003);
  },
  d => {
    d.box([0.42, 2.86, 0.25], [2.56, 0.83, 1.88], 'ivory', 0.12);
    d.box([0.42, 3.3, 0.25], [2.34, 0.12, 1.7], 'dark');
    panel(d, 0.42, 2.85, 1.208, 1.87, 0.51, 'trim');
    display(d, 0.42, 2.87, 1.32, 0.68);
    for (const x of [0, 0.27, 0.54, 0.81]) d.pipe([[x, 3.32, -0.36], [x, 3.52, -0.65], [x, 3.4, -1.08], [x, 3.02, -1.42]], 0.062, 'copper');
  },
];

const machines = {
  silicon, crystal, wafer: waferCut, oxidation, deposition, coat, lithography, etch, strip,
  implant, anneal, clean, cmp, metal, inspect, probe, dice, bond, package: packaging, test,
};

function transferArm(d, x, y, z) {
  const joints = [[x, y, z], [x - 0.46, y, z + 0.36], [x - 1.01, y + 0.03, z + 0.26]];
  joints.forEach(([u, v, w]) => {
    d.cylinder([u, v, w], 0.2, 0.147, 'steel');
    d.cylinder([u, v + 0.082, w], 0.128, 0.041, 'rail');
    d.ring([u, v + 0.105, w], 0.09, 0.018, 'gold');
  });
  const [base, elbow, wrist] = joints;
  d.rod(base, elbow, 0.125, 'ceramic');
  d.rod(elbow, wrist, 0.1, 'rail');
  for (const sign of [-1, 1]) {
    d.pipe([wrist, [x - 1.28, y + 0.04, z + 0.26 + sign * 0.28], [x - 1.64, y + 0.04, z + 0.26 + sign * 0.24]], 0.048, 'ceramic');
    d.box([x - 1.59, y + 0.09, z + 0.26 + sign * 0.24], [0.18, 0.032, 0.086], 'gold');
  }
}

function vacuumValve(d, x, y, z) {
  const profile = [[0.28, -0.105], [0.39, -0.105], [0.39, 0.105], [0.28, 0.105], [0.28, -0.105]];
  d.revolve([x, y, z], profile, 'rail', { angles: front });
  d.ring([x, y, z + 0.12], 0.325, 0.028, 'gold', front);
  d.cylinder([x, y, z], 0.277, 0.038, 'dark', [0.77, 0, 0]);
  spindle(d, x + 0.48, y, z, 0.154, 'x', 'teal', 0.29);
  d.rod([x - 0.36, y, z], [x + 0.47, y, z], 0.04, 'gold');
  for (const a of [0.8, 2.36, 3.92, 5.49]) {
    d.cylinder([x + Math.cos(a) * 0.34, y + Math.sin(a) * 0.34, z + 0.152], 0.035, 0.045, 'steel', front, 0.035, 6);
  }
}

const precision = {
  lithography: [
    d => {
      d.box([2.61, 1.47, -0.74], [1.31, 0.27, 1.26], 'dark', 0.06);
      d.revolve([2.63, 1.63, -0.74], [[0.17, 0], [0.73, 0], [0.68, 0.42], [0.48, 0.66], [0.39, 0.66], [0.61, 0.37], [0.61, 0.07], [0.17, 0.07]], 'steel', { start: Math.PI / 2, arc: Math.PI });
      d.cylinder([2.62, 2.15, -0.92], 0.15, 0.38, 'gold');
      d.cylinder([2.62, 1.98, -0.92], 0.085, 0.25, 'rail');
      for (const y of [1.77, 1.86, 1.93]) d.sphere([2.62, y, -0.92], 0.033, 'gold');
      d.sphere([2.62, 1.72, -0.92], 0.13, 'plasma', [1, 0.78, 1]);
      spindle(d, 3.26, 1.72, -0.92, 0.14, 'x', 'black', 0.38);
      d.rod([3.08, 1.72, -0.92], [2.64, 1.72, -0.92], 0.025, 'amber');
    },
    d => {
      const profile = [[0.15, 0], [0.64, 0.24], [0.64, 0.32], [0.51, 0.25], [0.38, 0.19], [0.26, 0.11], [0.15, 0.06], [0.15, 0]];
      d.revolve([2.57, 1.51, -0.89], profile, 'optic');
      d.ring([2.57, 1.78, -0.89], 0.65, 0.044, 'gold');
      d.ring([2.57, 1.56, -0.89], 0.15, 0.028, 'rail');
      boltRow(d, 1.8, 0.65, 'rail', 12, 2.57, -0.89);
    },
    d => {
      d.box([-0.45, 3.53, 0], [0.92, 0.105, 0.86], 'gold', 0.01);
      d.box([-0.45, 3.586, 0], [0.83, 0.018, 0.77], 'optic', 0.006);
      for (const z of [-0.23, 0.03, 0.23]) {
        for (let i = 0; i < 10; i++) {
          const length = 0.08 + ((i * 5) % 7) * 0.018;
          d.box([-0.77 + i * 0.07, 3.601, z], [0.024, 0.012, length], i % 3 ? 'rail' : 'teal', 0);
        }
      }
    },
    d => {
      for (const x of [-0.904, 0.004]) d.box([x, 3.66, 0], [0.067, 0.105, 0.92], 'rail');
      for (const z of [-0.43, 0.43]) d.box([-0.45, 3.66, z], [0.86, 0.105, 0.067], 'rail');
      d.box([-0.45, 3.711, 0], [0.84, 0.014, 0.8], 'optic', 0);
      corners(0.89, 0.85, (x, z) => d.cylinder([x, 3.72, z], 0.026, 0.025, 'gold', undefined, 0.026, 6), -0.45);
    },
    d => {
      d.box([-1.37, 1.84, -0.29], [0.35, 0.4, 0.77], 'dark');
      for (const z of [-0.52, -0.1]) {
        d.cylinder([-1.36, 1.623, z], 0.133, 0.18, 'steel');
        d.cylinder([-1.36, 1.526, z], 0.098, 0.046, 'optic');
        d.ring([-1.36, 1.504, z], 0.107, 0.02, 'gold');
      }
      d.pipe([[-1.51, 1.96, -0.54], [-1.83, 1.93, -0.54], [-1.95, 1.66, -0.66]], 0.045, 'copper');
    },
    d => {
      d.box([2.67, 1.17, 1.15], [1.34, 0.17, 1.31], 'steel');
      d.box([2.77, 1.43, 0.66], [1.38, 0.42, 0.19], 'ivory');
      d.cylinder([2.9, 1.41, 1.26], 0.29, 0.38, 'teal');
      transferArm(d, 2.9, 1.65, 1.26);
    },
  ],
  etch: [
    d => {
      d.box([-1.94, 2.08, -0.42], [0.78, 0.82, 0.97], 'dark', 0.065);
      panel(d, -1.94, 2.11, 0.073, 0.68, 0.69, 'steel');
      display(d, -1.94, 2.25, 0.179, 0.49);
      vent(d, -1.94, 1.97, 0.179, 4);
      for (const z of [-0.71, -0.43]) d.pipe([[-1.62, 2.32, z], [-1.36, 2.42, z], [-1.32, 2.65, z], [-1.05, 2.72, z]], 0.058, 'gold');
    },
    d => {
      const profile = [[1.16, 0], [1.32, 0], [1.32, 0.54], [1.26, 0.63], [1.18, 0.63], [1.16, 0]];
      d.revolve([0, 1.58, 0], profile, 'ceramic', { start: Math.PI * 0.53, arc: Math.PI * 0.96 });
      for (const y of [1.72, 1.91, 2.12]) d.revolve([0, y, 0], [[1.16, 0], [1.33, 0], [1.33, 0.028], [1.16, 0.028]], 'rail', { start: Math.PI * 0.53, arc: Math.PI * 0.96 });
    },
    d => {
      d.cylinder([2.03, 1.41, 0.53], 0.42, 0.66, 'teal', undefined, 0.46);
      d.revolve([2.03, 1.79, 0.53], [[0.36, -0.07], [0.51, -0.07], [0.51, 0.07], [0.36, 0.07], [0.36, -0.07]], 'rail');
      d.cylinder([2.03, 1.78, 0.53], 0.13, 0.21, 'gold');
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8;
        d.box([2.03 + Math.sin(a) * 0.265, 1.81, 0.53 + Math.cos(a) * 0.265], [0.064, 0.072, 0.245], 'steel', 0.007, [0, a, 0.43]);
      }
      boltRow(d, 1.88, 0.465, 'gold', 10, 2.03, 0.53);
      for (const y of [1.18, 1.31, 1.44]) d.ring([2.03, y, 0.53], 0.43, 0.022, 'rail');
    },
    d => vacuumValve(d, 1.92, 1.49, -0.43),
    d => {
      spindle(d, 1.63, 2.05, 0.38, 0.22, 'x', 'dark', 0.49);
      d.cylinder([1.81, 2.05, 0.38], 0.219, 0.077, 'steel', sideways);
      d.pipe([[1.35, 2.05, 0.38], [1.26, 2.04, 0.42], [1.16, 1.89, 0.54]], 0.056, 'rail');
      d.box([1.72, 2.07, 0.574], [0.26, 0.16, 0.081], 'glass');
    },
    d => {
      const path = [];
      for (let i = 0; i <= 44; i++) {
        const radius = 0.22 + i * 0.015;
        path.push([Math.sin(i * 0.42) * radius, 1.59, Math.cos(i * 0.42) * radius]);
      }
      d.pipe(path, 0.032, 'water');
      d.ring([0, 1.57, 0], 0.94, 0.064, 'steel');
      for (const x of [-0.35, 0.35]) d.pipe([[x, 1.61, 0.72], [x, 1.54, 0.97], [x, 1.42, 1.17], [x, 1.29, 1.34]], 0.047, 'teal');
      d.pipe([[0, 1.69, 0], [0, 1.51, 0.02], [0, 1.48, 0.67], [0, 1.35, 1.21]], 0.033, 'gold');
    },
  ],
  deposition: [
    d => {
      d.box([0.64, 3.1, -0.84], [1.18, 0.12, 0.44], 'steel');
      for (const x of [0.2, 0.64, 1.08]) {
        d.box([x, 3.23, -0.84], [0.28, 0.22, 0.34], 'rail');
        d.cylinder([x, 3.46, -0.84], 0.148, 0.28, 'teal');
        d.cylinder([x, 3.61, -0.84], 0.11, 0.082, 'gold');
        d.rod([x, 3.22, -1.16], [x, 3.22, -0.52], 0.061, 'copper');
      }
    },
    d => {
      for (const x of [1.73, 2.28]) {
        d.cylinder([x, 1.47, -0.92], 0.235, 0.81, 'steel');
        d.cylinder([x, 1.79, -0.92], 0.24, 0.17, 'rail', undefined, 0.154);
        d.cylinder([x, 1.94, -0.92], 0.1, 0.16, 'gold');
        d.ring([x, 1.28, -0.92], 0.24, 0.032, 'copper');
        d.ring([x, 1.6, -0.92], 0.24, 0.032, 'copper');
        d.pipe([[x, 2.04, -0.92], [x, 2.22, -0.92], [x - 0.05, 2.35, -1.18]], 0.046, 'copper');
      }
      d.box([2.01, 1.35, -1.29], [1.11, 0.52, 0.19], 'dark');
    },
    d => {
      d.ring([0, 1.54, 0], 0.57, 0.066, 'steel');
      for (const [x, z] of [[0, -0.57], [-0.49, 0.285], [0.49, 0.285]]) {
        d.cylinder([x, 1.74, z], 0.052, 0.55, 'ceramic');
        d.cylinder([x, 1.57, z], 0.1, 0.23, 'rail');
        d.sphere([x, 2.025, z], 0.055, 'gold', [1, 0.48, 1]);
      }
    },
    d => {
      spindle(d, -1.17, 3.13, -0.54, 0.34, 'z', 'steel', 0.8);
      d.box([-1.17, 3.195, -0.52], [0.89, 0.54, 0.66], 'ivory');
      display(d, -1.17, 3.24, -0.17, 0.53);
      for (const z of [-0.82, -0.55, -0.27]) d.ring([-1.17, 3.12, z], 0.34, 0.038, 'copper', front);
      d.pipe([[-1.17, 3.12, -0.03], [-1.16, 3.04, 0.19], [-0.73, 2.96, 0.22], [-0.39, 2.96, 0.21]], 0.093, 'steel');
    },
    d => {
      d.box([1.9, 1.27, 0.89], [1.44, 0.29, 1.76], 'steel', 0.07);
      d.box([2.27, 1.62, 0.17], [0.73, 0.56, 0.25], 'dark');
      d.box([2.31, 1.6, 0.307], [0.55, 0.32, 0.085], 'rail');
      d.cylinder([2.37, 1.52, 0.92], 0.28, 0.35, 'teal');
      transferArm(d, 2.37, 1.75, 0.92);
    },
    d => vacuumValve(d, 0.36, 1.27, 1.44),
  ],
};

export function makeMachine(stage, detailed = false) {
  const builders = detailed && precision[stage] ? [...machines[stage], ...precision[stage]] : machines[stage];
  return builders.map(build => {
    const drawing = new Drawing();
    build(drawing, detailed);
    return drawing.finish();
  });
}
