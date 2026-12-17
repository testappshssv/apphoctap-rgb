export interface Vec2 {
  x: number;
  y: number;
}

export interface DiagramPointSpec {
  id: string;
  label?: string;
  type?:
    | 'coord'
    | 'polar'
    | 'midpoint'
    | 'foot'
    | 'line_intersection'
    | 'line_circle'
    | 'tangent_point_at'
    | 'tangent_from'
    | 'on_segment'
    | 'perpendicular_offset'
    | 'parallel_offset'
    | 'circumcenter'
    | 'centroid'
    | 'circle_circle';
  // coord
  x?: number;
  y?: number;
  // polar
  origin?: string;
  r?: number;
  radius?: number;
  deg?: number;
  angle?: number;
  // midpoint / on_segment
  p1?: string;
  p2?: string;
  a?: string;
  b?: string;
  t?: number;
  ratio?: number;
  // foot (projection of point onto line p1-p2)
  point?: string;
  from?: string;
  lineP1?: string;
  lineP2?: string;
  // line_intersection (line p1-p2 with line p3-p4)
  p3?: string;
  p4?: string;
  // line_circle / tangent_from / circle_circle
  circle?: string;
  circle1?: string;
  circle2?: string;
  otherThan?: string;
  pick?: 'first' | 'second' | 'upper' | 'lower' | 'left' | 'right' | 'near' | 'far';
  // tangent_point_at
  center?: string;
  onCircle?: string;
  dist?: number;
  length?: number;
  side?: 'up' | 'down' | 'left' | 'right' | 'ccw' | 'cw';
  // perpendicular_offset / parallel_offset
  base?: string;
  dirP1?: string;
  dirP2?: string;
  // circumcenter / centroid
  pA?: string;
  pB?: string;
  pC?: string;
  // optional label offset hint
  labelPos?: 'auto' | 'top' | 'bottom' | 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  hidden?: boolean;
}

export interface DiagramCircleSpec {
  id: string;
  center: string;
  radius?: number;
  r?: number;
  through?: string;
  dashed?: boolean;
  color?: string;
}

export interface DiagramSegmentSpec {
  from: string;
  to: string;
  dashed?: boolean;
  arrow?: boolean;
  color?: string;
  label?: string;
  extendStart?: number;
  extendEnd?: number;
  strokeWidth?: number;
}

export interface DiagramPolygonSpec {
  points: string[];
  fill?: string;
  color?: string;
  dashed?: boolean;
}

export interface DiagramRightAngleSpec {
  vertex: string;
  p1: string;
  p2: string;
  size?: number;
}

export interface DiagramAngleArcSpec {
  vertex: string;
  p1: string;
  p2: string;
  label?: string;
  radius?: number;
  color?: string;
}

export interface DiagramSpec {
  title?: string;
  points?: DiagramPointSpec[];
  circles?: DiagramCircleSpec[];
  derived?: DiagramPointSpec[];
  segments?: DiagramSegmentSpec[];
  vectors?: DiagramSegmentSpec[];
  polygons?: DiagramPolygonSpec[];
  rightAngles?: DiagramRightAngleSpec[];
  angleArcs?: DiagramAngleArcSpec[];
  showAxes?: boolean;
}

export interface ResolvedPoint {
  id: string;
  label: string;
  x: number;
  y: number;
  labelPos: NonNullable<DiagramPointSpec['labelPos']>;
  hidden: boolean;
}

export interface ResolvedCircle {
  id: string;
  cx: number;
  cy: number;
  r: number;
  dashed: boolean;
  color: string;
}

export interface ResolvedSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  fromId: string;
  toId: string;
  dashed: boolean;
  arrow: boolean;
  color: string;
  label?: string;
  strokeWidth?: number;
}

export interface ResolvedRightAngle {
  vx: number;
  vy: number;
  u1x: number;
  u1y: number;
  u2x: number;
  u2y: number;
  size: number;
}

