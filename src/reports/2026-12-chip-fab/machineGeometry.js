import {
  Box3, BoxGeometry, CatmullRomCurve3, CylinderGeometry, Euler, LatheGeometry, Matrix4,
  MeshStandardMaterial, Quaternion, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const material = (color, metalness, roughness, extra = {}) => new MeshStandardMaterial({
  color, metalness, roughness, ...extra,
});

export const materials = {
  ivory: material('#ded8c7', 0.22, 0.39),
  ceramic: material('#eee8d7', 0.08, 0.28),
  trim: material('#aaa99f', 0.4, 0.34),
  steel: material('#697987', 0.6, 0.29),
  rail: material('#a0aeb1', 0.62, 0.23),
  dark: material('#263741', 0.32, 0.43),
  black: material('#17222e', 0.12, 0.52),
  copper: material('#b97b42', 0.65, 0.27),
  gold: material('#c4a063', 0.62, 0.24),
  teal: material('#287977', 0.49, 0.25, { emissive: '#164542', emissiveIntensity: 0.22 }),
  glass: material('#5ab5ad', 0.32, 0.2, { emissive: '#2e726c', emissiveIntensity: 0.19 }),
  light: material('#a3e8bd', 0.12, 0.25, { emissive: '#64dfae', emissiveIntensity: 0.55 }),
  amber: material('#f8bd70', 0.18, 0.3, { emissive: '#f3873c', emissiveIntensity: 0.38 }),
  wafer: material('#6769a8', 0.53, 0.25, { emissive: '#303165', emissiveIntensity: 0.2 }),
  die: material('#536ca0', 0.48, 0.24),
  oxide: material('#599c9d', 0.56, 0.28),
  water: material('#438392', 0.38, 0.21),
  rubber: material('#1e313b', 0.04, 0.71),
  resist: material('#8c5e9f', 0.42, 0.3),
  rose: material('#b46e73', 0.42, 0.36),
  silicon: material('#7b889b', 0.68, 0.24),
  crystal: material('#aeb9c7', 0.7, 0.22),
  optic: material('#827eb5', 0.78, 0.16),
  plasma: material('#ad95f0', 0.24, 0.32, { emissive: '#8053ec', emissiveIntensity: 0.65 }),
};

const xAxis = [0, 0, Math.PI / 2];
const zAxis = [Math.PI / 2, 0, 0];
const horizontal = [Math.PI / 2, 0, 0];
const unitScale = new Vector3(1, 1, 1);
const matrix = new Matrix4();
const rotation = new Quaternion();

export class Drawing {
  constructor() {
    this.groups = {};
    this.bounds = new Box3();
  }

  add(geometry, position, materialName, angles = [0, 0, 0]) {
    // Geometry builders can produce indexed and non-indexed shapes.
    if (geometry.index) {
      const indexed = geometry;
      geometry = indexed.toNonIndexed();
      indexed.dispose();
    }
    rotation.setFromEuler(new Euler(...angles));
    matrix.compose(new Vector3(...position), rotation, unitScale);
    geometry.applyMatrix4(matrix);
    geometry.computeBoundingBox();
    this.bounds.union(geometry.boundingBox);
    (this.groups[materialName] ??= []).push(geometry);
  }

  box(position, size, metal, radius = 0.035, angles) {
    const edge = Math.min(radius, ...size.map(length => length / 3));
    const geometry = edge ? new RoundedBoxGeometry(...size, 1, edge) : new BoxGeometry(...size);
    this.add(geometry, position, metal, angles);
  }

  cylinder(position, radius, height, metal, angles, topRadius = radius, segments = 32) {
    this.add(new CylinderGeometry(topRadius, radius, height, segments), position, metal, angles);
  }

  ring(position, radius, thickness, metal, angles = horizontal) {
    this.add(new TorusGeometry(radius, thickness, 8, 36), position, metal, angles);
  }

  revolve(position, profile, metal, { angles, start = 0, arc = Math.PI * 2 } = {}) {
    const points = profile.map(([radius, height]) => new Vector2(radius, height));
    this.add(new LatheGeometry(points, 48, start, arc), position, metal, angles);
  }

  sphere(position, radius, metal, scale = [1, 1, 1]) {
    const geometry = new SphereGeometry(radius, 20, 12);
    geometry.scale(...scale);
    this.add(geometry, position, metal);
  }

  pipe(points, radius, metal) {
    const curve = new CatmullRomCurve3(points.map(point => new Vector3(...point)), false, 'centripetal');
    this.add(new TubeGeometry(curve, (points.length - 1) * 6, radius, 8, false), [0, 0, 0], metal);
  }

  rod(start, finish, radius, metal) {
    const from = new Vector3(...start);
    const to = new Vector3(...finish);
    const axis = to.clone().sub(from);
    const angles = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(
      new Vector3(0, 1, 0), axis.clone().normalize(),
    ));
    this.cylinder(from.lerp(to, 0.5).toArray(), radius, axis.length(), metal, [angles.x, angles.y, angles.z], radius, 12);
  }

  finish() {
    return {
      meshes: Object.entries(this.groups).map(([metal, geometries]) => {
        const geometry = mergeGeometries(geometries);
        geometries.forEach(entry => entry.dispose());
        return { geometry, material: materials[metal] };
      }),
      bounds: this.bounds,
    };
  }
}

