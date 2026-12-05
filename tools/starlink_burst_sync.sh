#!/usr/bin/env bash
set -euo pipefail

# Deterministic Starlink burst sync wrapper for Gemini_AX / Marine_AX.
# Designed to run under marine-sync (UID 950) with etc/nftables.offshore.conf active,
# log exact RX/TX byte deltas over the WAN interface, and wait continuously for
# satellite/DNS lock without power-cycling the dish mid-acquisition.

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FETCH_SCRIPT="${REPO_ROOT}/tools/ukmo_cache_fetch.py"
OUT_DIR="${UKMO_OUT_DIR:-${REPO_ROOT}/ui_preview/public/ukmo_cache}"
WAN_IFACE="${STARLINK_IFACE:-eth0}"
SYNC_TIER="${1:-departure}"
LAT_ARG="${UKMO_LAT:-}"
LON_ARG="${UKMO_LON:-}"
WAIT_SEC="${STARLINK_WAIT_SEC:-330}"
POLL_INTERVAL_SEC="${STARLINK_POLL_SEC:-5}"
SOFT_RESET_AFTER_SEC="${STARLINK_SOFT_RESET_AFTER_SEC:-180}"
LOCK_FILE="${STARLINK_LOCK_FILE:-/tmp/starlink_burst_sync.lock}"
RECEIPT_FILE="${STARLINK_RECEIPT_FILE:-${OUT_DIR}/last_burst_receipt.json}"
PRE_SYNC_CMD="${STARLINK_PRE_SYNC_CMD:-}"
SOFT_RESET_CMD="${STARLINK_SOFT_RESET_CMD:-}"
MAIL_QUEUE_CMD="${STARLINK_MAIL_QUEUE_CMD:-}"
POST_SYNC_CMD="${STARLINK_POST_SYNC_CMD:-}"

log() {
  printf '[starlink_burst] %s %s\n' "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" "$*" >&2
}

read_counter() {
  local path="$1"
  if [[ -r "$path" ]]; then
    cat "$path"
  else
    printf '0'
  fi
}

run_post_sync() {
  if [[ -n "${POST_SYNC_CMD}" ]]; then
    log "Running post-sync hook: ${POST_SYNC_CMD}"
    eval "${POST_SYNC_CMD}" || log "WARN: post-sync hook returned non-zero"
  fi
}

usage() {
  cat <<'EOF'
Usage: tools/starlink_burst_sync.sh [tier]

Tiers:
  departure  (default) Full pre-departure refresh across all UKMO layers & bulletins
  bulletins            Coast & Sea bulletins (6h cycle)
  synoptic             Surface pressure charts (3h cycle)
  ukv                  UKV model layers (1h cycle)
  fast                 Coastal obs / radar / lightning (15m cycle)
  all                  Full refresh across all tiers

Environment overrides:
  STARLINK_IFACE                  WAN interface name (default: eth0)
  UKMO_OUT_DIR                    Cache output dir (default: ui_preview/public/ukmo_cache)
  UKMO_LAT / UKMO_LON             Optional GNSS coordinates (defaults to Solent in fetcher)
  STARLINK_WAIT_SEC               Total seconds to wait for signal + DNS (default: 330)
  STARLINK_POLL_SEC               Link poll interval in seconds (default: 5)
  STARLINK_SOFT_RESET_AFTER_SEC   Optional elapsed sec to run soft nudge once (default: 180)
  STARLINK_PRE_SYNC_CMD           Optional power-on / rail-enable hook at start of burst
  STARLINK_SOFT_RESET_CMD         Optional non-power-cycle nudge (no dish power cut)
  STARLINK_MAIL_QUEUE_CMD         Optional text/zipped-pic mail sync command
  STARLINK_POST_SYNC_CMD          Optional teardown hook run once at end of burst
  STARLINK_RECEIPT_FILE           Receipt path (default: <out_dir>/last_burst_receipt.json)
EOF
}

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  usage
  exit 0
fi

case "$SYNC_TIER" in
  fast|ukv|synoptic|bulletins|all|departure) ;;
  *)
    log "ERROR: invalid tier '$SYNC_TIER'"
    usage
    exit 2
    ;;
esac

if [[ ! -f "$FETCH_SCRIPT" ]]; then
  log "ERROR: missing fetcher at $FETCH_SCRIPT"
  exit 1
fi

mkdir -p "$OUT_DIR" "$(dirname "$RECEIPT_FILE")" "$(dirname "$LOCK_FILE")"

exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  log "ERROR: another starlink_burst_sync instance is already running"
  exit 3
fi

START_UTC="$(date -u '+%Y-%m-%dT%H:%M:%SZ')"
START_EPOCH="$(date +%s)"
RX_START="$(read_counter "/sys/class/net/${WAN_IFACE}/statistics/rx_bytes")"
TX_START="$(read_counter "/sys/class/net/${WAN_IFACE}/statistics/tx_bytes")"

log "Starting burst sync tier=${SYNC_TIER} iface=${WAN_IFACE} uid=$(id -u) wait_budget=${WAIT_SEC}s"