export interface ResolvedAngleArc {
  vx: number;
  vy: number;
  a1: number;
  a2: number;
  radius: number;
  label?: string;
  color: string;
}

export interface ResolvedPolygon {
  pts: Vec2[];
  fill: string;
  color: string;
  dashed: boolean;
}

export interface ResolvedDiagram {
  title: string;
  points: ResolvedPoint[];
  circles: ResolvedCircle[];
  segments: ResolvedSegment[];
  polygons: ResolvedPolygon[];
  rightAngles: ResolvedRightAngle[];
  angleArcs: ResolvedAngleArc[];
  showAxes: boolean;
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
}

const EPS = 1e-7;
const MAX_ITEMS = 80;

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function unit(dx: number, dy: number): Vec2 | null {
  const len = Math.hypot(dx, dy);
  if (len < EPS) return null;
  return { x: dx / len, y: dy / len };
}

function chooseCandidate(
  candidates: Vec2[],
  spec: DiagramPointSpec,
  pointMap: Map<string, ResolvedPoint>,
  refPoint?: Vec2
): Vec2 | null {
  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];

  let pool = candidates;
  if (spec.otherThan) {
    const other = pointMap.get(spec.otherThan);
    if (other) {
      const filtered = pool.filter(c => dist(c, other) > 1e-3);
      if (filtered.length > 0) pool = filtered;
    }
  }
  if (pool.length === 1) return pool[0];

  const pick = spec.pick || spec.side;
  switch (pick) {
    case 'upper':
    case 'up':
      return pool.reduce((best, cur) => (cur.y > best.y ? cur : best), pool[0]);
    case 'lower':
    case 'down':
      return pool.reduce((best, cur) => (cur.y < best.y ? cur : best), pool[0]);
    case 'left':
      return pool.reduce((best, cur) => (cur.x < best.x ? cur : best), pool[0]);
    case 'right':
      return pool.reduce((best, cur) => (cur.x > best.x ? cur : best), pool[0]);
    case 'near':
      if (refPoint) {
        return pool.reduce((best, cur) => (dist(cur, refPoint) < dist(best, refPoint) ? cur : best), pool[0]);
      }
      return pool[0];
    case 'far':
      if (refPoint) {
        return pool.reduce((best, cur) => (dist(cur, refPoint) > dist(best, refPoint) ? cur : best), pool[0]);
      }
      return pool[0];
    case 'second':
      return pool[pool.length - 1];
    default:
      return pool[0];
  }
}

function resolveCircleRef(
  circleId: string | undefined,
  circleMap: Map<string, ResolvedCircle>,
  pointMap: Map<string, ResolvedPoint>
): ResolvedCircle | null {
  if (!circleId) {
    const first = circleMap.values().next();
    return first.done ? null : first.value;
  }
  const exact = circleMap.get(circleId);
  if (exact) return exact;
  // Also allow referencing by center point id (e.g. "O" or "(O)")
  const cleaned = circleId.replace(/[()]/g, '').trim();
  for (const c of circleMap.values()) {
    const centerPt = pointMap.get(cleaned);
    if (centerPt && Math.hypot(c.cx - centerPt.x, c.cy - centerPt.y) < 1e-4) {
      return c;
    }
  }
  const first = circleMap.values().next();
  return first.done ? null : first.value;
}

