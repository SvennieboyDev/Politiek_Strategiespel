// Dezelfde projectie als scripts/build-map.mjs, om steden en projecten op de
// kaart te zetten.

import { geoAzimuthalEqualArea, geoPath } from 'd3-geo';
import map from '../../data/map/europe.json';

const p = map.projection;
export const projection = geoAzimuthalEqualArea()
  .rotate([p.rotate[0]!, p.rotate[1]!])
  .scale(p.scale)
  .translate([p.translate[0]!, p.translate[1]!]);

export const geoToPath = geoPath(projection);

export function project(lon: number, lat: number): [number, number] {
  return projection([lon, lat]) ?? [0, 0];
}