if [[ -n "${PRE_SYNC_CMD}" ]]; then
  log "Running pre-sync hook: ${PRE_SYNC_CMD}"
  if ! eval "${PRE_SYNC_CMD}"; then
    log "ERROR: pre-sync hook failed; aborting burst"
    run_post_sync
    exit 5
  fi
fi

LINK_UP=0
ACQUIRE_SEC=0
SOFT_RESET_DONE=0
LAST_STATUS_LOG=0
DEADLINE=$((START_EPOCH + WAIT_SEC))

while true; do
  NOW_EPOCH="$(date +%s)"
  ELAPSED=$((NOW_EPOCH - START_EPOCH))
  OPERSTATE="missing"
  if [[ -r "/sys/class/net/${WAN_IFACE}/operstate" ]]; then
    OPERSTATE="$(cat "/sys/class/net/${WAN_IFACE}/operstate")"
  fi

  if [[ "$OPERSTATE" == "up" || "$OPERSTATE" == "unknown" ]]; then
    if python3 - <<'PY' >/dev/null 2>&1
import socket
socket.getaddrinfo("weather.metoffice.gov.uk", 443, type=socket.SOCK_STREAM)
PY
    then
      LINK_UP=1
      ACQUIRE_SEC="$ELAPSED"
      log "Starlink link & DNS ready after ${ACQUIRE_SEC}s"
      break
    fi
  fi

  if [[ -n "${SOFT_RESET_CMD}" ]] && (( SOFT_RESET_DONE == 0 && ELAPSED >= SOFT_RESET_AFTER_SEC )); then
    SOFT_RESET_DONE=1
    log "Running non-power-cycle soft nudge after ${ELAPSED}s: ${SOFT_RESET_CMD}"
    eval "${SOFT_RESET_CMD}" || log "WARN: soft nudge returned non-zero"
  fi

  if (( ELAPSED - LAST_STATUS_LOG >= 30 )); then
    LAST_STATUS_LOG="$ELAPSED"
    log "Waiting for Starlink signal/DNS on ${WAN_IFACE} (state=${OPERSTATE}, elapsed=${ELAPSED}s/${WAIT_SEC}s)"
  fi

  if (( NOW_EPOCH >= DEADLINE )); then
    break
  fi
  sleep "$POLL_INTERVAL_SEC"
done

FETCH_RC=0
if (( LINK_UP == 1 )); then
  CMD=(python3 "$FETCH_SCRIPT" --tier "$SYNC_TIER" --out-dir "$OUT_DIR")
  if [[ -n "$LAT_ARG" && -n "$LON_ARG" ]]; then
    CMD+=(--lat "$LAT_ARG" --lon "$LON_ARG")
  fi
  log "Executing: ${CMD[*]}"
  if ! "${CMD[@]}"; then
    FETCH_RC=$?
    log "WARN: ukmo_cache_fetch.py exited with status ${FETCH_RC}"
  fi

  if [[ -n "$MAIL_QUEUE_CMD" ]]; then
    log "Executing mail queue sync: ${MAIL_QUEUE_CMD}"
    if ! eval "${MAIL_QUEUE_CMD}"; then
      log "WARN: mail queue sync returned non-zero"
    fi
  fi
else
  log "WARN: no Starlink signal/DNS within ${WAIT_SEC}s; skipping network fetch (existing cache preserved)"
  FETCH_RC=4
fi

run_post_sync

RX_END="$(read_counter "/sys/class/net/${WAN_IFACE}/statistics/rx_bytes")"
TX_END="$(read_counter "/sys/class/net/${WAN_IFACE}/statistics/tx_bytes")"
RX_DELTA=$(( RX_END >= RX_START ? RX_END - RX_START : RX_END ))
TX_DELTA=$(( TX_END >= TX_START ? TX_END - TX_START : TX_END ))
TOTAL_DELTA=$(( RX_DELTA + TX_DELTA ))
END_UTC="$(date -u '+%Y-%m-%dT%H:%M:%SZ')"
DURATION_SEC=$(( $(date +%s) - START_EPOCH ))

log "Burst finished in ${DURATION_SEC}s (acquire=${ACQUIRE_SEC}s) | RX=${RX_DELTA}B TX=${TX_DELTA}B TOTAL=${TOTAL_DELTA}B (rc=${FETCH_RC})"

TMP_RECEIPT="${RECEIPT_FILE}.tmp"
cat > "$TMP_RECEIPT" <<EOF
{
  "startedAtUtc": "${START_UTC}",
  "endedAtUtc": "${END_UTC}",
  "acquireSec": ${ACQUIRE_SEC},
  "durationSec": ${DURATION_SEC},
  "interface": "${WAN_IFACE}",
  "tier": "${SYNC_TIER}",
  "linkUp": $( (( LINK_UP == 1 )) && printf 'true' || printf 'false' ),
  "exitCode": ${FETCH_RC},
  "rxBytes": ${RX_DELTA},
  "txBytes": ${TX_DELTA},
  "totalBytes": ${TOTAL_DELTA},
  "totalKiB": $(awk -v b="$TOTAL_DELTA" 'BEGIN { printf "%.2f", b / 1024.0 }')
}
EOF
mv "$TMP_RECEIPT" "$RECEIPT_FILE"

exit "$FETCH_RC"
