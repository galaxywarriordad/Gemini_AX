import { useState } from 'react';
import { Icon } from '@/components/Icons';
import { flacTracks, type TelemetryState } from '@/types/marineUi';

export interface MediaPlayerProfileConfig {
  profileId: 'transit_flac_ax' | 'docked_3b_hi_fi' | 'shore_reference_rig';
  dacDevice: 'JCALLY JM6 Pro' | 'HiBy FC3 (ES9281AC Pro)' | 'TRN Black Pearl';
  preloadMode: 'WholeAlbum' | 'Window3Files' | 'SingleFile';
  ramLockEnabled: boolean;
  dacLockPath: '/run/lock/ax-dac.lock';
  powerRail: 'Buck Rail 3 (12.8V->5V 5A)' | 'Dedicated 19V-20V Class-D PSU';
  speakerTier:
    | 'Tier 1 · JBL Charge 6'
    | 'Tier 2 · Sony ULT Field 3 (Secured)'
    | 'Tier 3 · Sony Pair of XPs (5V Charge ON)'
    | 'Tier 4 · Creative Pebble V2 (Glued)';
  duckOnAlert: boolean;
  allowCubieOffload: boolean;
}

export const defaultMediaPlayerProfiles: Record<
  MediaPlayerProfileConfig['profileId'],
  MediaPlayerProfileConfig
> = {
  transit_flac_ax: {
    profileId: 'transit_flac_ax',
    dacDevice: 'JCALLY JM6 Pro',
    preloadMode: 'Window3Files',
    ramLockEnabled: true,
    dacLockPath: '/run/lock/ax-dac.lock',
    powerRail: 'Buck Rail 3 (12.8V->5V 5A)',
    speakerTier: 'Tier 1 · JBL Charge 6',
    duckOnAlert: true,
    allowCubieOffload: false,
  },
  docked_3b_hi_fi: {
    profileId: 'docked_3b_hi_fi',
    dacDevice: 'HiBy FC3 (ES9281AC Pro)',
    preloadMode: 'WholeAlbum',
    ramLockEnabled: true,
    dacLockPath: '/run/lock/ax-dac.lock',
    powerRail: 'Buck Rail 3 (12.8V->5V 5A)',
    speakerTier: 'Tier 1 · JBL Charge 6',
    duckOnAlert: true,
    allowCubieOffload: true,
  },
  shore_reference_rig: {
    profileId: 'shore_reference_rig',
    dacDevice: 'HiBy FC3 (ES9281AC Pro)',
    preloadMode: 'WholeAlbum',
    ramLockEnabled: true,
    dacLockPath: '/run/lock/ax-dac.lock',
    powerRail: 'Dedicated 19V-20V Class-D PSU',
    speakerTier: 'Tier 2 · Sony ULT Field 3 (Secured)',
    duckOnAlert: false,
    allowCubieOffload: false,
  },
};

