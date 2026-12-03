export type FeedOrigin = 'live' | 'sim' | 'cached';

export interface TidalStreamState {
  origin: FeedOrigin;
  stationOrGate: string; // e.g., "Hurst Narrows" or "Central Solent"
  rateKn: number | null; // e.g., 2.4
  setDeg: number | null; // direction stream flows TOWARD (°T)
  phase: 'FLOOD' | 'EBB' | 'SLACK';
  nextTurnLabel: string; // e.g., "Slack in 01h 25m"
  windOverTide: 'FAVOURABLE' | 'NEUTRAL' | 'OPPOSED_ROUGH';
  updatedAt: string;
}

export interface SailingPerfState {
  origin: FeedOrigin;
  vmgKn: number | null; // Velocity Made Good toward wind/mark
  targetVmgKn: number | null;
  twsKn: number | null;
  twaDeg: number | null; // negative = port, positive = starboard
  nextTackSide: 'PORT' | 'STARBOARD' | 'LAYLINE_PORT' | 'LAYLINE_STBD' | 'NONE';
  distToLaylineNm: number | null;
  windShiftTrend: 'VEERING' | 'BACKING' | 'STEADY';
  windShiftDeltaDeg: number; // e.g., +18° over next 6h
  updatedAt: string;
}

export interface RouteLegItem {
  id: string;
  name: string;
  lat: number;
  lon: number;
  bearingDeg: number | null;
  distanceNm: number | null;
  etaText?: string;
  status: 'COMPLETED' | 'ACTIVE' | 'NEXT' | 'PLANNED';
}

export interface RoutePlanState {
  origin: FeedOrigin;
  routeName: string;
  activeLegIndex: number;
  xteNm: number | null; // Cross-track error (port/stbd)
  vmgToWpKn: number | null;
  legs: RouteLegItem[];
}