export function corners(width, depth, action, x = 0, z = 0) {
  for (const u of [-width / 2, width / 2]) {
    for (const v of [-depth / 2, depth / 2]) action(x + u, z + v);
  }
}

export function boltRow(drawing, y, radius, metal = 'rail', count = 12, cx = 0, cz = 0) {
  for (let i = 0; i < count; i++) {
    const angle = i * Math.PI * 2 / count;
    drawing.cylinder([cx + Math.cos(angle) * radius, y, cz + Math.sin(angle) * radius], 0.047, 0.048, metal, undefined, 0.047, 6);
  }
}

export function vent(drawing, x, y, z, count = 7, alongSide = false) {
  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * 0.105;
    drawing.box(
      [x + (alongSide ? 0 : offset), y, z + (alongSide ? offset : 0)],
      alongSide ? [0.026, 0.27, 0.049] : [0.049, 0.27, 0.026], 'black', 0.009,
    );
  }
}

export function panel(drawing, x, y, z, width, height, metal = 'ivory') {
  drawing.box([x, y, z], [width, height, 0.105], 'dark', 0.045);
  drawing.box([x, y, z + 0.055], [width - 0.095, height - 0.095, 0.056], metal, 0.033);
  drawing.box([x + width * 0.27, y + height * 0.16, z + 0.095], [0.046, height * 0.24, 0.052], 'dark', 0.014);
}

export function display(drawing, x, y, z, width = 0.5) {
  drawing.box([x, y, z], [width, 0.29, 0.063], 'black', 0.024);
  drawing.box([x - 0.025, y + 0.018, z + 0.035], [width - 0.13, 0.16, 0.012], 'teal', 0.012);
  for (let index = 0; index < 3; index++) {
    drawing.box([x - width * 0.31, y + 0.063 - index * 0.04, z + 0.045], [width * (0.47 - index * 0.06), 0.008, 0.012], 'light', 0.002);
  }
  drawing.sphere([x + width / 2 - 0.06, y - 0.085, z + 0.04], 0.018, 'amber');
}

export function chassis(drawing, width, depth, height = 0.65, x = 0, z = 0) {
  drawing.box([x, 0.15, z], [width - 0.12, 0.28, depth - 0.08], 'black', 0.06);
  drawing.box([x, height * 0.5 + 0.21, z], [width, height, depth], 'ivory', 0.085);
  drawing.box([x, height + 0.22, z], [width + 0.08, 0.19, depth + 0.08], 'dark', 0.05);
  drawing.box([x, height + 0.325, z], [width - 0.08, 0.095, depth - 0.08], 'rail', 0.03);
  corners(width - 0.52, depth - 0.52, (u, v) => {
    drawing.cylinder([u, -0.04, v], 0.17, 0.18, 'dark');
    drawing.cylinder([u, 0.035, v], 0.115, 0.15, 'rail');
    drawing.cylinder([u, height + 0.39, v], 0.049, 0.054, 'gold', undefined, 0.049, 6);
  }, x, z);
  for (const side of [-1, 1]) {
    panel(drawing, x + side * width * 0.244, height * 0.53 + 0.22, z + depth / 2 + 0.01, width * 0.47, 0.72 * height);
  }
  vent(drawing, x - width * 0.34, height * 0.52 + 0.22, z + depth / 2 + 0.11, 8);
  vent(drawing, x + width * 0.34, height * 0.52 + 0.22, z + depth / 2 + 0.11, 8);
  drawing.box([x, height + 0.13, z + depth / 2 + 0.041], [width - 0.35, 0.037, 0.029], 'copper', 0.008);
}