export function MediaPlayerProfileCard({
  docked,
  alertWake,
  playing,
  onTogglePlay,
  telemetry,
}: {
  docked: boolean;
  alertWake: boolean;
  playing: boolean;
  onTogglePlay: () => void;
  telemetry?: TelemetryState;
}) {
  const initialKey: MediaPlayerProfileConfig['profileId'] = docked
    ? 'docked_3b_hi_fi'
    : 'transit_flac_ax';
  const [profileKey, setProfileKey] =
    useState<MediaPlayerProfileConfig['profileId']>(initialKey);
  const [trackIdx, setTrackIdx] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);

  const profile = defaultMediaPlayerProfiles[profileKey];
  const track = flacTracks[trackIdx] ?? flacTracks[0];
  const cubieOffloadActive =
    docked && profile.allowCubieOffload && (telemetry?.roPct ?? 0) >= 0;

  const prevTrack = () =>
    setTrackIdx((prev) => (prev + flacTracks.length - 1) % flacTracks.length);
  const nextTrack = () =>
    setTrackIdx((prev) => (prev + 1) % flacTracks.length);

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden bg-[#11100e] p-3 text-[#f5f5f0] tabular-nums">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1"
        style={{
          background:
            'linear-gradient(90deg, #1db954 0% 33.3%, #f4b41a 33.3% 66.6%, #d93829 66.6% 100%)',
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-wider text-[#9e9b91]">
        <div className="flex items-center gap-1.5">
          {(
            [
              ['transit_flac_ax', 'TRANSIT'],
              ['docked_3b_hi_fi', 'DOCKED 3B'],
              ['shore_reference_rig', 'BENCH'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={profileKey === key}
              onClick={() => setProfileKey(key)}
              className={`cursor-pointer rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                profileKey === key
                  ? 'border-[#f4b41a] bg-[#f4b41a] text-[#14120e]'
                  : 'border-white/15 bg-[#1c1a17] text-[#9e9b91] hover:text-[#f5f5f0]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#f4b41a]/40 bg-[#f4b41a]/15 px-2 py-0.5 text-[9px] font-bold text-[#f4b41a]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#f4b41a]" />
          FLAC · {profile.dacDevice}
        </span>
      </div>

      <div className="my-1.5 flex min-h-0 flex-1 items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#1c1a17] p-3">
        <div
          className="flex h-full w-40 shrink-0 flex-col justify-between rounded-xl p-2.5"
          style={{
            background:
              'radial-gradient(circle at 80% 20%, rgba(244, 180, 26, 0.25), transparent 55%), radial-gradient(circle at 20% 85%, rgba(217, 56, 41, 0.22), transparent 55%), linear-gradient(145deg, #2b2419 0%, #14120e 100%)',
          }}
        >
          <div>
            <div className="text-base font-black tracking-[0.14em] text-[#f4b41a]">LEGEND</div>
            <div className="text-[9px] uppercase tracking-widest text-white/80">
              Bob Marley &amp; The Wailers
            </div>
          </div>
          <div className="flex h-11 w-11 items-center justify-center self-end rounded-full bg-[#141414] shadow-md">
            <div
              className="flex h-4 w-4 items-center justify-center rounded-full"
              style={{
                background:
                  'conic-gradient(#1db954 0deg 120deg, #f4b41a 120deg 240deg, #d93829 240deg 360deg)',
              }}
            >
              <div className="h-1.5 w-1.5 rounded-full bg-[#1c1a17]" />
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <div className="truncate text-base font-bold text-[#f8fafc]">{track.title}</div>
            <div className="truncate text-xs text-[#9e9b91]">{track.album}</div>
            <div className="mt-1.5 flex flex-wrap gap-1 font-mono text-[9px] text-[#b5b1a6]">
              <span className="rounded bg-white/5 px-1.5 py-0.5">{profile.preloadMode}</span>
              <span className="rounded bg-white/5 px-1.5 py-0.5">
                {profile.ramLockEnabled ? 'mlockall ON' : 'RAM unlocked'}
              </span>
              <span className="rounded bg-white/5 px-1.5 py-0.5">{profile.powerRail}</span>
            </div>
            <div className="mt-1 truncate text-[10px] text-[#38BDF8]">
              {profile.speakerTier} · Lock: {profile.dacLockPath}
            </div>
          </div>

          <div className="mt-2">
            <div className="mb-1 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${track.pct}%`,
                  background: 'linear-gradient(90deg, #1db954, #f4b41a)',
                }}
              />
            </div>
            <div className="flex justify-between font-mono text-[10px] text-[#9e9b91]">
              <span>{track.elapsed}</span>
              <span>{track.duration}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1c1a17] px-3 py-1.5">
        <button
          type="button"
          aria-label="Shuffle"
          aria-pressed={shuffle}
          onClick={() => setShuffle(!shuffle)}
          className={`cursor-pointer rounded p-1.5 ${
            shuffle ? 'text-[#f4b41a]' : 'text-[#9e9b91] hover:text-[#f5f5f0]'
          }`}
        >
          <svg
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
          </svg>
        </button>

        <button
          type="button"
          aria-label="Previous"
          onClick={prevTrack}
          className="cursor-pointer rounded p-1.5 text-[#9e9b91] hover:text-[#f5f5f0]"
        >
          <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
          </svg>
        </button>

        <button
          type="button"
          disabled={alertWake && profile.duckOnAlert}
          aria-label={playing ? 'Pause' : 'Play'}
          onClick={onTogglePlay}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#f4b41a] text-[#14120e] shadow-md disabled:cursor-not-allowed disabled:border disabled:border-[#EF4444] disabled:bg-[#240B0E] disabled:text-[#EF4444]"
        >
          {alertWake && profile.duckOnAlert ? (
            <Icon name="bell" className="h-4 w-4" />
          ) : playing ? (
            <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
            </svg>
          ) : (
            <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>

        <button
          type="button"
          aria-label="Next"
          onClick={nextTrack}
          className="cursor-pointer rounded p-1.5 text-[#9e9b91] hover:text-[#f5f5f0]"
        >
          <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24">
            <path d="M16 6h2v12h-2zm-10 12 8.5-6L6 6z" />
          </svg>
        </button>

        <button
          type="button"
          aria-label="Repeat"
          aria-pressed={repeat}
          onClick={() => setRepeat(!repeat)}
          className={`cursor-pointer rounded p-1.5 ${
            repeat ? 'text-[#f4b41a]' : 'text-[#9e9b91] hover:text-[#f5f5f0]'
          }`}
        >
          <svg
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path d="M17 1l4 4-4 4" />
            <path d="M3 11V9a4 4 0 0 1 4-4h14" />
            <path d="M7 23l-4-4 4-4" />
            <path d="M21 13v2a4 4 0 0 1-4 4H3" />
          </svg>
        </button>
      </div>

      <div className="mt-1 text-center text-[10px] font-semibold text-[#f4b41a]">
        {alertWake && profile.duckOnAlert
          ? 'Priority alert · Playback suspended'
          : playing
          ? `Playing · flac_ax${cubieOffloadActive ? ' · Docked Cubie offload eligible' : ''}`
          : 'Paused · flac_ax'}
      </div>
    </div>
  );
}
