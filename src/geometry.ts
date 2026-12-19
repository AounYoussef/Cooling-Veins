export type HeatLevel = 'low' | 'medium' | 'high';

export interface HeatCell {
  key: string;
  x: number;
  y: number;
  width: number;
  height: number;
  level: HeatLevel;
}

export interface ChannelSegment {
  id: string;
  d: string;
  outerWidth: number;
  innerWidth: number;
  cap?: 'butt' | 'round' | 'square';
}

export interface FlowRoute {
  id: string;
  d: string;
  dotCount: number;
  phaseOffset: number;
}

export interface DiagramCallout {
  id: string;
  label: string;
  labelX: number;
  labelY: number;
  targetX: number;
  targetY: number;
  align?: 'start' | 'middle' | 'end';
  elbowY?: number;
}

export const VIEWBOX_W = 560;
export const VIEWBOX_H = 340;

export const PLATE_X = 70;
export const PLATE_Y = 40;
export const PLATE_W = 420;
export const PLATE_H = 260;
export const MID_Y = PLATE_Y + PLATE_H / 2; // 170

export const INLET_START_X = 36;
export const OUTLET_END_X = 524;

// Fine 42 × 26 mosaic = 1,092 exact 10 × 10 px flat tiles
export const HEAT_GRID_COLS = 42;
export const HEAT_GRID_ROWS = 26;

export const HEAT_COLORS: Record<HeatLevel, { fill: string; opacity: number; label: string }> = {
  low: { fill: '#93C5FD', opacity: 0.62, label: 'Low' },
  medium: { fill: '#FDE047', opacity: 0.56, label: 'Medium' },
  high: { fill: '#F87171', opacity: 0.66, label: 'High' },
};

// Exact symmetric redistribution on 1,092 tiles:
// 260 High (red) + 572 Medium (yellow) + 260 Low (blue).
const HOTSPOT_HIGH_MAX_DIST = 0.551;
const HOTSPOT_LOW_MIN_DIST = 0.980;

function sampleHeatLevelAtPoint(x: number, y: number): HeatLevel {
  const nx = (x - (PLATE_X + PLATE_W / 2)) / (PLATE_W / 2);
  const ny = (y - (PLATE_Y + PLATE_H / 2)) / (PLATE_H / 2);
  const distance = Math.hypot(nx, ny);

  if (distance <= HOTSPOT_HIGH_MAX_DIST) {
    return 'high';
  }
  if (distance >= HOTSPOT_LOW_MIN_DIST) {
    return 'low';
  }
  return 'medium';
}

export function buildHeatGrid(): HeatCell[] {
  const cellW = PLATE_W / HEAT_GRID_COLS;
  const cellH = PLATE_H / HEAT_GRID_ROWS;
  const cells: HeatCell[] = [];

  for (let row = 0; row < HEAT_GRID_ROWS; row += 1) {
    for (let col = 0; col < HEAT_GRID_COLS; col += 1) {
      const cx = PLATE_X + (col + 0.5) * cellW;
      const cy = PLATE_Y + (row + 0.5) * cellH;
      cells.push({
        key: `${row}-${col}`,
        x: PLATE_X + col * cellW,
        y: PLATE_Y + row * cellH,
        width: cellW,
        height: cellH,
        level: sampleHeatLevelAtPoint(cx, cy),
      });
    }
  }

  return cells;
}

// ---------- LEFT PLATE: Conventional parallel-channel design ----------

const PARALLEL_X_IN = 96;
const PARALLEL_X_OUT = 464;
const PARALLEL_YS = [74, 106, 138, 170, 202, 234, 266];

