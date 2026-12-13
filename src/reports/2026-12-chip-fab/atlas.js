import { stages } from './catalog.js';
import { precisionParts } from './precision.js';

// Keep public part numbers stable. Detailed meshes have their own drawing order.
export const machines = stages.map((stage) => {
  const extra = precisionParts[stage.id] || [];
  const parts = [...stage.parts, ...extra.filter((p) => !stage.parts.includes(p))];
  const meshes = [...parts.slice(0, 5), ...extra];
  const order = [...meshes, ...parts.filter((p) => !meshes.includes(p))].map((p) => parts.indexOf(p));
  return { ...stage, parts, meshes, order };
});
