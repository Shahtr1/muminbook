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

lost_transport() {
  python3 - "$android_dir/app/build/outputs/androidTest-results/connected" "$ANDROID_SERIAL" <<'PY'
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

report_dir, serial = sys.argv[1:]
reports = [ET.parse(path) for path in Path(report_dir).rglob("TEST-*.xml")]
if any(
    "".join(result.itertext()).strip() or result.attrib
    for report in reports
    for result in report.findall(".//testcase/failure") + report.findall(".//testcase/error")
):
    sys.exit(1)

for report in reports:
    for log in report.findall(".//system-err"):
        content = log.text or ""
        if f"device '{serial}' not found" in content and "Test run failed to complete." in content:
            sys.exit(0)
sys.exit(1)
PY
}

finish() {
  local status=$?
  trap - EXIT
  if (( status != 0 )); then
    {
      timeout 10s adb devices -l || true
      free -m || true
      sudo -n dmesg --ctime | grep -Ei 'out of memory|oom|killed process|qemu|segfault|kvm' | tail -n 80 || true
    } >"$diagnostics_dir/runner.txt" 2>&1
    if lost_transport; then
      echo "transport_lost=true" >>"${GITHUB_OUTPUT:?Missing GitHub Actions output file}"
    fi
  fi
  kill "$logcat_pid" 2>/dev/null || true
  wait "$logcat_pid" 2>/dev/null || true
  exit "$status"
}
trap finish EXIT

(cd "$android_dir" && bash gradlew :app:connectedDebugAndroidTest --console=plain)
