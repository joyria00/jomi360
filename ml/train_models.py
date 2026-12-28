"""
Jomi360 Pillar B — Exploratory Land Price & Appreciation Modelling Pipeline
=========================================================================
Trains and validates baseline (Ridge), Random Forest, and XGBoost models on
ml/data/Jomi360_Master.csv with:
  1. Grade-X exclusion & explicit series-group encoding (never conflating
     1975-2010 REHAB panel with 2015-2026 broker/listing observations).
  2. Time-based split (train <= 2010, test > 2010) AND location-aware
     5-fold GroupKFold (grouped by area to prevent spatial leakage).
  3. REHAB panel growth validation (train 1990->2000, test 2000->2010)
     tracking MAE, RMSE, Spearman rank correlation, and directional accuracy.
  4. Quantile-based uncertainty ranges (never single-point guarantees).

Outputs:
  - ml/artifacts/best_price_model.joblib
  - ml/artifacts/model_report.json
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from xgboost import XGBRegressor

ROOT = Path(__file__).resolve().parent
DATA_PATH = ROOT / "data" / "Jomi360_Master.csv"
ARTIFACTS_DIR = ROOT / "artifacts"
ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)


def spearman_rank_corr(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    if len(y_true) < 3:
        return 0.0
    s_true = pd.Series(y_true).rank()
    s_pred = pd.Series(y_pred).rank()
    corr = s_true.corr(s_pred)
    return float(0.0 if pd.isna(corr) else corr)


def map_series_group(series: str) -> str:
    s = str(series).lower()
    if "rehab" in s:
        return "rehab_panel"
    if "broker" in s or "listing" in s or "bikroy" in s:
        return "asking_broker_listing"
    if "derived" in s:
        return "derived"
    return "published_report"


def load_and_clean(csv_path: Path) -> tuple[pd.DataFrame, dict[str, Any]]:
    raw = pd.read_csv(csv_path)
    excluded_x = int((raw["grade"] == "X").sum())
    df = raw[raw["grade"] != "X"].copy()
    df = df.sort_values(["area", "year"]).reset_index(drop=True)

    df["series_group"] = df["series"].apply(map_series_group)
    df["years_since_1975"] = df["year"] - 1975
    df["log_price_mid"] = np.log1p(df["price_mid_lakh"].astype(float))
    df["log_population"] = np.log1p(df["district_population"].fillna(0).astype(float))
    df["has_population"] = df["district_population"].notna().astype(int)
    df["has_cpi"] = df["cpi_2010_100"].notna().astype(int)
    df["has_events"] = df["area_events_up_to_year"].notna().astype(int)
    df["event_count"] = (
        df["area_events_up_to_year"]
        .fillna("")
        .apply(lambda x: len([p for p in str(x).split(";") if p.strip()]) if str(x).strip() else 0)
    )

    audit = {
        "total_raw_rows": int(len(raw)),
        "excluded_grade_x_rows": excluded_x,
        "valid_rows": int(len(df)),
        "unique_areas": int(df["area"].nunique()),
        "year_min": int(df["year"].min()),
        "year_max": int(df["year"].max()),
        "grade_counts": df["grade"].value_counts().to_dict(),
        "zone_counts": df["zone"].value_counts().to_dict(),
        "series_group_counts": df["series_group"].value_counts().to_dict(),
    }
    return df, audit


def build_preprocessor(numeric_cols: list[str], categorical_cols: list[str]) -> ColumnTransformer:
    return ColumnTransformer(
        transformers=[
            (
                "num",
                Pipeline([("imputer", SimpleImputer(strategy="median")), ("scaler", StandardScaler())]),
                numeric_cols,
            ),
            (
                "cat",
                OneHotEncoder(handle_unknown="ignore"),
                categorical_cols,
            ),
        ]
    )


def get_candidate_models(random_state: int = 42) -> dict[str, Any]:
    return {
        "Ridge (Baseline)": Ridge(alpha=2.0),
        "RandomForest": RandomForestRegressor(
            n_estimators=250, max_depth=6, min_samples_leaf=3, random_state=random_state
        ),
        "XGBoost": XGBRegressor(
            n_estimators=220,
            max_depth=4,
            learning_rate=0.05,
            subsample=0.85,
            colsample_bytree=0.85,
            reg_lambda=2.0,
            random_state=random_state,
            objective="reg:squarederror",
        ),
    }


def evaluate_predictions(y_true_log: np.ndarray, y_pred_log: np.ndarray) -> dict[str, float]:
    y_true_lakh = np.expm1(y_true_log)
    y_pred_lakh = np.expm1(np.clip(y_pred_log, 0, 12))
    return {
        "mae_log": round(float(mean_absolute_error(y_true_log, y_pred_log)), 4),
        "rmse_log": round(float(root_mean_squared_error(y_true_log, y_pred_log)), 4),
        "r2_log": round(float(r2_score(y_true_log, y_pred_log)), 4),
        "mae_lakh_bdt": round(float(mean_absolute_error(y_true_lakh, y_pred_lakh)), 2),
        "rmse_lakh_bdt": round(float(root_mean_squared_error(y_true_lakh, y_pred_lakh)), 2),
        "spearman_rank": round(spearman_rank_corr(y_true_log, y_pred_log), 4),
    }


def run_price_level_benchmarks(df: pd.DataFrame) -> tuple[dict[str, Any], str, Pipeline]:
    numeric_cols = [
        "years_since_1975",
        "log_population",
        "has_population",
        "cpi_2010_100",
        "has_cpi",
        "event_count",
        "has_events",
    ]
    categorical_cols = ["zone", "series_group", "grade"]
    feature_cols = numeric_cols + categorical_cols

    X = df[feature_cols]
    y = df["log_price_mid"].to_numpy()
    groups = df["area"].to_numpy()

    # 1) Time-based split: train <= 2010, test > 2010
    train_mask = df["year"] <= 2010
    test_mask = df["year"] > 2010

    # 2) Location-aware 5-fold GroupKFold (by area)
    gkf = GroupKFold(n_splits=5)

    results: dict[str, Any] = {}
    best_name = ""
    best_gkf_rmse = float("inf")
    best_pipeline: Pipeline | None = None

    for name, estimator in get_candidate_models().items():
        # Time-based evaluation
        time_pipe = Pipeline(
            [
                ("prep", build_preprocessor(numeric_cols, categorical_cols)),
                ("model", estimator),
            ]
        )
        time_pipe.fit(X[train_mask], y[train_mask])
        time_preds = time_pipe.predict(X[test_mask])
        time_metrics = evaluate_predictions(y[test_mask], time_preds)

        # GroupKFold evaluation
        oof_preds = np.zeros_like(y)
        for tr_idx, va_idx in gkf.split(X, y, groups):
            fold_pipe = Pipeline(
                [
                    ("prep", build_preprocessor(numeric_cols, categorical_cols)),
                    ("model", get_candidate_models()[name]),
                ]
            )
            fold_pipe.fit(X.iloc[tr_idx], y[tr_idx])
            oof_preds[va_idx] = fold_pipe.predict(X.iloc[va_idx])

        gkf_metrics = evaluate_predictions(y, oof_preds)

        # Uncertainty band calibration (80% empirical residual interval)
        residuals = y - oof_preds
        q10, q90 = np.quantile(residuals, [0.10, 0.90])
        coverage_80 = float(np.mean((residuals >= q10) & (residuals <= q90)))

        results[name] = {
            "time_split_post_2010": time_metrics,
            "location_group_kfold": gkf_metrics,
            "interval_80_coverage": round(coverage_80, 4),
            "log_residual_q10": round(float(q10), 4),
            "log_residual_q90": round(float(q90), 4),
        }

        if gkf_metrics["rmse_log"] < best_gkf_rmse:
            best_gkf_rmse = gkf_metrics["rmse_log"]
            best_name = name

    # Fit best model on full valid dataset and extract feature importances
    final_pipe = Pipeline(
        [
            ("prep", build_preprocessor(numeric_cols, categorical_cols)),
            ("model", get_candidate_models()[best_name]),
        ]
    )
    final_pipe.fit(X, y)
    best_pipeline = final_pipe

    return results, best_name, best_pipeline


def run_rehab_panel_growth_validation(df: pd.DataFrame) -> dict[str, Any]:
    """
    Train on 1990->2000 REHAB compound annual growth rates and validate on 2000->2010
    to check whether prior price level and zone predict future appreciation ranking.
    """
    rehab = df[df["series"] == "REHAB"].sort_values(["area", "year"]).copy()
    rehab["prev_year"] = rehab.groupby("area")["year"].shift(1)
    rehab["prev_price"] = rehab.groupby("area")["price_mid_lakh"].shift(1)
    rehab = rehab.dropna(subset=["prev_year", "prev_price"]).copy()

    rehab["dt_years"] = rehab["year"] - rehab["prev_year"]
    rehab = rehab[rehab["dt_years"] > 0].copy()
    rehab["cagr_pct"] = (
        (rehab["price_mid_lakh"] / rehab["prev_price"]) ** (1.0 / rehab["dt_years"]) - 1.0
    ) * 100.0
    rehab["log_prev_price"] = np.log1p(rehab["prev_price"])

    train_p = rehab[rehab["year"] == 2000]
    test_p = rehab[rehab["year"] == 2010]

    features = ["log_prev_price", "dt_years", "zone"]
    prep = build_preprocessor(["log_prev_price", "dt_years"], ["zone"])

    panel_metrics: dict[str, Any] = {}
    for name, est in get_candidate_models().items():
        pipe = Pipeline([("prep", prep), ("model", est)])
        pipe.fit(train_p[features], train_p["cagr_pct"])
        preds = pipe.predict(test_p[features])
        y_true = test_p["cagr_pct"].to_numpy()
        med_true = float(np.median(y_true))
        above_med_acc = float(np.mean((preds >= np.median(preds)) == (y_true >= med_true)))
        panel_metrics[name] = {
            "train_rows_1990_2000": int(len(train_p)),
            "test_rows_2000_2010": int(len(test_p)),
            "mae_cagr_pct": round(float(mean_absolute_error(y_true, preds)), 2),
            "rmse_cagr_pct": round(float(root_mean_squared_error(y_true, preds)), 2),
            "spearman_rank": round(spearman_rank_corr(y_true, preds), 4),
            "above_median_directional_acc": round(above_med_acc, 4),
        }

    return panel_metrics


def extract_feature_importances(pipe: Pipeline) -> list[dict[str, float | str]]:
    prep: ColumnTransformer = pipe.named_steps["prep"]
    model = pipe.named_steps["model"]
    feature_names = list(prep.get_feature_names_out())

    if hasattr(model, "feature_importances_"):
        importances = model.feature_importances_
    elif hasattr(model, "coef_"):
        importances = np.abs(model.coef_)
    else:
        return []

    pairs = [
        {"feature": str(name), "importance": round(float(val), 4)}
        for name, val in zip(feature_names, importances)
    ]
    pairs.sort(key=lambda x: float(x["importance"]), reverse=True)
    return pairs[:10]


def main() -> None:
    df, audit = load_and_clean(DATA_PATH)
    price_benchmarks, best_model_name, best_pipe = run_price_level_benchmarks(df)
    rehab_growth_benchmarks = run_rehab_panel_growth_validation(df)
    top_features = extract_feature_importances(best_pipe)

    model_path = ARTIFACTS_DIR / "best_price_model.joblib"
    joblib.dump(best_pipe, model_path)

    report = {
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "status": "exploratory_research_prototype",
        "feasibility_gate_note": (
            "Dataset has 127 valid observations across 49 areas, with the consistent REHAB "
            "panel ending in 2010 and sparse asking/broker rows in 2015-2026. Models are "
            "validated strictly as exploratory decision-support ranges, not guaranteed forecasts."
        ),
        "dataset_audit": audit,
        "best_price_level_model": best_model_name,
        "price_level_benchmarks": price_benchmarks,
        "rehab_panel_growth_benchmarks_2000_to_2010": rehab_growth_benchmarks,
        "top_feature_importances": top_features,
    }

    report_path = ARTIFACTS_DIR / "model_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    print(f"Saved model:  {model_path}")
    print(f"Saved report: {report_path}")
    print(f"Best GroupKFold model: {best_model_name}")
    for m_name, m_data in price_benchmarks.items():
        gkf = m_data["location_group_kfold"]
        ts = m_data["time_split_post_2010"]
        print(
            f"  - {m_name:18s} | GroupKFold RMSE(log)={gkf['rmse_log']} R2={gkf['r2_log']} Spearman={gkf['spearman_rank']} "
            f"| Post-2010 RMSE(log)={ts['rmse_log']}"
        )


if __name__ == "__main__":
    main()
