"""Run the same verified SOXL closing-price refresh locally and on GitHub Actions.

Install npm dependencies and pandas-market-calendars, then run npm run update:soxl.
"""
import os
from pathlib import Path
import subprocess
import sys

import pandas as pd
import pandas_market_calendars as calendars

ROOT = Path(__file__).resolve().parents[1]


def completed_sessions(now):
    schedule = calendars.get_calendar("NASDAQ").schedule(
        start_date=(now - pd.Timedelta(days=90)).date(), end_date=now.date())
    closed = schedule.loc[schedule.market_close <= now]
    return list(closed.index.strftime("%Y-%m-%d")), int(closed.market_close.iloc[-1].timestamp())


def main():
    dates, timestamp = completed_sessions(pd.Timestamp.now(tz="UTC"))
    through = dates[-1]
    env = dict(os.environ, EXPECTED_CLOSE=through, SOXL_CLOSE_TIME=str(timestamp))
    print(f"Updating SOXL, SMH, USD and the ten SOXL stocks through {through}", flush=True)
    subprocess.run(["node", "scripts/refresh-soxl.mjs", through, *dates], cwd=ROOT, env=env, check=True)
    subprocess.run([sys.executable, "scripts/generate-soxl-three-way-recovery.py"], cwd=ROOT, check=True)
    subprocess.run(["node", "--test", "scripts/tests/soxl-returns.test.mjs"], cwd=ROOT, env=env, check=True)
    if os.environ.get("GITHUB_ENV"):
        with open(os.environ["GITHUB_ENV"], "a", encoding="utf-8") as env_file:
            print(f"EXPECTED_CLOSE={through}", file=env_file)


if __name__ == "__main__":
    main()
