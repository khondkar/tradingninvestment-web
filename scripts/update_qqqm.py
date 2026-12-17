"""Refresh QQQM and the four peer ETFs after the US market closes."""
import os
import subprocess
from pathlib import Path

import pandas as pd
from update_soxl_prices import completed_sessions

if __name__ == "__main__":
    dates, timestamp = completed_sessions(pd.Timestamp.now(tz="UTC"))
    subprocess.run(["node", "scripts/refresh-qqqm.mjs", dates[-1], *dates],
                   cwd=Path(__file__).resolve().parents[1], check=True,
                   env=dict(os.environ, QQQM_CLOSE_TIME=str(timestamp)))
    subprocess.run(["node", "--test", "scripts/tests/qqqm-returns.test.mjs"],
                   cwd=Path(__file__).resolve().parents[1], check=True)
    if os.environ.get("GITHUB_ENV"):
        with open(os.environ["GITHUB_ENV"], "a", encoding="utf-8") as env_file:
            print(f"EXPECTED_CLOSE={dates[-1]}", file=env_file)
