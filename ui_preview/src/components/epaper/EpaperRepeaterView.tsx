import React, { useMemo } from "react";

export type TideVerification = "VERIF" | "UNVERIF" | "STL";
export type PriorityLevel = "NORMAL" | "WATCH-ZONE" | "HIGH-URGENCY";
export type SquallLevel = "OK" | "DROP" | "ALERT" | "NONE";

export interface AisDialTarget {
  id: string;
  bearingDeg: number; // 0..360 true
  rangeNm: number;    // 0..5.0 nm
  closing: boolean;
}

export interface EpaperRepeaterTelemetry {
  modeMotion: string;          // e.g. "TRN·UNDERWAY"
  watchkeeper: string;         // e.g. "A5E·AWAKE·STR:ARM"
  priority: PriorityLevel;
  utcTime: string;             // e.g. "02:14:05Z"
  frameAgeSec: number | null;
  watchdogLive: boolean;

  // Col 1: AIS & Traffic (5.0nm dial + CPA/AIS metrics)
  aisPresent: boolean;
  aisAgeSec: number | null;
  aisMaxAgeSec: number;        // default 600s
  cpaNm: number | null;
  tcpaMin: number | null;
  targetsUnder1Nm: number | null;
  closingRisk: boolean;
  aisTargets: AisDialTarget[];

  // Col 2: Nav & Shoal
  sogKn: number | null;
  cogDeg: number | null;
  hdgDeg: number | null;
  stwKn: number | null;
  setDeg: number | null;
  driftKn: number | null;
  leewayDeg: number | null;
  ukcM: number | null;
  shoalClear: boolean | null;
  tideStatus: TideVerification;
  waypointLabel: string | null;
  waypointRangeNm: number | null;
  waypointTtw: string | null;
  etaUtc: string | null;
  fixOk: boolean;

  // Col 3: Weather & Squall (2 weather + 2 squall lines + MSI)
  windKn: number | null;
  gustKn: number | null;
  windDirDeg: number | null;
  baroHpa: number | null;
  baroDelta3h: number | null;
  squallState: SquallLevel;
  modelAgreement: string | null; // e.g. "3/3 MO/OM/EU"
  msiSummary: string | null;     // e.g. "WZ04·1.4h"
  msiDetail: string | null;      // e.g. "GALE/SQ WZ04"

  // Col 4: Power, Cold-Chain & Pumps (Fogstar 2,867Wh @ 80% DoD)
  socPct: number | null;
  usableWh: number | null;
  bankCapWh: number;           // 2867
  solarW: number | null;
  runwayHours: number | null;
  netWhPerDay: number | null;
  freezerLabel: string | null; // e.g. "65L 45W+0W"
  roInhibitActive: boolean | null;
  pumpStatus: string | null;   // e.g. "BLG:DRY·RO:STB"
}

export interface EpaperRepeaterViewProps {
  telemetry: EpaperRepeaterTelemetry;
  scale?: number;              // 1 for native 792x272
  className?: string;
}

const fmtNum = (val: number | null | undefined, decimals = 1, suffix = ""): string => {
  if (val === null || val === undefined || Number.isNaN(val)) return "---";
  return `${val.toFixed(decimals)}${suffix}`;
};

const fmtDeg = (deg: number | null | undefined): string => {
  if (deg === null || deg === undefined || Number.isNaN(deg)) return "---°T";
  const norm = ((Math.round(deg) % 360) + 360) % 360;
  return `${String(norm).padStart(3, "0")}°T`;
};

