import { type Dispatch, type SetStateAction } from 'react';
import {
  type ChartOrientation,
  computeSafetyDepthM,
  DEFAULT_BUFFER_M,
  DEFAULT_DRAFT_M,
  normalizeChartOrientation,
  safeNum,
} from '@/lib/marineMath';
import { button, type NavProfile } from '@/types/marineUi';

type BooleanProfileKey =
  | 'showHeading'
  | 'showCog'
  | 'lookAhead'
  | 'openGl'
  | 'quiltingQ'
  | 'declutteredText'
  | 'fourColourDepth'
  | 'soundingsS'
  | 'textLabelsT'
  | 'anchoringA';

const PROFILE_TOGGLES: ReadonlyArray<{
  key: BooleanProfileKey;
  label: string;
  code: string;
}> = [
  { key: 'showHeading', label: 'Own-ship heading line', code: 'HDG' },
  { key: 'showCog', label: 'Course over ground vector', code: 'COG' },
  { key: 'lookAhead', label: 'Look-ahead predictor', code: 'AHEAD' },
  { key: 'openGl', label: 'OpenGL / shader rendering', code: 'GL' },
  { key: 'quiltingQ', label: 'Chart quilting', code: 'Q' },
  { key: 'declutteredText', label: 'Decluttered text labels', code: 'DECL' },
  { key: 'fourColourDepth', label: '4-colour depth contours', code: '4COL' },
  { key: 'soundingsS', label: 'Depth soundings', code: 'S' },
  { key: 'textLabelsT', label: 'Chart text & marks', code: 'T' },
  { key: 'anchoringA', label: 'Anchor watch & WGS84 check', code: 'A' },
];

export function OpenCpnProfileView({
  navProfile,
  setNavProfile,
  safetyDepthNum,
}: {
  navProfile: NavProfile;
  setNavProfile: Dispatch<SetStateAction<NavProfile>>;
  safetyDepthNum?: number;
}) {
  const draftM = safeNum(navProfile?.draftM, DEFAULT_DRAFT_M);
  const bufferM = safeNum(navProfile?.bufferM, DEFAULT_BUFFER_M);
  const resolvedSafetyDepth = safeNum(safetyDepthNum, computeSafetyDepthM(navProfile));
  const orientation = normalizeChartOrientation(navProfile?.orientation, 'North-Up');

  const setOrientation = (next: ChartOrientation) => {
    setNavProfile((prev) => ({
      ...prev,
      orientation: next,
    }));
  };

  const adjustDraft = (delta: number) => {
    setNavProfile((prev) => {
      const current = safeNum(prev?.draftM, DEFAULT_DRAFT_M);
      const nextDraft = Math.max(0.5, Math.min(6.0, +(current + delta).toFixed(1)));
      return {
        ...prev,
        draftM: nextDraft,
      };
    });
  };

  const adjustBuffer = (delta: number) => {
    setNavProfile((prev) => {
      const current = safeNum(prev?.bufferM, DEFAULT_BUFFER_M);
      const nextBuffer = Math.max(0.2, Math.min(5.0, +(current + delta).toFixed(1)));
      return {
        ...prev,
        bufferM: nextBuffer,
      };
    });
  };

  const toggleFlag = (key: BooleanProfileKey) => {
    setNavProfile((prev) => ({
      ...prev,
      [key]: !Boolean(prev?.[key]),
    }));
  };

  return (
    <div className="flex h-full min-h-0 flex-col justify-between gap-2 overflow-auto bg-[#090A0D] p-2.5 text-[#F59E0B] tabular-nums">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#38BDF8]/40 pb-1.5">
        <div className="min-w-0">
          <div className="truncate text-xs font-bold text-[#F8FAFC]">
            OPENCPN PROFILE · oeSENC / CHART LAYERS
          </div>
          <div className="truncate font-mono text-[10px] text-[#38BDF8]">
            {orientation.toUpperCase()} · DRAFT {draftM.toFixed(1)}M + BUF {bufferM.toFixed(1)}M = SAFE{' '}
            {resolvedSafetyDepth.toFixed(1)}M
          </div>
        </div>
        <span className="shrink-0 rounded border border-[#22C55E]/60 bg-[#09150E] px-2 py-0.5 font-mono text-[9px] font-bold text-[#22C55E]">
          SAFE {resolvedSafetyDepth.toFixed(1)}m
        </span>
      </div>

      <div className="grid shrink-0 grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="flex items-center justify-between rounded-xl border border-[#38BDF8]/30 bg-[#0D0E12] px-2.5 py-1.5">
          <span className="text-[10px] font-bold text-[#38BDF8]">ORIENTATION</span>
          <div className="flex flex-wrap gap-1">
            {(['North-Up', 'Course-Up', 'Head-Up'] as const).map((mode) => {
              const active = orientation === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setOrientation(mode)}
                  className={`${button} min-h-7 cursor-pointer border px-2 text-[10px] font-bold ${
                    active
                      ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                      : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#F59E0B]/30 bg-[#0D0E12] px-2.5 py-1.5 font-mono text-[10px]">
          <div className="flex items-center gap-1">
            <span className="text-[#94A3B8]">DRAFT</span>
            <button
              type="button"
              onClick={() => adjustDraft(-0.1)}
              className="h-6 w-6 cursor-pointer rounded border border-[#F59E0B]/40 bg-[#090A0D] font-bold text-[#F59E0B]"
            >
              -
            </button>
            <span className="w-9 text-center font-bold text-[#F8FAFC]">{draftM.toFixed(1)}m</span>
            <button
              type="button"
              onClick={() => adjustDraft(0.1)}
              className="h-6 w-6 cursor-pointer rounded border border-[#F59E0B]/40 bg-[#090A0D] font-bold text-[#F59E0B]"
            >
              +
            </button>
          </div>

          <div className="flex items-center gap-1">
            <span className="text-[#94A3B8]">BUF</span>
            <button
              type="button"
              onClick={() => adjustBuffer(-0.1)}
              className="h-6 w-6 cursor-pointer rounded border border-[#38BDF8]/40 bg-[#090A0D] font-bold text-[#38BDF8]"
            >
              -
            </button>
            <span className="w-9 text-center font-bold text-[#38BDF8]">{bufferM.toFixed(1)}m</span>
            <button
              type="button"
              onClick={() => adjustBuffer(0.1)}
              className="h-6 w-6 cursor-pointer rounded border border-[#38BDF8]/40 bg-[#090A0D] font-bold text-[#38BDF8]"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-1.5 sm:grid-cols-2">
        {PROFILE_TOGGLES.map((item) => {
          const enabled = Boolean(navProfile?.[item.key]);
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={enabled}
              onClick={() => toggleFlag(item.key)}
              className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                enabled
                  ? 'border-[#22C55E]/50 bg-[#09150E]/80 text-[#F8FAFC]'
                  : 'border-white/15 bg-[#0D0E12] text-[#94A3B8]'
              }`}
            >
              <span className="truncate font-medium">{item.label}</span>
              <span
                className={`ml-2 shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                  enabled ? 'bg-[#22C55E] text-[#090A0D]' : 'bg-white/10 text-[#94A3B8]'
                }`}
              >
                {item.code} · {enabled ? 'ON' : 'OFF'}
              </span>
            </button>
          );
        })}
      </div>

      <div className="shrink-0 truncate border-t border-[#F59E0B]/30 pt-1 font-mono text-[10px] font-semibold text-[#38BDF8]">
        LISTEN-ONLY PREVIEW · NO LIVE OPENCPN RPC OR CHART FILE WRITE
      </div>
    </div>
  );
}
