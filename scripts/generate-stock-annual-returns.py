from __future__ import annotations

import argparse
import json
import math
import subprocess
import sys
from pathlib import Path

import pandas as pd
import yfinance as yf


def extract_series(
    data: pd.DataFrame,
    field: str,
) -> pd.Series:
    if isinstance(data.columns, pd.MultiIndex):
        series = data[field]

        if isinstance(series, pd.DataFrame):
            series = series.iloc[:, 0]

        return series.dropna()

    return data[field].dropna()


def sp500_closes(close: pd.Series) -> dict:
    # Reuse the yearly chart's unadjusted closes, including across weekends
    # and year boundaries. An index level is reported in points.
    pair = close.dropna().sort_index().tail(2)
    if len(pair) != 2 or pair.index[0].date() >= pair.index[1].date():
        raise ValueError("Expected two distinct S&P 500 closing sessions")
    if any(not math.isfinite(v) or v <= 0 for v in pair):
        raise ValueError("Invalid S&P 500 closing level")
    return {
        "date": pair.index[1].date().isoformat(),
        "close": round(float(pair.iloc[1]), 2),
        "previous_date": pair.index[0].date().isoformat(),
        "previous_close": round(float(pair.iloc[0]), 2),
    }


def main() -> None:
    parser = argparse.ArgumentParser()

    parser.add_argument("--ticker", required=True)
    parser.add_argument("--name", required=True)
    parser.add_argument("--start", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument(
        "--asset-slug",
        required=True,
        help="Stable asset slug used for generated social assets, e.g. aapl, msft, brkb.",
    )
    parser.add_argument(
        "--annual-only",
        action="store_true",
        help="Generate only the annual-return dataset and skip return-method and social assets.",
    )

    parser.add_argument(
        "--methods-only",
        action="store_true",
        help="Generate only the total-return methods JSON; skip annual data and OG assets.",
    )

    parser.add_argument("--end-exclusive")
    args = parser.parse_args()

    if args.annual_only and args.methods_only:
        parser.error("--annual-only and --methods-only cannot be combined.")

    ticker = args.ticker.upper()

    history = yf.download(
        ticker,
        start=args.start,
        end=args.end_exclusive,
        auto_adjust=False,
        progress=False,
    )

    if history.empty:
        raise RuntimeError(
            f"No historical data returned for {ticker}"
        )

    close = extract_series(
        history,
        "Close",
    )

    adjusted_close = extract_series(
        history,
        "Adj Close",
    )

    close.index = pd.to_datetime(
        close.index
    )

    adjusted_close.index = pd.to_datetime(
        adjusted_close.index
    )

    yearly_close = (
        close
        .resample("YE")
        .last()
        .dropna()
    )

    yearly_adjusted_close = (
        adjusted_close
        .resample("YE")
        .last()
        .dropna()
    )

    returns = (
        yearly_close
        .pct_change()
        .dropna()
        * 100
    )

    total_returns = (
        yearly_adjusted_close
        .pct_change()
        .dropna()
        * 100
    )

    annual = pd.DataFrame({
        "year": returns.index.year,
        "return_pct": returns.values,
    })

    current_year = pd.Timestamp.now().year

    completed = annual[
        annual["year"] < current_year
    ].copy()

    current = annual[
        annual["year"] == current_year
    ]

    records = []

    for _, row in completed.iterrows():
        value = round(float(row["return_pct"]), 4)
        year = int(row["year"])

        records.append({
            "year": year,
            "value": value,
            "label": str(year),
            "status":
                "positive"
                if value >= 0
                else "negative",
        })

    values = completed["return_pct"].astype(float)

    best = completed.loc[values.idxmax()]
    worst = completed.loc[values.idxmin()]

    positive_years = int((values >= 0).sum())
    negative_years = int((values < 0).sum())
    total = len(completed)

    summary = {
        "completed_years_analyzed": total,
        "start_year": int(completed["year"].min()),
        "end_year": int(completed["year"].max()),
        "positive_years": positive_years,
        "negative_years": negative_years,
        "positive_year_pct": round(
            positive_years / total * 100, 2
        ),
        "negative_year_pct": round(
            negative_years / total * 100, 2
        ),
        "average_annual_return_pct": round(
            float(values.mean()), 2
        ),
        "median_annual_return_pct": round(
            float(values.median()), 2
        ),
        "best_year": {
            "year": int(best["year"]),
            "return_pct": round(
                float(best["return_pct"]), 2
            ),
        },
        "worst_year": {
            "year": int(worst["year"]),
            "return_pct": round(
                float(worst["return_pct"]), 2
            ),
        },
    }

    data_through = (
        pd.Timestamp(
            history.index.max()
        )
        .date()
        .isoformat()
    )

    current_snapshot = None

    if not current.empty:
        row = current.iloc[-1]

        current_snapshot = {
            "year": current_year,
            "label": f"{current_year} YTD",
            "return_pct": round(
                float(row["return_pct"]), 2
            ),
            "through_date": data_through,
        }

    payload = {
        "symbol": args.name,
        "ticker": ticker,
        "metric": "Annual Price Return %",
        "return_type": "price_return",
        "source": f"Yahoo Finance / {ticker}",
        "development_source_only": True,
        "methodology": {
            "calculation":
                "Annual price return is calculated using the final available close of each calendar year relative to the final available close of the prior calendar year.",
            "current_year":
                "The current calendar year is shown as YTD and is excluded from completed-year summary statistics.",
        },
        "summary": summary,
        "current_year": current_snapshot,
        "data": records,
    }

    if ticker == "^GSPC" and not args.methods_only:
        snapshot = sp500_closes(close)
        if current_snapshot is not None:
            current_snapshot["through_date"] = snapshot["date"]
        payload["latest_close"] = snapshot

    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)

    root = Path(__file__).resolve().parents[1]
    if (
        ticker == "NVDA"
        and not args.methods_only
        and output.resolve() == root / "src/data/charts/nvdaAnnualReturns.json"
    ):
        import tempfile

        with tempfile.TemporaryDirectory(prefix="tni-nvda-annual-") as temporary:
            pending = Path(temporary) / "annual.json"
            pending.write_text(json.dumps(payload, indent=2), encoding="utf-8")
            subprocess.run(
                [
                    sys.executable,
                    str(root / "scripts/refresh-nvda-drawdowns.py"),
                    "--annual-input", str(pending),
                    "--annual-output", str(output.resolve()),
                ],
                cwd=root,
                check=True,
            )
    elif not args.methods_only:
        output.write_text(
            json.dumps(payload, indent=2),
            encoding="utf-8",
        )

    # Keep Berkshire drawdowns synchronized with annual-return updates.
    # Methods-only runs avoid a duplicate refresh.
    if ticker.replace(".", "-") == "BRK-B" and not args.methods_only:
        subprocess.run(
            [
                sys.executable,
                str(Path(__file__).resolve().parent / "refresh-brkb-drawdowns.py"),
                "--expected-through",
                data_through,
            ],
            cwd=Path(__file__).resolve().parents[1],
            check=True,
        )

    if args.annual_only:
        print(f"Generated annual returns: {output}")
        print(f"Ticker: {ticker}")
        print(f"Completed years: {total}")
        print(f"Current YTD: {current_snapshot}")
        return

    # --------------------------------------------------------
    # Price return vs. total return dataset
    # Used by TNI's shared $10,000 D3 wealth-growth chart.
    # --------------------------------------------------------

    price_by_year = {
        int(index.year):
            float(value)
        for index, value
        in returns.items()
    }

    total_by_year = {
        int(index.year):
            float(value)
        for index, value
        in total_returns.items()
    }

    common_years = sorted(
        set(price_by_year)
        & set(total_by_year)
    )

    return_method_rows = []

    for year in common_years:
        return_method_rows.append({
            "year": year,
            "price_return": round(
                price_by_year[year],
                4,
            ),
            "total_return": round(
                total_by_year[year],
                4,
            ),
            "is_ytd":
                year == current_year,
            "data_through":
                data_through
                if year == current_year
                else f"{year}-12-31",
            "price_source":
                f"Yahoo Finance {ticker} Close",
            "total_return_source":
                f"Yahoo Finance {ticker} Adjusted Close",
            "methodology":
                "yahoo_close_and_adjusted_close",
        })

    return_methods_payload = {
        "dataset":
            f"{args.name} price return and total return",
        "ticker": ticker,
        "start_year":
            common_years[0],
        "end_year":
            common_years[-1],
        "current_year_is_ytd":
            current_year in common_years,
        "data": return_method_rows,
    }

    methods_output = (
        output.parent /
        f"{ticker.lower()}ReturnMethods.json"
    )

    methods_output.write_text(
        json.dumps(
            return_methods_payload,
            indent=2,
        ),
        encoding="utf-8",
    )

    # Automatically register total-return data for existing stocks.
    # Only register datasets written inside src/data/charts.
    root = Path(__file__).resolve().parents[1]
    charts_dir = (root / "src/data/charts").resolve()

    if methods_output.resolve().parent == charts_dir:
        registration_script = (
            Path(__file__).resolve().parent
            / "register-stock-return-methods.py"
        )

        subprocess.run(
            [
                sys.executable,
                str(registration_script),
                "--ticker",
                ticker.replace("-", "."),
            ],
            cwd=root,
            check=True,
        )

    if args.methods_only:
        print(f"Generated total-return methods: {methods_output}")
        return

    # --------------------------------------------------------
    # Berkshire OG is generated with the synchronized drawdown dataset.
    if ticker.replace(".", "-") == "BRK-B":
        print("BRK.B comparison OG already refreshed with drawdowns.")
        return

    # BRANDED TNI SOCIAL / OPEN GRAPH ASSET
    #
    # Every generated stock research article receives the same
    # TNI Research identity automatically.
    # --------------------------------------------------------

    root = Path(__file__).resolve().parents[1]

    social_output = (
        root
        / "public/images/social"
        / f"{args.asset_slug}-stock-intelligence-og.png"
    )

    social_generator = (
        Path(__file__).resolve().parent
        / "generate-stock-social-chart.py"
    )

    subprocess.run(
        [
            sys.executable,
            str(social_generator),
            "--data",
            str(methods_output.resolve().relative_to(root)),
            "--output",
            str(social_output.relative_to(root)),
            "--name",
            args.name,
            "--symbol",
            ticker.replace("-", "."),
        ],
        cwd=root,
        check=True,
    )

    print(f"Generated: {output}")
    print(f"Generated: {methods_output}")
    print(f"Generated: {social_output}")
    print(f"Ticker: {ticker}")
    print(f"Completed years: {total}")
    print(
        f"Range: {summary['start_year']}–"
        f"{summary['end_year']}"
    )
    print(
        f"Average annual return: "
        f"{summary['average_annual_return_pct']}%"
    )
    print(f"Current YTD: {current_snapshot}")


if __name__ == "__main__":
    main()