export const CONVENTIONAL_SEGMENTS: ChannelSegment[] = [
  {
    id: 'conv-inlet-stub',
    d: `M ${INLET_START_X} ${MID_Y} L ${PLATE_X + 2} ${MID_Y}`,
    outerWidth: 16,
    innerWidth: 13,
    cap: 'butt',
  },
  {
    id: 'conv-inlet-feed',
    d: `M ${PLATE_X} ${MID_Y} L ${PARALLEL_X_IN} ${MID_Y}`,
    outerWidth: 16,
    innerWidth: 13,
    cap: 'round',
  },
  {
    id: 'conv-outlet-feed',
    d: `M ${PARALLEL_X_OUT} ${MID_Y} L ${PLATE_X + PLATE_W} ${MID_Y}`,
    outerWidth: 16,
    innerWidth: 13,
    cap: 'round',
  },
  {
    id: 'conv-outlet-stub',
    d: `M ${PLATE_X + PLATE_W - 2} ${MID_Y} L ${OUTLET_END_X} ${MID_Y}`,
    outerWidth: 16,
    innerWidth: 13,
    cap: 'butt',
  },
  {
    id: 'conv-inlet-manifold',
    d: `M ${PARALLEL_X_IN} ${PARALLEL_YS[0]} L ${PARALLEL_X_IN} ${PARALLEL_YS[PARALLEL_YS.length - 1]}`,
    outerWidth: 14,
    innerWidth: 11,
    cap: 'square',
  },
  {
    id: 'conv-outlet-manifold',
    d: `M ${PARALLEL_X_OUT} ${PARALLEL_YS[0]} L ${PARALLEL_X_OUT} ${PARALLEL_YS[PARALLEL_YS.length - 1]}`,
    outerWidth: 14,
    innerWidth: 11,
    cap: 'square',
  },
  ...PARALLEL_YS.map((y, idx) => ({
    id: `conv-ch-${idx}`,
    d: `M ${PARALLEL_X_IN} ${y} L ${PARALLEL_X_OUT} ${y}`,
    outerWidth: 11.5,
    innerWidth: 8.5,
    cap: 'round' as const,
  })),
];

export const CONVENTIONAL_ROUTES: FlowRoute[] = PARALLEL_YS.map((y, idx) => ({
  id: `conv-route-${idx}`,
  d: `M ${INLET_START_X} ${MID_Y} L ${PARALLEL_X_IN} ${MID_Y} L ${PARALLEL_X_IN} ${y} L ${PARALLEL_X_OUT} ${y} L ${PARALLEL_X_OUT} ${MID_Y} L ${OUTLET_END_X} ${MID_Y}`,
  dotCount: 4,
  phaseOffset: ((idx * 3) % PARALLEL_YS.length) / (PARALLEL_YS.length * 4),
}));

// ---------- RIGHT PLATE: Cooling Veins (terminated supply spine, 3 branch levels, perimeter return) ----------

// Four symmetric primary branch pairs along the supply spine.
// The spine TERMINATES at x = 384 (80 px solid gap before the right return collector at x = 464).
const PRIMARY_XS = [144, 224, 304, 384];

const PRIMARY_SPLIT_TOP_Y = 134;
const PRIMARY_SPLIT_BOT_Y = 206;

const SECONDARY_DX = 16;
const SECONDARY_ELBOW_TOP_Y = 118;
const SECONDARY_ELBOW_BOT_Y = 222;
const SECONDARY_SPLIT_TOP_Y = 98;
const SECONDARY_SPLIT_BOT_Y = 242;

const TERTIARY_DX = 8;
const TERTIARY_ELBOW_TOP_Y = 88;
const TERTIARY_ELBOW_BOT_Y = 252;

const RETURN_TOP_Y = 60;
const RETURN_BOT_Y = 280;
const RETURN_RIGHT_X = 464;
const RETURN_START_X = PRIMARY_XS[0] - SECONDARY_DX - TERTIARY_DX; // 120

const W_SPINE = [
  { outer: 18, inner: 14.5 },
  { outer: 15.5, inner: 12 },
  { outer: 13, inner: 9.5 },
  { outer: 11, inner: 7.8 },
];
const W_PRIMARY = { outer: 12, inner: 8.8 };
const W_SECONDARY = { outer: 9.6, inner: 6.8 };
const W_TERTIARY = { outer: 7.6, inner: 5.2 };
const W_RETURN = [
  { outer: 9.6, inner: 6.8 },
  { outer: 11.6, inner: 8.6 },
  { outer: 13.6, inner: 10.4 },
  { outer: 15.6, inner: 12.2 },
];
const W_OUTLET = { outer: 18, inner: 14.5 };

