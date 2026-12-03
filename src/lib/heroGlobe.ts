// Build-time geometry for the hero globe. Runs only during the Astro build;
// the page ships plain SVG paths, no map library.
import { geoOrthographic, geoPath, geoGraticule10, geoInterpolate } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import land110m from 'world-atlas/land-110m.json';

export const GLOBE_SIZE = 800;
const r = GLOBE_SIZE / 2 - 4;

// Centred over the western Indian Ocean so Africa, the Middle East and India share the view.
const projection = geoOrthographic()
  .rotate([-52, -8])
  .translate([GLOBE_SIZE / 2, GLOBE_SIZE / 2])
  .scale(r)
  .clipAngle(90)
  .precision(0.6);

const path = geoPath(projection).digits(1);

const topo = land110m as unknown as Topology<{ land: GeometryCollection }>;
const land = feature(topo, topo.objects.land);

// Origins stand for the regions patients come from; the destination is India (Bengaluru).
const destination: [number, number] = [77.6, 12.97];
const origins: [number, number][] = [
  [3.39, 6.52], // Lagos
  [36.82, -1.29], // Nairobi
  [38.75, 9.03], // Addis Ababa
  [39.27, -6.8], // Dar es Salaam
  [46.68, 24.71], // Riyadh
  [58.41, 23.59], // Muscat
  [44.36, 33.31], // Baghdad
];

// Great-circle routes, lifted off the surface so they read as flights rather than borders.
function route(from: [number, number]): string {
  const interp = geoInterpolate(from, destination);
  const steps = 48;
  const [cx, cy] = [GLOBE_SIZE / 2, GLOBE_SIZE / 2];
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = projection(interp(t));
    if (!p) continue;
    const lift = 1 + 0.12 * Math.sin(Math.PI * t);
    const x = cx + (p[0] - cx) * lift;
    const y = cy + (p[1] - cy) * lift;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `M${pts.join(' L')}`;
}

const project = (c: [number, number]) => {
  const p = projection(c)!;
  return { x: +p[0].toFixed(1), y: +p[1].toFixed(1) };
};

export const globe = {
  sphere: path({ type: 'Sphere' })!,
  graticule: path(geoGraticule10())!,
  land: path(land)!,
  routes: origins.map(route),
  origins: origins.map(project),
  destination: project(destination),
};