function computePoint(
  spec: DiagramPointSpec,
  pointMap: Map<string, ResolvedPoint>,
  circleMap: Map<string, ResolvedCircle>
): Vec2 | null {
  const kind = spec.type || (isFiniteNum(spec.x) && isFiniteNum(spec.y) ? 'coord' : undefined);
  if (!kind) return null;

  if (kind === 'coord') {
    if (isFiniteNum(spec.x) && isFiniteNum(spec.y)) {
      return { x: spec.x, y: spec.y };
    }
    return null;
  }

  if (kind === 'polar') {
    const origin = spec.origin ? pointMap.get(spec.origin) : { x: 0, y: 0 };
    const r = isFiniteNum(spec.r) ? spec.r : isFiniteNum(spec.radius) ? spec.radius : NaN;
    const deg = isFiniteNum(spec.deg) ? spec.deg : isFiniteNum(spec.angle) ? spec.angle : NaN;
    if (!origin || !Number.isFinite(r) || !Number.isFinite(deg)) return null;
    const rad = (deg * Math.PI) / 180;
    return { x: origin.x + r * Math.cos(rad), y: origin.y + r * Math.sin(rad) };
  }

  if (kind === 'midpoint') {
    const a = pointMap.get(spec.p1 || spec.a || '');
    const b = pointMap.get(spec.p2 || spec.b || '');
    if (!a || !b) return null;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  if (kind === 'on_segment') {
    const a = pointMap.get(spec.p1 || spec.a || '');
    const b = pointMap.get(spec.p2 || spec.b || '');
    const t = isFiniteNum(spec.t) ? spec.t : isFiniteNum(spec.ratio) ? spec.ratio : 0.5;
    if (!a || !b) return null;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  if (kind === 'foot') {
    const p = pointMap.get(spec.point || spec.from || '');
    const a = pointMap.get(spec.lineP1 || spec.p1 || spec.a || '');
    const b = pointMap.get(spec.lineP2 || spec.p2 || spec.b || '');
    if (!p || !a || !b) return null;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    if (len2 < EPS) return null;
    const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
    return { x: a.x + t * dx, y: a.y + t * dy };
  }

  if (kind === 'line_intersection') {
    const p1 = pointMap.get(spec.p1 || '');
    const p2 = pointMap.get(spec.p2 || '');
    const p3 = pointMap.get(spec.p3 || '');
    const p4 = pointMap.get(spec.p4 || '');
    if (!p1 || !p2 || !p3 || !p4) return null;
    const d1x = p2.x - p1.x;
    const d1y = p2.y - p1.y;
    const d2x = p4.x - p3.x;
    const d2y = p4.y - p3.y;
    const denom = d1x * d2y - d1y * d2x;
    if (Math.abs(denom) < EPS) return null;
    const t = ((p3.x - p1.x) * d2y - (p3.y - p1.y) * d2x) / denom;
    return { x: p1.x + t * d1x, y: p1.y + t * d1y };
  }

  if (kind === 'tangent_point_at') {
    const center = pointMap.get(spec.center || spec.origin || '');
    const onC = pointMap.get(spec.onCircle || spec.p1 || '');
    const d = isFiniteNum(spec.dist) ? spec.dist : isFiniteNum(spec.length) ? spec.length : 4;
    if (!center || !onC) return null;
    const radial = unit(onC.x - center.x, onC.y - center.y);
    if (!radial) return null;
    const candA = { x: onC.x - radial.y * d, y: onC.y + radial.x * d }; // ccw
    const candB = { x: onC.x + radial.y * d, y: onC.y - radial.x * d }; // cw
    if (spec.side === 'cw') return candB;
    if (spec.side === 'ccw') return candA;
    return chooseCandidate([candA, candB], spec, pointMap);
  }

  if (kind === 'tangent_from') {
    const fromPt = pointMap.get(spec.from || spec.point || spec.p1 || '');
    const circle = resolveCircleRef(spec.circle, circleMap, pointMap);
    if (!fromPt || !circle) return null;
    const dx = fromPt.x - circle.cx;
    const dy = fromPt.y - circle.cy;
    const d = Math.hypot(dx, dy);
    if (d <= circle.r + 1e-4) return null;
    const baseAngle = Math.atan2(dy, dx);
    const alpha = Math.acos(circle.r / d);
    const cand1 = {
      x: circle.cx + circle.r * Math.cos(baseAngle + alpha),
      y: circle.cy + circle.r * Math.sin(baseAngle + alpha),
    };
    const cand2 = {
      x: circle.cx + circle.r * Math.cos(baseAngle - alpha),
      y: circle.cy + circle.r * Math.sin(baseAngle - alpha),
    };
    return chooseCandidate([cand1, cand2], spec, pointMap, fromPt);
  }

  if (kind === 'line_circle') {
    const p1 = pointMap.get(spec.p1 || spec.a || '');
    const p2 = pointMap.get(spec.p2 || spec.b || '');
    const circle = resolveCircleRef(spec.circle, circleMap, pointMap);
    if (!p1 || !p2 || !circle) return null;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const fx = p1.x - circle.cx;
    const fy = p1.y - circle.cy;
    const A = dx * dx + dy * dy;
    if (A < EPS) return null;
    const B = 2 * (fx * dx + fy * dy);
    const C = fx * fx + fy * fy - circle.r * circle.r;
    const disc = B * B - 4 * A * C;
    if (disc < -1e-4) return null;
    const sqrtDisc = Math.sqrt(Math.max(0, disc));
    const t1 = (-B - sqrtDisc) / (2 * A);
    const t2 = (-B + sqrtDisc) / (2 * A);
    const cand1 = { x: p1.x + t1 * dx, y: p1.y + t1 * dy };
    const cand2 = { x: p1.x + t2 * dx, y: p1.y + t2 * dy };
    return chooseCandidate([cand1, cand2], spec, pointMap, p1);
  }

  if (kind === 'circle_circle') {
    const c1 = resolveCircleRef(spec.circle1, circleMap, pointMap);
    const c2 = resolveCircleRef(spec.circle2, circleMap, pointMap);
    if (!c1 || !c2) return null;
    const dx = c2.cx - c1.cx;
    const dy = c2.cy - c1.cy;
    const d = Math.hypot(dx, dy);
    if (d < EPS || d > c1.r + c2.r + 1e-4 || d < Math.abs(c1.r - c2.r) - 1e-4) return null;
    const aLen = (c1.r * c1.r - c2.r * c2.r + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, c1.r * c1.r - aLen * aLen));
    const xm = c1.cx + (aLen * dx) / d;
    const ym = c1.cy + (aLen * dy) / d;
    const rx = (-dy * h) / d;
    const ry = (dx * h) / d;
    const cand1 = { x: xm + rx, y: ym + ry };
    const cand2 = { x: xm - rx, y: ym - ry };
    return chooseCandidate([cand1, cand2], spec, pointMap);
  }

  if (kind === 'perpendicular_offset') {
    const base = pointMap.get(spec.base || spec.from || '');
    const p1 = pointMap.get(spec.dirP1 || spec.p1 || '');
    const p2 = pointMap.get(spec.dirP2 || spec.p2 || '');
    const d = isFiniteNum(spec.dist) ? spec.dist : isFiniteNum(spec.length) ? spec.length : 3;
    if (!base || !p1 || !p2) return null;
    const u = unit(p2.x - p1.x, p2.y - p1.y);
    if (!u) return null;
    const candA = { x: base.x - u.y * d, y: base.y + u.x * d };
    const candB = { x: base.x + u.y * d, y: base.y - u.x * d };
    if (spec.side === 'cw') return candB;
    if (spec.side === 'ccw') return candA;
    return chooseCandidate([candA, candB], spec, pointMap);
  }

  if (kind === 'parallel_offset') {
    const base = pointMap.get(spec.base || spec.from || '');
    const p1 = pointMap.get(spec.dirP1 || spec.p1 || '');
    const p2 = pointMap.get(spec.dirP2 || spec.p2 || '');
    const d = isFiniteNum(spec.dist) ? spec.dist : isFiniteNum(spec.length) ? spec.length : 3;
    if (!base || !p1 || !p2) return null;
    const u = unit(p2.x - p1.x, p2.y - p1.y);
    if (!u) return null;
    return { x: base.x + u.x * d, y: base.y + u.y * d };
  }

  if (kind === 'circumcenter') {
    const A = pointMap.get(spec.pA || spec.p1 || '');
    const B = pointMap.get(spec.pB || spec.p2 || '');
    const C = pointMap.get(spec.pC || spec.p3 || '');
    if (!A || !B || !C) return null;
    const D = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
    if (Math.abs(D) < EPS) return null;
    const a2 = A.x * A.x + A.y * A.y;
    const b2 = B.x * B.x + B.y * B.y;
    const c2 = C.x * C.x + C.y * C.y;
    return {
      x: (a2 * (B.y - C.y) + b2 * (C.y - A.y) + c2 * (A.y - B.y)) / D,
      y: (a2 * (C.x - B.x) + b2 * (A.x - C.x) + c2 * (B.x - A.x)) / D,
    };
  }

  if (kind === 'centroid') {
    const A = pointMap.get(spec.pA || spec.p1 || '');
    const B = pointMap.get(spec.pB || spec.p2 || '');
    const C = pointMap.get(spec.pC || spec.p3 || '');
    if (!A || !B || !C) return null;
    return { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
  }

  return null;
}

export function resolveDiagramSpec(rawJson: string): ResolvedDiagram | null {
  let spec: DiagramSpec;
  try {
    spec = JSON.parse(rawJson) as DiagramSpec;
  } catch {
    return null;
  }
  if (!spec || typeof spec !== 'object') return null;

  const pointMap = new Map<string, ResolvedPoint>();
  const circleMap = new Map<string, ResolvedCircle>();

  const registerPoint = (p: DiagramPointSpec) => {
    if (!p || typeof p.id !== 'string' || !p.id.trim()) return;
    const id = p.id.trim();
    if (pointMap.has(id)) return;
    const pos = computePoint(p, pointMap, circleMap);
    if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) return;
    pointMap.set(id, {
      id,
      label: typeof p.label === 'string' ? p.label : id,
      x: pos.x,
      y: pos.y,
      labelPos: p.labelPos || 'auto',
      hidden: Boolean(p.hidden),
    });
  };

  const registerCircles = () => {
    for (const c of (spec.circles || []).slice(0, 20)) {
      if (!c || typeof c.id !== 'string' || circleMap.has(c.id)) continue;
      const center = pointMap.get(c.center);
      if (!center) continue;
      let r = isFiniteNum(c.radius) ? c.radius : isFiniteNum(c.r) ? c.r : NaN;
      if (!Number.isFinite(r) && c.through) {
        const throughPt = pointMap.get(c.through);
        if (throughPt) r = dist(center, throughPt);
      }
      if (!Number.isFinite(r) || r <= 0) continue;
      circleMap.set(c.id, {
        id: c.id,
        cx: center.x,
        cy: center.y,
        r,
        dashed: Boolean(c.dashed),
        color: typeof c.color === 'string' ? c.color : 'default',
      });
    }
  };

  const allPointSpecs = [...(spec.points || []), ...(spec.derived || [])].slice(0, MAX_ITEMS);

  // Multi-pass dependency resolution so points & circles can depend on each other in any order
  for (let pass = 0; pass < 5; pass++) {
    for (const p of allPointSpecs) {
      registerPoint(p);
    }
    registerCircles();
  }

  if (pointMap.size === 0 && circleMap.size === 0) return null;

  const segments: ResolvedSegment[] = [];
  const rawSegs: DiagramSegmentSpec[] = [
    ...(spec.segments || []),
    ...(spec.vectors || []).map(v => ({ ...v, arrow: true })),
  ].slice(0, MAX_ITEMS);

  for (const s of rawSegs) {
    const a = pointMap.get(s.from);
    const b = pointMap.get(s.to);
    if (!a || !b) continue;
    const u = unit(b.x - a.x, b.y - a.y);
    const extStart = isFiniteNum(s.extendStart) ? s.extendStart : 0;
    const extEnd = isFiniteNum(s.extendEnd) ? s.extendEnd : 0;
    const x1 = u ? a.x - u.x * extStart : a.x;
    const y1 = u ? a.y - u.y * extStart : a.y;
    const x2 = u ? b.x + u.x * extEnd : b.x;
    const y2 = u ? b.y + u.y * extEnd : b.y;
    segments.push({
      x1,
      y1,
      x2,
      y2,
      fromId: a.id,
      toId: b.id,
      dashed: Boolean(s.dashed),
      arrow: Boolean(s.arrow),
      color: typeof s.color === 'string' ? s.color : 'default',
      label: typeof s.label === 'string' ? s.label : undefined,
      strokeWidth: isFiniteNum(s.strokeWidth) ? s.strokeWidth : undefined,
    });
  }

  const polygons: ResolvedPolygon[] = [];
  for (const poly of (spec.polygons || []).slice(0, 20)) {
    if (!Array.isArray(poly.points) || poly.points.length < 3) continue;
    const pts: Vec2[] = [];
    for (const pid of poly.points) {
      const pt = pointMap.get(pid);
      if (pt) pts.push({ x: pt.x, y: pt.y });
    }
    if (pts.length >= 3) {
      polygons.push({
        pts,
        fill: typeof poly.fill === 'string' ? poly.fill : 'subtle',
        color: typeof poly.color === 'string' ? poly.color : 'default',
        dashed: Boolean(poly.dashed),
      });
    }
  }

  const rightAngles: ResolvedRightAngle[] = [];
  for (const ra of (spec.rightAngles || []).slice(0, 20)) {
    const v = pointMap.get(ra.vertex);
    const p1 = pointMap.get(ra.p1);
    const p2 = pointMap.get(ra.p2);
    if (!v || !p1 || !p2) continue;
    const u1 = unit(p1.x - v.x, p1.y - v.y);
    const u2 = unit(p2.x - v.x, p2.y - v.y);
    if (!u1 || !u2) continue;
    rightAngles.push({
      vx: v.x,
      vy: v.y,
      u1x: u1.x,
      u1y: u1.y,
      u2x: u2.x,
      u2y: u2.y,
      size: isFiniteNum(ra.size) ? ra.size : 14,
    });
  }

  const angleArcs: ResolvedAngleArc[] = [];
  for (const arc of (spec.angleArcs || []).slice(0, 20)) {
    const v = pointMap.get(arc.vertex);
    const p1 = pointMap.get(arc.p1);
    const p2 = pointMap.get(arc.p2);
    if (!v || !p1 || !p2) continue;
    angleArcs.push({
      vx: v.x,
      vy: v.y,
      a1: Math.atan2(p1.y - v.y, p1.x - v.x),
      a2: Math.atan2(p2.y - v.y, p2.x - v.x),
      radius: isFiniteNum(arc.radius) ? arc.radius : 26,
      label: typeof arc.label === 'string' ? arc.label : undefined,
      color: typeof arc.color === 'string' ? arc.color : 'accent',
    });
  }

  // Compute exact bounding box over all points, circles, and extended segments
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const include = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };

  for (const pt of pointMap.values()) include(pt.x, pt.y);
  for (const c of circleMap.values()) {
    include(c.cx - c.r, c.cy - c.r);
    include(c.cx + c.r, c.cy + c.r);
  }
  for (const s of segments) {
    include(s.x1, s.y1);
    include(s.x2, s.y2);
  }

  if (!Number.isFinite(minX)) {
    minX = -5;
    maxX = 5;
    minY = -5;
    maxY = 5;
  }
  if (maxX - minX < 1e-3) {
    minX -= 2;
    maxX += 2;
  }
  if (maxY - minY < 1e-3) {
    minY -= 2;
    maxY += 2;
  }

  return {
    title: typeof spec.title === 'string' ? spec.title.trim() : 'Hình vẽ minh họa',
    points: Array.from(pointMap.values()),
    circles: Array.from(circleMap.values()),
    segments,
    polygons,
    rightAngles,
    angleArcs,
    showAxes: Boolean(spec.showAxes),
    bounds: { minX, maxX, minY, maxY },
  };
}