function buildVeinSegments(): ChannelSegment[] {
  const segments: ChannelSegment[] = [
    {
      id: 'vein-inlet-stub',
      d: `M ${INLET_START_X} ${MID_Y} L ${PLATE_X + 2} ${MID_Y}`,
      outerWidth: W_SPINE[0].outer,
      innerWidth: W_SPINE[0].inner,
      cap: 'butt',
    },
    {
      id: 'vein-spine-0',
      d: `M ${PLATE_X} ${MID_Y} L ${PRIMARY_XS[0]} ${MID_Y}`,
      outerWidth: W_SPINE[0].outer,
      innerWidth: W_SPINE[0].inner,
      cap: 'round',
    },
    {
      id: 'vein-spine-1',
      d: `M ${PRIMARY_XS[0]} ${MID_Y} L ${PRIMARY_XS[1]} ${MID_Y}`,
      outerWidth: W_SPINE[1].outer,
      innerWidth: W_SPINE[1].inner,
      cap: 'round',
    },
    {
      id: 'vein-spine-2',
      d: `M ${PRIMARY_XS[1]} ${MID_Y} L ${PRIMARY_XS[2]} ${MID_Y}`,
      outerWidth: W_SPINE[2].outer,
      innerWidth: W_SPINE[2].inner,
      cap: 'round',
    },
    {
      id: 'vein-spine-3',
      d: `M ${PRIMARY_XS[2]} ${MID_Y} L ${PRIMARY_XS[3]} ${MID_Y}`,
      outerWidth: W_SPINE[3].outer,
      innerWidth: W_SPINE[3].inner,
      cap: 'round',
    },
    {
      id: 'vein-ret-top-0',
      d: `M ${RETURN_START_X} ${RETURN_TOP_Y} L ${PRIMARY_XS[1] - SECONDARY_DX - TERTIARY_DX} ${RETURN_TOP_Y}`,
      outerWidth: W_RETURN[0].outer,
      innerWidth: W_RETURN[0].inner,
      cap: 'round',
    },
    {
      id: 'vein-ret-top-1',
      d: `M ${PRIMARY_XS[1] - SECONDARY_DX - TERTIARY_DX} ${RETURN_TOP_Y} L ${PRIMARY_XS[2] - SECONDARY_DX - TERTIARY_DX} ${RETURN_TOP_Y}`,
      outerWidth: W_RETURN[1].outer,
      innerWidth: W_RETURN[1].inner,
      cap: 'round',
    },
    {
      id: 'vein-ret-top-2',
      d: `M ${PRIMARY_XS[2] - SECONDARY_DX - TERTIARY_DX} ${RETURN_TOP_Y} L ${PRIMARY_XS[3] - SECONDARY_DX - TERTIARY_DX} ${RETURN_TOP_Y}`,
      outerWidth: W_RETURN[2].outer,
      innerWidth: W_RETURN[2].inner,
      cap: 'round',
    },
    {
      id: 'vein-ret-top-3',
      d: `M ${PRIMARY_XS[3] - SECONDARY_DX - TERTIARY_DX} ${RETURN_TOP_Y} L ${RETURN_RIGHT_X} ${RETURN_TOP_Y}`,
      outerWidth: W_RETURN[3].outer,
      innerWidth: W_RETURN[3].inner,
      cap: 'round',
    },
    {
      id: 'vein-ret-bot-0',
      d: `M ${RETURN_START_X} ${RETURN_BOT_Y} L ${PRIMARY_XS[1] - SECONDARY_DX - TERTIARY_DX} ${RETURN_BOT_Y}`,
      outerWidth: W_RETURN[0].outer,
      innerWidth: W_RETURN[0].inner,
      cap: 'round',
    },
    {
      id: 'vein-ret-bot-1',
      d: `M ${PRIMARY_XS[1] - SECONDARY_DX - TERTIARY_DX} ${RETURN_BOT_Y} L ${PRIMARY_XS[2] - SECONDARY_DX - TERTIARY_DX} ${RETURN_BOT_Y}`,
      outerWidth: W_RETURN[1].outer,
      innerWidth: W_RETURN[1].inner,
      cap: 'round',
    },
    {
      id: 'vein-ret-bot-2',
      d: `M ${PRIMARY_XS[2] - SECONDARY_DX - TERTIARY_DX} ${RETURN_BOT_Y} L ${PRIMARY_XS[3] - SECONDARY_DX - TERTIARY_DX} ${RETURN_BOT_Y}`,
      outerWidth: W_RETURN[2].outer,
      innerWidth: W_RETURN[2].inner,
      cap: 'round',
    },
    {
      id: 'vein-ret-bot-3',
      d: `M ${PRIMARY_XS[3] - SECONDARY_DX - TERTIARY_DX} ${RETURN_BOT_Y} L ${RETURN_RIGHT_X} ${RETURN_BOT_Y}`,
      outerWidth: W_RETURN[3].outer,
      innerWidth: W_RETURN[3].inner,
      cap: 'round',
    },
    {
      id: 'vein-ret-right-top',
      d: `M ${RETURN_RIGHT_X} ${RETURN_TOP_Y} L ${RETURN_RIGHT_X} ${MID_Y}`,
      outerWidth: W_RETURN[3].outer,
      innerWidth: W_RETURN[3].inner,
      cap: 'round',
    },
    {
      id: 'vein-ret-right-bot',
      d: `M ${RETURN_RIGHT_X} ${RETURN_BOT_Y} L ${RETURN_RIGHT_X} ${MID_Y}`,
      outerWidth: W_RETURN[3].outer,
      innerWidth: W_RETURN[3].inner,
      cap: 'round',
    },
    {
      id: 'vein-outlet-feed',
      d: `M ${RETURN_RIGHT_X} ${MID_Y} L ${PLATE_X + PLATE_W} ${MID_Y}`,
      outerWidth: W_OUTLET.outer,
      innerWidth: W_OUTLET.inner,
      cap: 'round',
    },
    {
      id: 'vein-outlet-stub',
      d: `M ${PLATE_X + PLATE_W - 2} ${MID_Y} L ${OUTLET_END_X} ${MID_Y}`,
      outerWidth: W_OUTLET.outer,
      innerWidth: W_OUTLET.inner,
      cap: 'butt',
    },
  ];

  PRIMARY_XS.forEach((px, pIdx) => {
    segments.push(
      {
        id: `vein-pri-top-${pIdx}`,
        d: `M ${px} ${MID_Y} L ${px} ${PRIMARY_SPLIT_TOP_Y}`,
        outerWidth: W_PRIMARY.outer,
        innerWidth: W_PRIMARY.inner,
        cap: 'round',
      },
      {
        id: `vein-pri-bot-${pIdx}`,
        d: `M ${px} ${MID_Y} L ${px} ${PRIMARY_SPLIT_BOT_Y}`,
        outerWidth: W_PRIMARY.outer,
        innerWidth: W_PRIMARY.inner,
        cap: 'round',
      },
    );

    ([-1, 1] as const).forEach((sSide) => {
      const sx = px + sSide * SECONDARY_DX;
      const sKey = sSide < 0 ? 'l' : 'r';

      segments.push(
        {
          id: `vein-sec-top-${pIdx}-${sKey}`,
          d: `M ${px} ${PRIMARY_SPLIT_TOP_Y} L ${sx} ${SECONDARY_ELBOW_TOP_Y} L ${sx} ${SECONDARY_SPLIT_TOP_Y}`,
          outerWidth: W_SECONDARY.outer,
          innerWidth: W_SECONDARY.inner,
          cap: 'round',
        },
        {
          id: `vein-sec-bot-${pIdx}-${sKey}`,
          d: `M ${px} ${PRIMARY_SPLIT_BOT_Y} L ${sx} ${SECONDARY_ELBOW_BOT_Y} L ${sx} ${SECONDARY_SPLIT_BOT_Y}`,
          outerWidth: W_SECONDARY.outer,
          innerWidth: W_SECONDARY.inner,
          cap: 'round',
        },
      );

      ([-1, 1] as const).forEach((tSide) => {
        const tx = sx + tSide * TERTIARY_DX;
        const tKey = tSide < 0 ? 'l' : 'r';

        segments.push(
          {
            id: `vein-ter-top-${pIdx}-${sKey}-${tKey}`,
            d: `M ${sx} ${SECONDARY_SPLIT_TOP_Y} L ${tx} ${TERTIARY_ELBOW_TOP_Y} L ${tx} ${RETURN_TOP_Y}`,
            outerWidth: W_TERTIARY.outer,
            innerWidth: W_TERTIARY.inner,
            cap: 'round',
          },
          {
            id: `vein-ter-bot-${pIdx}-${sKey}-${tKey}`,
            d: `M ${sx} ${SECONDARY_SPLIT_BOT_Y} L ${tx} ${TERTIARY_ELBOW_BOT_Y} L ${tx} ${RETURN_BOT_Y}`,
            outerWidth: W_TERTIARY.outer,
            innerWidth: W_TERTIARY.inner,
            cap: 'round',
          },
        );
      });
    });
  });

  return segments;
}

