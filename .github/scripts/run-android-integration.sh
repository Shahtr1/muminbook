#!/usr/bin/env bash
set -euo pipefail

android_dir="packages/frontend/android"
diagnostics_dir="$android_dir/app/build/outputs/connected-diagnostics"
mkdir -p "$diagnostics_dir"

# Stream logs while the emulator is still reachable.
adb -s "${ANDROID_SERIAL:?The emulator runner must set ANDROID_SERIAL}" \
  logcat -b main -b system -b crash -v threadtime \
  >"$diagnostics_dir/logcat.txt" 2>&1 &
logcat_pid=$!

finish() {
  local status=$?
  trap - EXIT
  if (( status != 0 )); then
    {
      timeout 10s adb devices -l || true
      free -m || true
      sudo -n dmesg --ctime | grep -Ei 'out of memory|oom|killed process|qemu|segfault|kvm' | tail -n 80 || true
    } >"$diagnostics_dir/runner.txt" 2>&1
  fi
  kill "$logcat_pid" 2>/dev/null || true
  wait "$logcat_pid" 2>/dev/null || true
  exit "$status"
}
trap finish EXIT

(cd "$android_dir" && bash gradlew :app:connectedDebugAndroidTest --console=plain)