export const EpaperRepeaterView: React.FC<EpaperRepeaterViewProps> = ({
  telemetry,
  scale = 1,
  className = "",
}) => {
  const derived = useMemo(() => {
    const aisStale =
      telemetry.aisPresent &&
      telemetry.aisAgeSec !== null &&
      telemetry.aisAgeSec > telemetry.aisMaxAgeSec;

    const staleMark = aisStale ? "?" : "";
    const tideMark = telemetry.tideStatus === "VERIF" ? "" : "?";

    const gustSpread =
      telemetry.windKn !== null && telemetry.gustKn !== null
        ? Math.round(telemetry.gustKn - telemetry.windKn)
        : null;

    const runwayText =
      telemetry.runwayHours !== null && Number.isFinite(telemetry.runwayHours)
        ? `${telemetry.runwayHours.toFixed(1)}h(${(telemetry.runwayHours / 24).toFixed(1)}d)`
        : "---h(---d)";

    return {
      aisStale,
      staleMark,
      tideMark,
      gustSpread,
      runwayText,
    };
  }, [telemetry]);

  const frameAgeStr =
    telemetry.frameAgeSec === null ? "---" : `${telemetry.frameAgeSec}s`;

  const wdgLabel = telemetry.watchdogLive
    ? "WDG:LIVE"
    : `WDG:STALE@${frameAgeStr}`;

  const u1Text =
    !telemetry.aisPresent || telemetry.targetsUnder1Nm === null
      ? "---"
      : `${telemetry.targetsUnder1Nm} TGT`;

  return (
    <div
      className={className}
      style={{
        width: `${Math.round(792 * scale)}px`,
        height: `${Math.round(272 * scale)}px`,
        overflow: "hidden",
      }}
    >
      <section
        aria-label="792x272 Marine Watchkeeping 1-Bit E-Paper Repeater"
        style={{
          width: "792px",
          height: "272px",
          transform: scale === 1 ? "none" : `scale(${scale})`,
          transformOrigin: "top left",
          backgroundColor: "#FFFFFF",
          color: "#000000",
          border: "2px solid #000000",
          padding: "3px",
          boxSizing: "border-box",
          display: "grid",
          gridTemplateRows: "22px 240px",
          gap: "4px",
          fontFamily:
            'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
          fontVariantNumeric: "tabular-nums lining-nums",
          overflow: "hidden",
        }}
      >
        {/* TOP WATCHDOG / MODE / LINK STRIP (22px) */}
        <header
          style={{
            height: "22px",
            border: "1.5px solid #000000",
            backgroundColor: "#FFFFFF",
            color: "#000000",
            padding: "0 5px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "6px",
            fontSize: "9.5px",
            fontWeight: 800,
            whiteSpace: "nowrap",
            overflow: "hidden",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "6px", overflow: "hidden" }}>
            <span>{telemetry.modeMotion || "---"}</span>
            <span>|</span>
            <span>{telemetry.watchkeeper || "---"}</span>
            <span>|</span>
            <span
              style={{
                border: "1px solid #000000",
                padding: "0 4px",
                backgroundColor:
                  telemetry.priority === "HIGH-URGENCY" ? "#000000" : "#FFFFFF",
                color:
                  telemetry.priority === "HIGH-URGENCY" ? "#FFFFFF" : "#000000",
              }}
            >
              PRI:{telemetry.priority}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
            <span>
              {telemetry.utcTime}·AGE:{frameAgeStr}
            </span>
            <span
              style={{
                border: "1.5px solid #000000",
                padding: "0 5px",
                backgroundColor: telemetry.watchdogLive ? "#000000" : "#FFFFFF",
                color: telemetry.watchdogLive ? "#FFFFFF" : "#000000",
              }}
            >
              {wdgLabel}
            </span>
          </div>
        </header>

        {/* MAIN 4-COLUMN BODY: 40% (314px) AIS + 3x 20% (156px each) */}
        <div
          style={{
            width: "782px",
            height: "240px",
            display: "grid",
            gridTemplateColumns: "314px 156px 156px 156px",
            gap: "2px",
            overflow: "hidden",
          }}
        >
          {/* COL 1 (40% / 314px): 2/3 5.0nm POLAR DIAL + 1/3 CPA/AIS METRICS */}
          <article
            style={{
              width: "314px",
              height: "240px",
              border: "1.5px solid #000000",
              padding: "3px 4px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "3px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                border: "1px solid #000000",
                backgroundColor: "#000000",
                color: "#FFFFFF",
                padding: "1px 5px",
                fontSize: "9.5px",
                fontWeight: 800,
              }}
            >
              <span>AIS·TRAFFIC (5.0NM)</span>
              <span>
                {!telemetry.aisPresent
                  ? "AIS:---"
                  : derived.aisStale
                  ? `STALE@${telemetry.aisAgeSec}s?`
                  : `AIS:${telemetry.aisAgeSec ?? "---"}s`}
              </span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "184px 1fr",
                gap: "4px",
                height: "210px",
                overflow: "hidden",
              }}
            >
              {/* 2/3 Width: 156x156 5.0nm Polar Dial (1/3/5 nm rings) */}
              <div
                style={{
                  border: "1.5px solid #000000",
                  padding: "2px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "space-between",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "8.5px",
                    fontWeight: 800,
                    padding: "0 2px",
                  }}
                >
                  <span>RNG:5.0NM</span>
                  <span>
                    {telemetry.aisPresent ? `${telemetry.aisTargets.length} TGT` : "--- TGT"}
                  </span>
                </div>

                <svg
                  viewBox="0 0 156 156"
                  width="156"
                  height="156"
                  aria-label="5.0 nautical mile AIS radar dial"
                  style={{ display: "block" }}
                >
                  <circle cx="78" cy="78" r="72" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
                  <circle cx="78" cy="78" r="43.2" fill="none" stroke="#000000" strokeWidth="1.2" />
                  <circle cx="78" cy="78" r="14.4" fill="none" stroke="#000000" strokeWidth="1.2" />
                  <line x1="78" y1="6" x2="78" y2="150" stroke="#000000" strokeWidth="1" />
                  <line x1="6" y1="78" x2="150" y2="78" stroke="#000000" strokeWidth="1" />
                  <polygon points="78,7 72,19 84,19" fill="#000000" />
                  <rect x="74.5" y="74.5" width="7" height="7" fill="#000000" />

                  {telemetry.aisPresent ? (
                    telemetry.aisTargets.map((t) => {
                      const rad = ((t.bearingDeg - 90) * Math.PI) / 180;
                      const normR = Math.min(1, Math.max(0.08, t.rangeNm / 5.0));
                      const px = 78 + Math.cos(rad) * normR * 68;
                      const py = 78 + Math.sin(rad) * normR * 68;
                      if (t.closing) {
                        return (
                          <polygon
                            key={t.id}
                            points={`${px.toFixed(1)},${(py - 5.5).toFixed(1)} ${(px + 5.5).toFixed(1)},${(py + 4.5).toFixed(1)} ${(px - 5.5).toFixed(1)},${(py + 4.5).toFixed(1)}`}
                            fill="#000000"
                          />
                        );
                      }
                      return (
                        <rect
                          key={t.id}
                          x={(px - 3.8).toFixed(1)}
                          y={(py - 3.8).toFixed(1)}
                          width="7.6"
                          height="7.6"
                          fill={derived.aisStale ? "#FFFFFF" : "#000000"}
                          stroke="#000000"
                          strokeWidth="1.4"
                        />
                      );
                    })
                  ) : (
                    <text
                      x="78"
                      y="82"
                      textAnchor="middle"
                      fill="#000000"
                      fontSize="12"
                      fontWeight="800"
                    >
                      ---
                    </text>
                  )}
                </svg>

                <div
                  style={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "8.5px",
                    fontWeight: 800,
                    padding: "0 2px",
                  }}
                >
                  <span>RINGS:1/3/5NM</span>
                  <span>{derived.aisStale ? "STALE?" : "LIVE"}</span>
                </div>
              </div>

              {/* 1/3 Width: CPA, TCPA, <1NM, AIS AGE & Closing/Freshness Cue */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "2px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    border: "1.5px solid #000000",
                    padding: "2px 4px",
                    fontWeight: 800,
                    fontSize: "10.5px",
                  }}
                >
                  <div>
                    CPA{" "}
                    {telemetry.aisPresent && telemetry.cpaNm !== null
                      ? `${telemetry.cpaNm.toFixed(2)}nm${derived.staleMark}`
                      : "---"}
                  </div>
                  <div style={{ fontSize: "9px" }}>
                    TCPA{" "}
                    {telemetry.aisPresent && telemetry.tcpaMin !== null
                      ? `${telemetry.tcpaMin.toFixed(1)}m${derived.staleMark}`
                      : "---"}
                  </div>
                </div>

                <div
                  style={{
                    border: "1px solid #000000",
                    padding: "1px 4px",
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "9px",
                    fontWeight: 700,
                  }}
                >
                  <span>&lt;1NM</span>
                  <span>{u1Text}</span>
                </div>

                <div
                  style={{
                    border: "1px solid #000000",
                    padding: "1px 4px",
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "9px",
                    fontWeight: 700,
                  }}
                >
                  <span>AIS AGE</span>
                  <span>
                    {telemetry.aisPresent && telemetry.aisAgeSec !== null
                      ? `${telemetry.aisAgeSec}s`
                      : "---"}
                  </span>
                </div>

                <div
                  style={{
                    border: "1.5px solid #000000",
                    padding: "2px 4px",
                    fontSize: "9px",
                    fontWeight: 800,
                    backgroundColor:
                      telemetry.aisPresent && telemetry.closingRisk && !derived.aisStale
                        ? "#000000"
                        : "#FFFFFF",
                    color:
                      telemetry.aisPresent && telemetry.closingRisk && !derived.aisStale
                        ? "#FFFFFF"
                        : "#000000",
                  }}
                >
                  {!telemetry.aisPresent
                    ? "CLS:---"
                    : derived.aisStale
                    ? `CLS:UNV@${telemetry.aisAgeSec}s?`
                    : telemetry.closingRisk
                    ? "CLS:CLOSING"
                    : "CLS:CLEAR"}
                </div>

                <div
                  style={{
                    border: "1px solid #000000",
                    padding: "1px 4px",
                    fontSize: "8.5px",
                    fontWeight: 800,
                    backgroundColor:
                      !telemetry.aisPresent || derived.aisStale ? "#000000" : "#FFFFFF",
                    color:
                      !telemetry.aisPresent || derived.aisStale ? "#FFFFFF" : "#000000",
                  }}
                >
                  {!telemetry.aisPresent
                    ? "FEED:---"
                    : derived.aisStale
                    ? `STALE >${telemetry.aisMaxAgeSec}s`
                    : `FRESH ≤${telemetry.aisMaxAgeSec}s`}
                </div>
              </div>
            </div>
          </article>

          {/* COL 2 (20% / 156px): NAV·SHOAL */}
          <article
            style={{
              width: "156px",
              height: "240px",
              border: "1.5px solid #000000",
              padding: "3px 4px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "2px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                border: "1px solid #000000",
                padding: "1px 4px",
                fontSize: "9px",
                fontWeight: 800,
              }}
            >
              <span>NAV·SHOAL</span>
              <span>
                TIDE:
                {telemetry.tideStatus === "VERIF"
                  ? "VERIF"
                  : telemetry.tideStatus === "STL"
                  ? "STL?"
                  : "?"}
              </span>
            </div>

            <div style={{ border: "1px solid #000000", padding: "1px 4px", fontSize: "9px", fontWeight: 800, display: "flex", justifyContent: "space-between" }}>
              <span>SOG/COG</span>
              <span>{fmtNum(telemetry.sogKn, 1, "k")}/{fmtDeg(telemetry.cogDeg)}</span>
            </div>

            <div style={{ border: "1px solid #000000", padding: "1px 4px", fontSize: "9px", fontWeight: 700, display: "flex", justifyContent: "space-between" }}>
              <span>HDG/STW</span>
              <span>{fmtDeg(telemetry.hdgDeg)}·{fmtNum(telemetry.stwKn, 1, "k")}</span>
            </div>

            <div style={{ border: "1px solid #000000", padding: "1px 4px", fontSize: "9px", fontWeight: 700, display: "flex", justifyContent: "space-between" }}>
              <span>SET/DRF</span>
              <span>{fmtDeg(telemetry.setDeg)}·{fmtNum(telemetry.driftKn, 1, "k")}</span>
            </div>

            <div style={{ border: "1px solid #000000", padding: "1px 4px", fontSize: "9px", fontWeight: 800, display: "flex", justifyContent: "space-between" }}>
              <span>LWY/UKC</span>
              <span>
                {telemetry.leewayDeg !== null ? `${telemetry.leewayDeg >= 0 ? "+" : ""}${telemetry.leewayDeg}°` : "---"}·
                {telemetry.ukcM !== null ? `${telemetry.ukcM >= 0 ? "+" : ""}${telemetry.ukcM.toFixed(1)}m${derived.tideMark}` : "---"}
              </span>
            </div>

            <div
              style={{
                border: "1.5px solid #000000",
                padding: "2px 4px",
                fontSize: "9px",
                fontWeight: 800,
                display: "flex",
                justifyContent: "space-between",
                backgroundColor:
                  telemetry.shoalClear === false || telemetry.tideStatus !== "VERIF"
                    ? "#000000"
                    : "#FFFFFF",
                color:
                  telemetry.shoalClear === false || telemetry.tideStatus !== "VERIF"
                    ? "#FFFFFF"
                    : "#000000",
              }}
            >
              <span>
                {telemetry.ukcM === null
                  ? "SHL:---"
                  : telemetry.shoalClear
                  ? "SHL:CLEAR"
                  : "SHL:WARN"}
              </span>
              <span>{telemetry.tideStatus}</span>
            </div>

            <div style={{ border: "1px solid #000000", padding: "2px 4px", fontSize: "8.5px", fontWeight: 700 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>WP:{telemetry.waypointLabel ?? "---"}</span>
                <span>
                  {telemetry.waypointRangeNm !== null
                    ? `${telemetry.waypointRangeNm.toFixed(1)}nm`
                    : "---"}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1px" }}>
                <span>ETA:{telemetry.etaUtc ?? "---"}</span>
                <span>FIX:{telemetry.fixOk ? "OK" : "?"}</span>
              </div>
            </div>
          </article>

          {/* COL 3 (20% / 156px): WX·SQUALL (2 WEATHER + 2 SQUALL + MSI) */}
          <article
            style={{
              width: "156px",
              height: "240px",
              border: "1.5px solid #000000",
              padding: "3px 4px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "2px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                border: "1px solid #000000",
                padding: "1px 4px",
                fontSize: "9px",
                fontWeight: 800,
              }}
            >
              <span>WX·SQUALL</span>
              <span>{telemetry.modelAgreement ?? "MOD:---"}</span>
            </div>

            {/* Weather Line 1: Wind / Gust / Dir */}
            <div style={{ border: "1px solid #000000", padding: "1px 4px", fontSize: "9px", fontWeight: 800, display: "flex", justifyContent: "space-between" }}>
              <span>WND/GST</span>
              <span>
                {telemetry.windKn !== null && telemetry.gustKn !== null
                  ? `${telemetry.windKn}G${telemetry.gustKn}k`
                  : "---"}
              </span>
            </div>

            {/* Weather Line 2: Baro + 3h dP */}
            <div style={{ border: "1px solid #000000", padding: "1px 4px", fontSize: "9px", fontWeight: 700, display: "flex", justifyContent: "space-between" }}>
              <span>BARO/3H</span>
              <span>
                {telemetry.baroHpa !== null && telemetry.baroDelta3h !== null
                  ? `${telemetry.baroHpa.toFixed(1)} ${telemetry.baroDelta3h >= 0 ? "+" : ""}${telemetry.baroDelta3h.toFixed(1)}`
                  : "---"}
              </span>
            </div>

            {/* Squall Line 1: Gust Spread (+k) & Wind Dir */}
            <div style={{ border: "1px solid #000000", padding: "1px 4px", fontSize: "9px", fontWeight: 700, display: "flex", justifyContent: "space-between" }}>
              <span>
                SPR:{derived.gustSpread !== null ? `+${derived.gustSpread}k` : "---"}
              </span>
              <span>{fmtDeg(telemetry.windDirDeg)}</span>
            </div>

            {/* Squall Line 2: SQ State Cue & Model Agreement */}
            <div
              style={{
                border: "1.5px solid #000000",
                padding: "2px 4px",
                fontSize: "9px",
                fontWeight: 800,
                display: "flex",
                justifyContent: "space-between",
                backgroundColor: telemetry.squallState === "ALERT" ? "#000000" : "#FFFFFF",
                color: telemetry.squallState === "ALERT" ? "#FFFFFF" : "#000000",
              }}
            >
              <span>SQ:{telemetry.squallState}</span>
              <span>{telemetry.modelAgreement ?? "---"}</span>
            </div>

            {/* MSI (<=4h freshness) */}
            <div style={{ border: "1px solid #000000", padding: "2px 4px", fontSize: "8.5px", fontWeight: 700 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>MSI</span>
                <span>{telemetry.msiSummary ?? "---"}</span>
              </div>
              <div style={{ marginTop: "1px", overflow: "hidden", textOverflow: "ellipsis" }}>
                {telemetry.msiDetail ?? "---"}
              </div>
            </div>
          </article>

          {/* COL 4 (20% / 156px): PWR·COLD·PMP */}
          <article
            style={{
              width: "156px",
              height: "240px",
              border: "1.5px solid #000000",
              padding: "3px 4px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "2px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                border: "1px solid #000000",
                backgroundColor: "#000000",
                color: "#FFFFFF",
                padding: "1px 4px",
                fontSize: "9px",
                fontWeight: 800,
              }}
            >
              <span>PWR·COLD·PMP</span>
              <span>{telemetry.socPct !== null ? `${telemetry.socPct}%` : "---%"}</span>
            </div>

            <div style={{ border: "1px solid #000000", padding: "1px 4px", fontSize: "9px", fontWeight: 800, display: "flex", justifyContent: "space-between" }}>
              <span>WH/SOL</span>
              <span>
                {telemetry.usableWh !== null ? `${telemetry.usableWh}Wh` : "---"}·
                {telemetry.solarW !== null ? `${telemetry.solarW}W` : "---"}
              </span>
            </div>

            <div
              style={{
                border: "1.5px solid #000000",
                padding: "2px 4px",
                fontSize: "9px",
                fontWeight: 800,
                display: "flex",
                justifyContent: "space-between",
                backgroundColor:
                  telemetry.runwayHours !== null && telemetry.runwayHours < 24
                    ? "#000000"
                    : "#FFFFFF",
                color:
                  telemetry.runwayHours !== null && telemetry.runwayHours < 24
                    ? "#FFFFFF"
                    : "#000000",
              }}
            >
              <span>{derived.runwayText}</span>
              <span>
                {telemetry.netWhPerDay !== null
                  ? `${telemetry.netWhPerDay >= 0 ? "+" : ""}${telemetry.netWhPerDay}W/d`
                  : "---"}
              </span>
            </div>

            <div style={{ border: "1px solid #000000", padding: "1px 4px", fontSize: "9px", fontWeight: 700, display: "flex", justifyContent: "space-between" }}>
              <span>FRZ</span>
              <span>{telemetry.freezerLabel ?? "65L 45W+0W"}</span>
            </div>

            <div style={{ border: "1px solid #000000", padding: "1px 4px", fontSize: "9px", fontWeight: 700, display: "flex", justifyContent: "space-between" }}>
              <span>RO_INH</span>
              <span>
                {telemetry.roInhibitActive === null
                  ? "---"
                  : telemetry.roInhibitActive
                  ? "INH:ON"
                  : "INH:OFF"}
              </span>
            </div>

            <div style={{ border: "1px solid #000000", padding: "1px 4px", fontSize: "9px", fontWeight: 800, display: "flex", justifyContent: "space-between" }}>
              <span>PUMPS</span>
              <span>{telemetry.pumpStatus ?? "---"}</span>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
};

export default EpaperRepeaterView;