export const VEIN_SEGMENTS: ChannelSegment[] = buildVeinSegments();

// Compute dot allocation directly from the red/yellow/blue tiles beneath each branch:
// more red tiles under a branch → denser coolant markers directed into that branch.
function computeBranchDotCount(points: [number, number][]): number {
  let redHits = 0;
  let totalSamples = 0;

  for (let i = 0; i < points.length - 1; i += 1) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const steps = 6;
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const level = sampleHeatLevelAtPoint(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t);
      if (level === 'high') {
        redHits += 1;
      }
      totalSamples += 1;
    }
  }

  const redFraction = redHits / totalSamples;
  if (redFraction >= 0.48) {
    return 4; // core hotspot branches receive the heaviest coolant stream
  }
  if (redFraction >= 0.30) {
    return 3; // mid-hotspot branches receive elevated coolant flow
  }
  return 1; // cooler outer edge branches stay active with lighter flow
}

function buildVeinRoutes(): FlowRoute[] {
  const routes: FlowRoute[] = [];
  let routeIndex = 0;

  PRIMARY_XS.forEach((px) => {
    ([-1, 1] as const).forEach((sSide) => {
      const sx = px + sSide * SECONDARY_DX;
      ([-1, 1] as const).forEach((tSide) => {
        const tx = sx + tSide * TERTIARY_DX;

        const topBranchPoints: [number, number][] = [
          [px, MID_Y],
          [px, PRIMARY_SPLIT_TOP_Y],
          [sx, SECONDARY_ELBOW_TOP_Y],
          [sx, SECONDARY_SPLIT_TOP_Y],
          [tx, TERTIARY_ELBOW_TOP_Y],
          [tx, RETURN_TOP_Y],
        ];
        const topDots = computeBranchDotCount(topBranchPoints);
        routes.push({
          id: `vein-route-top-${px}-${sSide}-${tSide}`,
          d: `M ${INLET_START_X} ${MID_Y} L ${px} ${MID_Y} L ${px} ${PRIMARY_SPLIT_TOP_Y} L ${sx} ${SECONDARY_ELBOW_TOP_Y} L ${sx} ${SECONDARY_SPLIT_TOP_Y} L ${tx} ${TERTIARY_ELBOW_TOP_Y} L ${tx} ${RETURN_TOP_Y} L ${RETURN_RIGHT_X} ${RETURN_TOP_Y} L ${RETURN_RIGHT_X} ${MID_Y} L ${OUTLET_END_X} ${MID_Y}`,
          dotCount: topDots,
          phaseOffset: ((routeIndex * 0.6180339) % 1) / topDots,
        });
        routeIndex += 1;

        const botBranchPoints: [number, number][] = [
          [px, MID_Y],
          [px, PRIMARY_SPLIT_BOT_Y],
          [sx, SECONDARY_ELBOW_BOT_Y],
          [sx, SECONDARY_SPLIT_BOT_Y],
          [tx, TERTIARY_ELBOW_BOT_Y],
          [tx, RETURN_BOT_Y],
        ];
        const botDots = computeBranchDotCount(botBranchPoints);
        routes.push({
          id: `vein-route-bot-${px}-${sSide}-${tSide}`,
          d: `M ${INLET_START_X} ${MID_Y} L ${px} ${MID_Y} L ${px} ${PRIMARY_SPLIT_BOT_Y} L ${sx} ${SECONDARY_ELBOW_BOT_Y} L ${sx} ${SECONDARY_SPLIT_BOT_Y} L ${tx} ${TERTIARY_ELBOW_BOT_Y} L ${tx} ${RETURN_BOT_Y} L ${RETURN_RIGHT_X} ${RETURN_BOT_Y} L ${RETURN_RIGHT_X} ${MID_Y} L ${OUTLET_END_X} ${MID_Y}`,
          dotCount: botDots,
          phaseOffset: (((routeIndex * 0.6180339) + 0.37) % 1) / botDots,
        });
        routeIndex += 1;
      });
    });
  });

  return routes;
}

export const VEIN_ROUTES: FlowRoute[] = buildVeinRoutes();

export const VEIN_CALLOUTS: DiagramCallout[] = [
  {
    id: 'vein-return',
    label: 'Perimeter return collector',
    labelX: 280,
    labelY: 10,
    targetX: 280,
    targetY: 54,
    elbowY: 18,
  },
  {
    id: 'vein-spine',
    label: 'Supply spine',
    labelX: 104,
    labelY: 334,
    targetX: 104,
    targetY: 179,
    elbowY: 318,
  },
  {
    id: 'vein-branches',
    label: 'Hierarchical branches',
    labelX: 304,
    labelY: 334,
    targetX: 304,
    targetY: 206,
    elbowY: 318,
  },
];
