import { useMemo } from 'react';
import { CoolingPlateDiagram } from './components/CoolingPlateDiagram';
import {
  buildHeatGrid,
  CONVENTIONAL_ROUTES,
  CONVENTIONAL_SEGMENTS,
  HEAT_COLORS,
  HeatLevel,
  VEIN_CALLOUTS,
  VEIN_ROUTES,
  VEIN_SEGMENTS,
} from './geometry';

const HEAT_LEGEND_ORDER: HeatLevel[] = ['low', 'medium', 'high'];

export default function App() {
  const heatCells = useMemo(() => buildHeatGrid(), []);

  return (
    <main className="min-h-screen bg-white text-zinc-800 flex flex-col justify-center">
      <div className="w-full max-w-[1240px] mx-auto px-6 sm:px-8 py-8 md:py-12">
        {/* Clean textbook title bar with ATAST Member emblem */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-zinc-200">
          <div className="flex items-center gap-3.5">
            <img
              src="./assets/aistudio/images_24f735a9.jpg"
              alt="ATAST Member"
              title="Tunisian Association for the Future of Sciences and Technology"
              className="h-12 w-12 rounded-full object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="leading-tight">
              <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-zinc-900 whitespace-nowrap">
                Cooling Veins
              </h1>
              <p className="mt-0.5 text-[12.5px] text-zinc-500 whitespace-nowrap">
                ATAST <span aria-hidden="true">·</span> by Youssef Aoun
              </p>
            </div>
          </div>

          <p className="text-[13px] text-zinc-500 whitespace-nowrap">
            Heat distribution: <span className="font-medium text-zinc-800">Central hotspot</span>
          </p>
        </header>

        {/* Two equal side-by-side top-down cold plate views */}
        <section
          aria-label="Cold plate channel comparison"
          className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-0 lg:divide-x lg:divide-zinc-200 py-8 md:py-11"
        >
          <div className="lg:pr-7">
            <CoolingPlateDiagram
              figLabel="Fig. 1"
              title="Conventional design"
              clipId="plate-clip-conventional"
              heatCells={heatCells}
              segments={CONVENTIONAL_SEGMENTS}
              routes={CONVENTIONAL_ROUTES}
            />
          </div>

          <div className="lg:pl-7">
            <CoolingPlateDiagram
              figLabel="Fig. 2"
              title="Cooling Veins"
              clipId="plate-clip-veins"
              heatCells={heatCells}
              segments={VEIN_SEGMENTS}
              routes={VEIN_ROUTES}
              callouts={VEIN_CALLOUTS}
            />
          </div>
        </section>

        {/* Quiet textbook legend and honest conceptual note */}
        <footer className="flex flex-col gap-2 pt-5 border-t border-zinc-200 text-[12px] text-zinc-600">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="text-zinc-800 font-medium">Imposed heat input:</span>
              {HEAT_LEGEND_ORDER.map((level) => {
                const swatch = HEAT_COLORS[level];
                return (
                  <span key={level} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <svg width={12} height={12} aria-hidden="true" className="block shrink-0">
                      <rect
                        x={0.5}
                        y={0.5}
                        width={11}
                        height={11}
                        fill={swatch.fill}
                        fillOpacity={swatch.opacity}
                        stroke="#27272A"
                        strokeOpacity={0.35}
                        strokeWidth={0.75}
                      />
                    </svg>
                    <span>{swatch.label}</span>
                  </span>
                );
              })}
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap pl-3 sm:border-l sm:border-zinc-200">
                <svg width={12} height={12} aria-hidden="true" className="block shrink-0">
                  <circle cx={6} cy={6} r={2.8} fill="#1D4ED8" />
                </svg>
                <span>Coolant</span>
              </span>
            </div>

            <p className="text-zinc-500">
              Conceptual coolant-flow visualization — not CFD or a thermal-performance simulation.
            </p>
          </div>
        </footer>
      </div>
    </main>
  );
}
