import { useEffect, useMemo, useRef } from 'react';
import {
  ChannelSegment,
  DiagramCallout,
  FlowRoute,
  HEAT_COLORS,
  HeatCell,
  INLET_START_X,
  MID_Y,
  OUTLET_END_X,
  PLATE_H,
  PLATE_W,
  PLATE_X,
  PLATE_Y,
  VIEWBOX_H,
  VIEWBOX_W,
} from '../geometry';

interface CoolingPlateDiagramProps {
  figLabel?: string;
  title: string;
  clipId: string;
  heatCells: HeatCell[];
  segments: ChannelSegment[];
  routes: FlowRoute[];
  callouts?: DiagramCallout[];
  flowSpeed?: number;
}

const DOT_RADIUS = 1.95;
const WALL_COLOR = '#27272A';
const CHANNEL_INTERIOR = '#EFF6FF';
const CENTERLINE_COLOR = '#60A5FA';
const DOT_COLOR = '#1D4ED8';

interface DotInstance {
  routeIndex: number;
  basePhase: number;
  circle: SVGCircleElement | null;
}

export function CoolingPlateDiagram({
  figLabel,
  title,
  clipId,
  heatCells,
  segments,
  routes,
  callouts = [],
  flowSpeed = 56,
}: CoolingPlateDiagramProps) {
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const dotRefs = useRef<(SVGCircleElement | null)[]>([]);

  const dotSpecs = useMemo(() => {
    const specs: { routeIndex: number; basePhase: number; key: string }[] = [];
    routes.forEach((route, routeIndex) => {
      for (let i = 0; i < route.dotCount; i += 1) {
        const basePhase = (route.phaseOffset + i / route.dotCount) % 1;
        specs.push({
          routeIndex,
          basePhase,
          key: `${route.id}-dot-${i}`,
        });
      }
    });
    return specs;
  }, [routes]);

  useEffect(() => {
    const paths = pathRefs.current;
    const lengths = routes.map((_, index) => {
      const el = paths[index];
      return el ? el.getTotalLength() : 0;
    });

    const instances: DotInstance[] = dotSpecs.map((spec, idx) => ({
      routeIndex: spec.routeIndex,
      basePhase: spec.basePhase,
      circle: dotRefs.current[idx] ?? null,
    }));

    const placeDots = (elapsedDistance: number) => {
      for (let i = 0; i < instances.length; i += 1) {
        const inst = instances[i];
        const pathEl = paths[inst.routeIndex];
        const totalLength = lengths[inst.routeIndex];
        const circle = inst.circle;

        if (!pathEl || !circle || totalLength <= 0) {
          continue;
        }

        const distance = (inst.basePhase * totalLength + elapsedDistance) % totalLength;
        const point = pathEl.getPointAtLength(distance);
        circle.setAttribute('cx', point.x.toFixed(2));
        circle.setAttribute('cy', point.y.toFixed(2));
      }
    };

    placeDots(0);

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      return undefined;
    }

    let frameId = 0;
    let lastTime = performance.now();
    let elapsedDistance = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsedDistance += dt * flowSpeed;
      placeDots(elapsedDistance);
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [routes, dotSpecs, flowSpeed]);

  return (
    <figure className="flex flex-col items-center w-full">
      <figcaption className="mb-3 flex items-baseline gap-2 text-center">
        {figLabel && (
          <span className="text-[12px] font-medium tracking-[0.02em] text-zinc-400">
            {figLabel}
          </span>
        )}
        <span className="text-[15px] font-medium tracking-[-0.01em] text-zinc-900">
          {title}
        </span>
      </figcaption>

      <div className="w-full">
        <svg
          viewBox={`0 -14 ${VIEWBOX_W} ${VIEWBOX_H + 28}`}
          className="block w-full h-auto"
          role="img"
          aria-label={`${title} cold plate schematic with top-down coolant channels and imposed heat-input grid`}
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={PLATE_X} y={PLATE_Y} width={PLATE_W} height={PLATE_H} />
            </clipPath>
          </defs>

          {/* White plate backing */}
          <rect
            x={PLATE_X}
            y={PLATE_Y}
            width={PLATE_W}
            height={PLATE_H}
            fill="#FFFFFF"
          />

          {/* Discrete flat rectangular heat-generation mosaic underneath channels */}
          <g clipPath={`url(#${clipId})`}>
            {heatCells.map((cell) => {
              const style = HEAT_COLORS[cell.level];
              return (
                <rect
                  key={cell.key}
                  x={cell.x}
                  y={cell.y}
                  width={cell.width}
                  height={cell.height}
                  fill={style.fill}
                  fillOpacity={style.opacity}
                  stroke="#27272A"
                  strokeOpacity={0.11}
                  strokeWidth={0.4}
                />
              );
            })}
          </g>

          {/* Thin dark-grey rectangular cold plate outer boundary */}
          <rect
            x={PLATE_X}
            y={PLATE_Y}
            width={PLATE_W}
            height={PLATE_H}
            fill="none"
            stroke={WALL_COLOR}
            strokeWidth={1.5}
          />

          {/* Channel Pass 1: Fused dark-grey outer walls */}
          <g fill="none" stroke={WALL_COLOR} strokeLinejoin="round">
            {segments.map((seg) => (
              <path
                key={`${seg.id}-wall`}
                d={seg.d}
                strokeWidth={seg.outerWidth}
                strokeLinecap={seg.cap ?? 'round'}
              />
            ))}
          </g>

          {/* Channel Pass 2: Crisp light-blue channel interiors */}
          <g fill="none" stroke={CHANNEL_INTERIOR} strokeLinejoin="round">
            {segments.map((seg) => (
              <path
                key={`${seg.id}-inner`}
                d={seg.d}
                strokeWidth={seg.innerWidth}
                strokeLinecap={seg.cap ?? 'round'}
              />
            ))}
          </g>

          {/* Channel Pass 3: Fine blue coolant centerline guide */}
          <g
            fill="none"
            stroke={CENTERLINE_COLOR}
            strokeWidth={0.85}
            strokeOpacity={0.68}
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            {segments.map((seg) => (
              <path key={`${seg.id}-line`} d={seg.d} />
            ))}
          </g>

          {/* Hidden exact flow routes for path-length sampling */}
          <g aria-hidden="true">
            {routes.map((route, idx) => (
              <path
                key={route.id}
                ref={(el) => {
                  pathRefs.current[idx] = el;
                }}
                d={route.d}
                fill="none"
                stroke="none"
              />
            ))}
          </g>

          {/* Moving uniform solid blue circular coolant markers */}
          <g aria-hidden="true">
            {dotSpecs.map((spec, idx) => (
              <circle
                key={spec.key}
                ref={(el) => {
                  dotRefs.current[idx] = el;
                }}
                r={DOT_RADIUS}
                fill={DOT_COLOR}
              />
            ))}
          </g>

          {/* Minimal port labels and directional arrowheads outside the plate */}
          <g fill={WALL_COLOR} stroke={WALL_COLOR} strokeWidth={1.1}>
            <line x1={12} y1={MID_Y} x2={27} y2={MID_Y} />
            <polygon points={`31,${MID_Y} 24,${MID_Y - 3.5} 24,${MID_Y + 3.5}`} stroke="none" />

            <line x1={OUTLET_END_X + 4} y1={MID_Y} x2={541} y2={MID_Y} />
            <polygon points={`547,${MID_Y} 540,${MID_Y - 3.5} 540,${MID_Y + 3.5}`} stroke="none" />
          </g>

          <text
            x={INLET_START_X + 4}
            y={MID_Y - 18}
            textAnchor="middle"
            fontSize={12}
            fontWeight={500}
            fill="#3F3F46"
          >
            Inlet
          </text>

          <text
            x={OUTLET_END_X - 4}
            y={MID_Y - 18}
            textAnchor="middle"
            fontSize={12}
            fontWeight={500}
            fill="#3F3F46"
          >
            Outlet
          </text>

          {/* Engineering callouts (Cooling Veins only) */}
          {callouts.length > 0 && (
            <g aria-hidden="true">
              {callouts.map((c) => {
                const elbow = c.elbowY !== undefined ? c.elbowY : c.labelY < PLATE_Y ? c.labelY + 8 : c.labelY - 14;
                const pathD = `M ${c.targetX} ${c.targetY} L ${c.targetX} ${elbow} L ${c.labelX} ${elbow}`;
                return (
                  <g key={c.id}>
                    <path
                      d={pathD}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth={2.5}
                      strokeOpacity={0.78}
                      strokeLinejoin="round"
                    />
                    <path
                      d={pathD}
                      fill="none"
                      stroke="#52525B"
                      strokeWidth={0.85}
                      strokeLinejoin="round"
                    />
                    <circle cx={c.targetX} cy={c.targetY} r={1.8} fill="#27272A" />
                    <text
                      x={c.labelX}
                      y={c.labelY}
                      textAnchor={c.align ?? 'middle'}
                      fontSize={11.5}
                      fontWeight={500}
                      fill="#3F3F46"
                    >
                      {c.label}
                    </text>
                  </g>
                );
              })}
            </g>
          )}
        </svg>
      </div>
    </figure>
  );
}