export function spindle(drawing, x, y, z, radius, axis, body = 'dark', length = 0.7) {
  const direction = axis === 'x' ? xAxis : axis === 'z' ? zAxis : undefined;
  const point = offset => [x + (axis === 'x' ? offset : 0), y + (!axis ? offset : 0), z + (axis === 'z' ? offset : 0)];
  drawing.cylinder(point(0), radius, length, body, direction);
  for (const sign of [-1, 1]) {
    drawing.cylinder(point(sign * length * 0.43), radius * 1.1, 0.098, 'rail', direction);
    drawing.cylinder(point(sign * length * 0.56), radius * 0.57, 0.19, 'gold', direction);
  }
}

export function wafer(drawing, x, y, z, radius, metal = 'wafer', pattern = false) {
  drawing.cylinder([x, y, z], radius, 0.054, metal, undefined, radius, 56);
  drawing.ring([x, y + 0.018, z], radius * 0.977, 0.014, 'rail');
  if (!pattern) return;
  const pitch = radius * 0.242;
  for (let u = -3; u <= 3; u++) {
    for (let v = -3; v <= 3; v++) {
      if (Math.hypot(u, v) > 3.55) continue;
      drawing.box([x + pitch * u, y + 0.033, z + pitch * v], [pitch * 0.9, 0.013, pitch * 0.9], (u + v + 6) % 3 ? 'die' : 'oxide', 0.002);
    }
  }
}

export function plate(drawing, y, radius, metal, x = 0, z = 0, height = 0.17) {
  drawing.cylinder([x, y, z], radius, height, metal, undefined, radius, 48);
  drawing.ring([x, y + height * 0.42, z], radius * 0.965, 0.025, 'rail');
  boltRow(drawing, y + height * 0.54, radius * 0.85, 'gold', 12, x, z);
}

export function chamber(drawing, y, radius, height, x = 0, z = 0, metal = 'ivory') {
  drawing.cylinder([x, y, z], radius, height, metal, undefined, radius, 48);
  drawing.cylinder([x, y + height * 0.43, z], radius * 1.047, 0.105, 'steel');
  drawing.cylinder([x, y - height * 0.44, z], radius * 1.065, 0.102, 'dark');
  drawing.ring([x, y + height * 0.48, z], radius * 0.98, 0.031, 'copper');
  drawing.cylinder([x, y + height * 0.51, z], radius * 0.78, 0.043, 'black');
  for (const side of [-1, 1]) {
    spindle(drawing, x + radius * side, y, z, 0.22, 'x', 'steel', 0.47);
    drawing.box([x + radius * side * 0.61, y - height * 0.46, z + radius * 0.78], [0.33, 0.35, 0.42], 'dark');
  }
  boltRow(drawing, y + height * 0.55, radius * 0.92, 'gold', 14, x, z);
}

export function consoleTower(drawing, x, z, height, width = 1.08) {
  drawing.box([x, height / 2 + 0.5, z], [width, height, 1.04], 'ivory', 0.09);
  drawing.box([x, height + 0.49, z], [width - 0.098, 0.19, 0.94], 'dark', 0.046);
  panel(drawing, x, height * 0.47 + 0.51, z + 0.548, width - 0.106, height * 0.79, 'trim');
  display(drawing, x - 0.041, height * 0.77 + 0.48, z + 0.661, width * 0.63);
  vent(drawing, x, height * 0.26 + 0.52, z + 0.661, Math.round(width * 5));
  drawing.cylinder([x + width * 0.28, height + 0.72, z], 0.072, 0.16, 'dark');
  drawing.cylinder([x + width * 0.28, height + 0.83, z], 0.062, 0.1, 'light');
}
