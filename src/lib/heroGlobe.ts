// Geometry for the hero globe. The build renders it once as plain SVG; on wide screens
// the hero loads this module after the page is up and redraws it to sway the globe.
import { geoOrthographic, geoPath, geoGraticule10, geoInterpolate } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import land110m from 'world-atlas/land-110m.json';

export const GLOBE_SIZE = 800;
const r = GLOBE_SIZE / 2 - 4;

const topo = land110m as unknown as Topology<{ land: GeometryCollection }>;
const land = feature(topo, topo.objects.land);
const graticule = geoGraticule10();

// Centred over the western Indian Ocean so Africa, the Middle East and India share the view.
// The hero sways the longitude a few degrees either side of this in the browser.
export const BASE_LONGITUDE = -52;
const TILT = -8;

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
  [-0.19, 5.6], // Accra
  [15.31, -4.32], // Kinshasa
  [32.58, 0.35], // Kampala
  [32.53, 15.5], // Khartoum
  [31.05, -17.83], // Harare
  [45.34, 2.05], // Mogadishu
  [31.24, 30.04], // Cairo
  [55.27, 25.2], // Dubai
  [51.53, 25.29], // Doha
  [47.98, 29.38], // Kuwait City
  [90.41, 23.81], // Dhaka
  [85.32, 27.72], // Kathmandu
  [96.2, 16.84], // Yangon
  [100.5, 13.76], // Bangkok
];

export function drawGlobe(longitude = BASE_LONGITUDE) {
  const c = GLOBE_SIZE / 2;
  const projection = geoOrthographic()
    .rotate([longitude, TILT])
    .translate([c, c])
    .scale(r)
    .clipAngle(90)
    .precision(0.6);
  const path = geoPath(projection).digits(1);

  const project = (p: [number, number]) => {
    const q = projection(p)!;
    return { x: +q[0].toFixed(1), y: +q[1].toFixed(1) };
  };

  // Great-circle routes, lifted off the surface so they read as flights rather than borders.
  const route = (from: [number, number]) => {
    const interp = geoInterpolate(from, destination);
    const steps = 48;
    const pts: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = projection(interp(t));
      if (!p) continue;
      const lift = 1 + 0.12 * Math.sin(Math.PI * t);
      pts.push(`${(c + (p[0] - c) * lift).toFixed(1)},${(c + (p[1] - c) * lift).toFixed(1)}`);
    }
    return `M${pts.join(' L')}`;
  };

  return {
    sphere: path({ type: 'Sphere' })!,
    graticule: path(graticule)!,
    land: path(land)!,
    routes: origins.map(route),
    origins: origins.map(project),
    destination: project(destination),
  };
}

export const globe = drawGlobe();
