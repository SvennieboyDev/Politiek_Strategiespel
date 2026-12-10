// Lijnen (wegen, spoor) naar één SVG-pad. Lijnen worden geprojecteerd en licht
// vereenvoudigd (Douglas-Peucker): punten die minder dan TOLERANCE kaarteenheden
// afwijken vallen weg. Dat is op de kaart minder dan een halve pixel.

const TOLERANCE = 0.04;
const MARGIN = 60;

function simplify(points) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a];
    const [bx, by] = points[b];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    let max = 0;
    let index = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = points[i];
      const d = Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / len;
      if (d > max) [max, index] = [d, i];
    }
    if (max > TOLERANCE && index > 0) {
      keep[index] = 1;
      stack.push([a, index], [index, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

export function linesToPath(lines, projection) {
  const [[x0, y0], [x1, y1]] = projection.clipExtent();
  const inside = ([x, y]) => x > x0 - MARGIN && x < x1 + MARGIN && y > y0 - MARGIN && y < y1 + MARGIN;
  let d = '';
  for (const line of lines) {
    // Splits de lijn waar hij buiten beeld gaat.
    let part = [];
    const flush = () => {
      const pts = simplify(part);
      if (pts.length > 1) {
        d += 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L');
      }
      part = [];
    };
    for (const c of line) {
      const p = projection(c);
      if (p && inside(p)) part.push(p);
      else flush();
    }
    flush();
  }
  return d;
}
