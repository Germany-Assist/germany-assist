#!/usr/bin/env python3
"""Local production health checks with Resend email alerts.

Runs on the production server as the deploy user (cron every 15 minutes).
Checks disk, memory, container health/restart loops, daily database backup
freshness/failure marker and TLS certificate expiry. Sends a throttled email
through the existing Resend configuration in the production .env when an issue
is found. Secret values are never printed or logged.

Usage:
  python3 server-health-alerts.py            # check and email if needed
  python3 server-health-alerts.py --dry-run  # print issues only, no email/state
"""

from __future__ import annotations

import datetime as dt
import glob
import json
import os
import re
import subprocess
import sys
import time
import urllib.request

ENV_PATH = "/var/www/germany-assist/.env"
STATE_PATH = "/home/deploy/.ga-health-alert-state.json"
BACKUP_DIR = "/home/deploy/backups/germany-assist-production"
CONTAINERS = ["ga-prod-app", "ga-prod-postgres", "ga-prod-redis"]
CERT_DOMAINS = ["germany-assist.com", "staging.germany-assist.com"]
DISK_THRESHOLD = 85
MEMORY_THRESHOLD = 90
BACKUP_MAX_AGE_HOURS = 26
CERT_MIN_DAYS = 21
ALERT_COOLDOWN_SECONDS = 6 * 60 * 60
DRY_RUN = "--dry-run" in sys.argv


def load_env(path: str) -> dict[str, str]:
    values: dict[str, str] = {}
    try:
        with open(path, encoding="utf-8") as handle:
            for raw in handle:
                line = raw.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, value = line.split("=", 1)
                value = value.strip()
                if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
                    value = value[1:-1]
                values[key.strip()] = value
    except OSError:
        pass
    return values


def run(cmd: list[str] | str, timeout: int = 30) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        cmd,
        shell=isinstance(cmd, str),
        text=True,
        capture_output=True,
        timeout=timeout,
        check=False,
    )


def check_disk() -> tuple[list[str], dict]:
    issues: list[str] = []
    result = run("df -P / | awk 'NR==2{gsub(\"%\",\"\",$5); print $5}'")
    try:
        used = int(result.stdout.strip())
        if used >= DISK_THRESHOLD:
            issues.append(f"disk: / is {used}% full (threshold {DISK_THRESHOLD}%)")
    except ValueError:
        issues.append("disk: could not read / usage")
    return issues, {}


def check_memory() -> tuple[list[str], dict]:
    issues: list[str] = []
    info: dict[str, int] = {}
    try:
        with open("/proc/meminfo", encoding="utf-8") as handle:
            for line in handle:
                match = re.match(r"(\w+):\s+(\d+)", line)
                if match:
                    info[match.group(1)] = int(match.group(2))
        total = info.get("MemTotal", 0)
        available = info.get("MemAvailable", 0)
        if total <= 0:
            raise ValueError("missing MemTotal")
        used_pct = round((total - available) / total * 100)
        if used_pct >= MEMORY_THRESHOLD:
            issues.append(
                f"memory: {used_pct}% used (threshold {MEMORY_THRESHOLD}%)"
            )
    except (OSError, ValueError):
        issues.append("memory: could not read /proc/meminfo")
    return issues, {}


def check_containers() -> tuple[list[str], dict]:
    issues: list[str] = []
    counts: dict[str, int] = {}
    for name in CONTAINERS:
        result = run(
            [
                "docker",
                "inspect",
                "--format",
                "{{.State.Status}}|{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}|{{.RestartCount}}",
                name,
            ]
        )
        status = result.stdout.strip()
        if result.returncode != 0 or not status:
            issues.append(f"container: {name} is missing")
            continue
        state, health, restart_count = (status.split("|") + ["", "", "0"])[:3]
        try:
            counts[name] = int(restart_count)
        except ValueError:
            counts[name] = 0
        if state != "running":
            issues.append(f"container: {name} state is {state}")
        elif health not in ("healthy", "none"):
            issues.append(f"container: {name} health is {health}")
    return issues, {"restartCounts": counts}


def check_backup() -> tuple[list[str], dict]:
    issues: list[str] = []
    failure_marker = os.path.join(BACKUP_DIR, ".last-failure")
    if os.path.exists(failure_marker):
        try:
            with open(failure_marker, encoding="utf-8") as handle:
                failed_at = handle.read().strip()
        except OSError:
            failed_at = "unknown time"
        issues.append(f"backup: last run failed at {failed_at}")

    dumps = glob.glob(os.path.join(BACKUP_DIR, "daily-*.dump"))
    if not dumps:
        issues.append("backup: no daily database dump found")
    else:
        latest = max(dumps, key=os.path.getmtime)
        age_hours = (time.time() - os.path.getmtime(latest)) / 3600
        if age_hours > BACKUP_MAX_AGE_HOURS:
            issues.append(
                f"backup: latest daily dump is {age_hours:.1f}h old "
                f"(threshold {BACKUP_MAX_AGE_HOURS}h)"
            )
    return issues, {}


def check_certificates() -> tuple[list[str], dict]:
    issues: list[str] = []
    for domain in CERT_DOMAINS:
        result = run(
            f"echo | openssl s_client -servername {domain} -connect 127.0.0.1:443 2>/dev/null "
            "| openssl x509 -enddate -noout",
            timeout=20,
        )
        match = re.search(r"notAfter=(.+)", result.stdout)
        if not match:
            issues.append(f"tls: could not read certificate expiry for {domain}")
            continue
        try:
            expires = dt.datetime.strptime(
                match.group(1).strip(), "%b %d %H:%M:%S %Y %Z"
            ).replace(tzinfo=dt.timezone.utc)
        except ValueError:
            issues.append(f"tls: could not parse certificate expiry for {domain}")
            continue
        days_left = (expires - dt.datetime.now(dt.timezone.utc)).total_seconds() / 86400
        if days_left < CERT_MIN_DAYS:
            issues.append(
                f"tls: {domain} certificate expires in {days_left:.1f} days "
                f"(threshold {CERT_MIN_DAYS})"
            )
    return issues, {}


def load_state() -> dict:
    try:
        with open(STATE_PATH, encoding="utf-8") as handle:
            state = json.load(handle)
            if isinstance(state, dict):
                return state
    except (OSError, ValueError):
        pass
    return {"alerts": {}, "restartCounts": {}}


def save_state(state: dict) -> None:
    tmp_path = STATE_PATH + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as handle:
        json.dump(state, handle, indent=2, sort_keys=True)
    os.chmod(tmp_path, 0o600)
    os.replace(tmp_path, STATE_PATH)


def check_restart_delta(current: dict, previous: dict) -> list[str]:
    issues: list[str] = []
    for name, count in current.items():
        old = previous.get(name, count)
        if count - old >= 2:
            issues.append(
                f"container: {name} restarted {count - old} times since last check"
            )
    return issues


def send_email(env: dict[str, str], subject: str, body: str) -> bool:
    api_key = env.get("RESEND_API_KEY", "")
    sender = env.get("EMAIL_FROM", "Germany Assist <no-reply@germany-assist.com>")
    recipients_raw = (
        env.get("SUPPORT_REPORT_EMAILS")
        or env.get("COMPANY_EMAIL")
        or "support@germany-assist.com"
    )
    recipients = [item.strip() for item in recipients_raw.split(",") if item.strip()]
    if not api_key or not recipients:
        print("email skipped: missing Resend configuration or recipient")
        return False

    payload = json.dumps(
        {"from": sender, "to": recipients, "subject": subject, "text": body}
    ).encode("utf-8")
    request = urllib.request.Request(
        "https://api.resend.com/emails",
        data=payload,
        method="POST",
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            return 200 <= response.status < 300
    except Exception as exc:  # noqa: BLE001
        print(f"email send failed: {type(exc).__name__}")
        return False


def main() -> int:
    state = load_state()
    issues: list[str] = []
    restart_counts: dict[str, int] = {}

    for checker in (
        check_disk,
        check_memory,
        check_containers,
        check_backup,
        check_certificates,
    ):
        found, meta = checker()
        issues.extend(found)
        if "restartCounts" in meta:
            restart_counts = meta["restartCounts"]

    previous_restarts = state.get("restartCounts", {})
    if previous_restarts:
        issues.extend(check_restart_delta(restart_counts, previous_restarts))

    if DRY_RUN:
        if issues:
            for issue in issues:
                print(f"ISSUE: {issue}")
        else:
            print("OK: no issues")
        print(f"restartCounts: {json.dumps(restart_counts, sort_keys=True)}")
        return 0

    now = time.time()
    alert_times = state.get("alerts", {})
    active_keys = set(issues)
    for key in list(alert_times):
        if key not in active_keys:
            del alert_times[key]

    due = [
        issue
        for issue in issues
        if now - float(alert_times.get(issue, 0)) >= ALERT_COOLDOWN_SECONDS
    ]

    if issues:
        print(f"{dt.datetime.now(dt.timezone.utc).isoformat()} issues={len(issues)}")
        if due and send_email(
            load_env(ENV_PATH),
            f"Germany Assist production alert ({len(issues)} issue(s))",
            "Automated production health check found:\n\n"
            + "\n".join(f"- {issue}" for issue in issues)
            + "\n\nHost: 167.233.108.26\n",
        ):
            for issue in due:
                alert_times[issue] = now
            print(f"alert email sent for {len(due)} issue(s)")
    else:
        print(f"{dt.datetime.now(dt.timezone.utc).isoformat()} OK")

    state["alerts"] = alert_times
    state["restartCounts"] = restart_counts
    save_state(state)
    return 0


if __name__ == "__main__":
    sys.exit(main())
