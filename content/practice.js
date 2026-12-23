// Practice-focused entries added December 2026: responsible AI, uncertainty, forecasting baselines,

// data validation and experiment tracking. Every example was run on desktop and on Pyodide's library versions.

ENTRIES.push({
  id: "fairness",
  title: "Fairness Checks for Classifiers",
  category: "Responsible AI",
  tags: ["fairness", "bias", "equalized odds", "demographic parity", "fairlearn"],
  summary: "Compare a model's selection rates and error rates across groups, see which fairness definitions it meets, and understand why you can't usually meet them all.",
  when: ["Any model that makes decisions about people: lending, hiring, healthcare, pricing, moderation.", "Before launch and on a schedule after it, alongside accuracy and drift monitoring.", "When someone asks whether the model treats groups differently and you need numbers, not reassurance."],
  params: [["Selection rate", "Share of each group predicted positive. Demographic parity asks for equal selection rates."], ["TPR / FPR by group", "True and false positive rates per group. Equalized odds asks for both to be equal; equal opportunity only TPR."], ["Difference vs ratio", "Fairlearn reports max − min (0 is parity) or min ÷ max (1 is parity)."], ["Sensitive attribute", "Needed to measure fairness even if the model doesn't use it. Leaving it out of the features doesn't make a model fair."], ["Mitigation", "Pre-processing (reweighting data), in-training constraints (fairlearn reductions), or post-processing (group-specific thresholds)."]],
  pros: ["Turns a vague question into a few comparable numbers per group.", "Works with any classifier; you only need predictions, labels and the group column.", "Group-level error analysis often finds data problems, not just bias."],
  cons: ["Fairness definitions conflict: with different base rates you generally can't equalize every rate at once.", "Small groups give noisy estimates; report counts and intervals.", "Choosing which definition matters is a policy decision, not a technical one."],
  gotchas: ["Dropping the sensitive column doesn't remove bias: other features (zip code, income) can stand in for it.", "Demographic parity can look fine while error rates differ a lot; the example shows exactly that. Always check several metrics.", "Labels can themselves be biased (e.g. past decisions). Equalized odds assumes the labels are a fair measure of the outcome.", "Group-specific thresholds may be restricted by law in some settings. Check before deploying them."],
  code: `import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import confusion_matrix

# Synthetic loan data: group B has a lower base rate and one feature that is noisier for B
rng = np.random.default_rng(0)
n = 6000
group = rng.choice(["A", "B"], size=n, p=[0.7, 0.3])
skill = rng.normal(0, 1, n)
income = skill + rng.normal(0, np.where(group == "A", 0.5, 1.2))      # less informative for B
y = (skill + rng.normal(0, 0.8, n) > np.where(group == "A", 0.0, 0.4)).astype(int)
X = pd.DataFrame({"income": income, "tenure": rng.normal(0, 1, n)})

X_tr, X_te, y_tr, y_te, g_tr, g_te = train_test_split(X, y, group, test_size=0.4, random_state=0, stratify=group)
model = LogisticRegression(max_iter=1000).fit(X_tr, y_tr)     # the sensitive attribute is NOT a feature
pred = model.predict(X_te)

def rates(y_true, y_pred):
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()
    return pd.Series({"n": len(y_true), "base_rate": y_true.mean(), "selection_rate": y_pred.mean(),
                      "TPR": tp / (tp + fn), "FPR": fp / (fp + tn), "accuracy": (tp + tn) / len(y_true)})

by_group = pd.DataFrame({g: rates(y_te[g_te == g], pred[g_te == g]) for g in ["A", "B"]}).T
print(by_group.round(3))

dp_diff = by_group["selection_rate"].max() - by_group["selection_rate"].min()
eo_diff = max(by_group["TPR"].max() - by_group["TPR"].min(), by_group["FPR"].max() - by_group["FPR"].min())
print(f"\\nDemographic parity difference: {dp_diff:.3f}   (0 = equal selection rates)")
print(f"Equalized odds difference:     {eo_diff:.3f}   (0 = equal TPR and FPR)")

# One mitigation: a separate threshold per group (post-processing), here chosen to equalize FPR.
proba = model.predict_proba(X_te)[:, 1]
target_fpr = by_group.loc["A", "FPR"]
thr = {g: float(np.quantile(proba[(g_te == g) & (y_te == 0)], 1 - target_fpr)) for g in ["A", "B"]}
adj = (proba >= np.vectorize(thr.get)(g_te)).astype(int)
after = pd.DataFrame({g: rates(y_te[g_te == g], adj[g_te == g]) for g in ["A", "B"]}).T
print("\\nAfter group-specific thresholds", {g: round(t, 3) for g, t in thr.items()})
print(after[["selection_rate", "TPR", "FPR", "accuracy"]].round(3))
print("Equal FPR now costs group B true positives: with different base rates, not every error rate can be equal at once.")`,
  docs: [["Fairlearn: common fairness metrics", "https://fairlearn.org/main/user_guide/assessment/common_fairness_metrics.html"], ["Fairlearn: assessment with MetricFrame", "https://fairlearn.org/main/user_guide/assessment/index.html"]],
});

ENTRIES.push({
  id: "calibration-conformal",
  title: "Calibrated Probabilities & Conformal Prediction Intervals",
  category: "Evaluation & Tuning",
  tags: ["calibration", "uncertainty", "prediction intervals", "conformal", "reliability diagram"],
  summary: "Make predicted probabilities mean what they say (a 70% prediction is right about 70% of the time), and wrap any regression model in intervals with a coverage guarantee.",
  when: ["Probabilities feed a decision or a cost: risk scores, triage, expected-value calculations.", "You need an honest range, not just a point forecast: inventory, pricing, scheduling.", "Your model (naive Bayes, boosting, SVM, neural net) isn't calibrated out of the box."],
  params: [["method (CalibratedClassifierCV)", "'sigmoid' (Platt) for small data or symmetric errors; 'isotonic' for more than about 1,000 samples."], ["cv", "Calibrate on folds the model didn't train on, never on the training rows themselves."], ["calibration_curve / n_bins", "Reliability diagram: observed positive rate vs average predicted probability per bin."], ["alpha (conformal)", "Miscoverage rate: 0.10 targets 90% intervals."], ["Calibration set", "Held-out rows used only to compute the residual quantile. Larger sets give more stable intervals."]],
  pros: ["Calibration fixes probabilities without changing the ranking (AUC stays about the same).", "Split conformal works with any model and needs only a few lines of code.", "The coverage guarantee needs no assumptions about the model or the error distribution."],
  cons: ["Calibration needs extra held-out data.", "Split conformal gives intervals of the same width everywhere; use conformalized quantile regression for varying uncertainty.", "The guarantee is on average over many calibration sets, so one test set can land slightly under target."],
  gotchas: ["A lower Brier score doesn't prove better calibration; it also rewards discrimination. Look at the reliability diagram too.", "Conformal coverage assumes new data is exchangeable with the calibration data. Under drift or for time series, coverage can break.", "Recalibrate after retraining: calibration belongs to a specific model."],
  code: `import numpy as np
from sklearn.datasets import make_classification, make_regression
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.calibration import CalibratedClassifierCV, calibration_curve
from sklearn.metrics import brier_score_loss
from sklearn.ensemble import HistGradientBoostingRegressor

# ── Part 1: calibrated probabilities ──
X, y = make_classification(n_samples=6000, n_features=20, n_informative=6, random_state=0)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.5, random_state=0)
raw = GaussianNB().fit(X_tr, y_tr)                                        # known to be over-confident
cal = CalibratedClassifierCV(GaussianNB(), method="isotonic", cv=5).fit(X_tr, y_tr)
for name, m in [("GaussianNB (raw)", raw), ("+ isotonic calibration", cal)]:
    p = m.predict_proba(X_te)[:, 1]
    frac_pos, mean_pred = calibration_curve(y_te, p, n_bins=10, strategy="quantile")
    gap = np.mean(np.abs(frac_pos - mean_pred))                           # average distance from the diagonal
    print(f"{name:24s} Brier={brier_score_loss(y_te, p):.3f}  mean |observed - predicted| per bin={gap:.3f}")

# ── Part 2: split conformal prediction intervals (90% coverage) ──
X, y = make_regression(n_samples=4000, n_features=8, noise=25, random_state=1)
X_fit, X_rest, y_fit, y_rest = train_test_split(X, y, test_size=0.5, random_state=1)
X_cal, X_new, y_cal, y_new = train_test_split(X_rest, y_rest, test_size=0.5, random_state=1)

model = HistGradientBoostingRegressor(random_state=0).fit(X_fit, y_fit)   # any model works
alpha = 0.10
scores = np.abs(y_cal - model.predict(X_cal))                             # nonconformity = absolute residual
n = len(scores)
q = np.quantile(scores, np.ceil((n + 1) * (1 - alpha)) / n, method="higher")   # finite-sample correction

pred = model.predict(X_new)
covered = np.mean(np.abs(y_new - pred) <= q)
print(f"\\nInterval: prediction ± {q:.1f}   coverage on new data: {covered:.1%} (target {1 - alpha:.0%})")

# The guarantee is on average over calibration sets, so one split can land a little under 90%.
rng = np.random.default_rng(0)
resid = np.abs(y_rest - model.predict(X_rest))
cov = []
for _ in range(200):
    idx = rng.permutation(len(resid)); c, t = idx[:n], idx[n:]
    qq = np.quantile(resid[c], np.ceil((n + 1) * (1 - alpha)) / n, method="higher")
    cov.append(np.mean(resid[t] <= qq))
print(f"Average coverage over 200 random calibration splits: {np.mean(cov):.1%}")`,
  docs: [["scikit-learn: probability calibration", "https://scikit-learn.org/stable/modules/calibration.html"], ["Angelopoulos & Bates: A Gentle Introduction to Conformal Prediction", "https://arxiv.org/abs/2107.07511"]],
});

ENTRIES.push({
  id: "forecast-baselines",
  title: "Forecasting Baselines, ETS & Backtesting",
  category: "Time Series",
  tags: ["forecasting", "naive", "seasonal naive", "exponential smoothing", "STL", "MASE", "backtest"],
  summary: "Benchmark every forecast against naive and seasonal-naive baselines, try exponential smoothing, and judge methods with a rolling-origin backtest and MASE.",
  when: ["Before any fancier model (ARIMA, gradient boosting, LSTM): you need to know what 'good' means.", "Series with clear trend and seasonality, like sales, demand, traffic or energy.", "Comparing methods fairly across several time periods instead of one lucky holdout."],
  params: [["Naive / seasonal naive", "Last value, or the value from the same season last cycle. Benchmarks, not the method of choice."], ["ExponentialSmoothing(trend, seasonal, seasonal_periods, damped_trend)", "Holt-Winters ETS. Damping keeps long-horizon trends from running away."], ["STL(period, robust=True)", "Splits a series into trend, season and remainder; robust down-weights outliers."], ["Rolling origin", "Refit at several cut-off dates and forecast the next h steps each time; average the errors."], ["MASE", "Mean absolute error scaled by the in-sample (seasonal) naive error. Below 1 beats the naive benchmark."]],
  pros: ["Baselines take minutes and often beat complex models more than you'd expect.", "MASE compares accuracy across series with different scales.", "Backtesting shows how much accuracy varies between periods."],
  cons: ["ETS models one series at a time and can't use outside drivers.", "Backtests are slower: one fit per origin per model.", "Seasonal naive needs at least one full season of history."],
  gotchas: ["A single holdout can flatter or punish a method by luck; use several origins.", "Never fit anything (scalers, decompositions) on data after the forecast origin.", "MAPE breaks down near zero and penalizes over- and under-forecasts unequally; prefer MASE or MAE."],
  code: `import numpy as np
import pandas as pd
import statsmodels.api as sm
from statsmodels.tsa.holtwinters import ExponentialSmoothing
from statsmodels.tsa.seasonal import STL
import matplotlib.pyplot as plt

# Monthly atmospheric CO2 (ships with statsmodels, no download)
y = sm.datasets.co2.load_pandas().data["co2"].resample("MS").mean().interpolate().loc["1970":]
m, h = 12, 12                                     # season length, forecast horizon

def naive(train, h):        return np.repeat(train.iloc[-1], h)
def seasonal_naive(train, h): return np.resize(train.iloc[-m:].to_numpy(), h)
def ets(train, h):
    fit = ExponentialSmoothing(train, trend="add", damped_trend=True, seasonal="add", seasonal_periods=m).fit()
    return fit.forecast(h).to_numpy()

def mase(actual, fc, train):
    scale = np.mean(np.abs(train.to_numpy()[m:] - train.to_numpy()[:-m]))   # in-sample seasonal-naive MAE
    return np.mean(np.abs(actual - fc)) / scale

# Rolling-origin backtest: refit at 8 yearly origins, forecast the next 12 months each time
origins = range(len(y) - 8 * h, len(y) - h + 1, h)
results = {name: [] for name in ["naive", "seasonal naive", "ETS"]}
for o in origins:
    train, test = y.iloc[:o], y.iloc[o:o + h].to_numpy()
    for name, f in [("naive", naive), ("seasonal naive", seasonal_naive), ("ETS", ets)]:
        results[name].append(mase(test, f(train, h), train))
print(pd.DataFrame(results).agg(["mean", "max"]).T.round(2).rename(columns={"mean": "MASE mean", "max": "MASE worst"}))

# STL decomposition of the series, then the last backtest window
stl = STL(y, period=m, robust=True).fit()
fig, ax = plt.subplots(1, 2, figsize=(11, 3.6))
ax[0].plot(stl.trend, color="#0072B2", label="trend")
ax[0].plot(y.index, stl.trend + stl.seasonal, color="#999999", lw=0.8, label="trend + season")
ax[0].set_title("STL: a steady trend plus a yearly cycle"); ax[0].legend(frameon=False)
train, test = y.iloc[:origins[-1]], y.iloc[origins[-1]:origins[-1] + h]
ax[1].plot(train.loc["1995":], color="#333333", label="history")
ax[1].plot(test, color="#333333", ls=":", label="actual")
ax[1].plot(test.index, seasonal_naive(train, h), color="#E69F00", label="seasonal naive")
ax[1].plot(test.index, ets(train, h), color="#0072B2", label="ETS")
ax[1].set_title("Last backtest window: ETS beats the benchmark"); ax[1].legend(frameon=False, fontsize=8)
ax[0].set_ylabel("CO₂ (ppm)")
for a in ax: a.spines[["top", "right"]].set_visible(False)
plt.tight_layout(); plt.show()`,
  docs: [["Hyndman & Athanasopoulos: Forecasting: Principles and Practice (3rd ed.)", "https://otexts.com/fpp3/"], ["statsmodels: ExponentialSmoothing", "https://www.statsmodels.org/stable/generated/statsmodels.tsa.holtwinters.ExponentialSmoothing.html"], ["statsmodels: STL", "https://www.statsmodels.org/stable/generated/statsmodels.tsa.seasonal.STL.html"]],
  images: [["assets/figures/forecast-baselines-1.webp", "Left: CO2 trend from STL with the seasonal cycle. Right: the last backtest year, where the ETS forecast tracks the actual values and seasonal naive falls short."]],
});

ENTRIES.push({
  id: "data-validation",
  title: "Data Validation & Leakage Checks",
  category: "ML Workflow",
  tags: ["data quality", "schema", "pandera", "leakage", "pipeline"],
  summary: "Check every incoming batch against a schema (types, ranges, allowed values, uniqueness), and catch the leakage that makes useless models look accurate.",
  when: ["Any pipeline that runs more than once: training data refreshes, scheduled scoring, dashboards.", "A model scores suspiciously well, or much worse in production than in testing.", "Data comes from another team or an outside vendor."],
  params: [["Schema", "Per column: type, nullable, min/max, allowed values, unique. Keep it in version control next to the code."], ["Fail vs warn", "Stop the pipeline on hard violations (wrong types, impossible values); log soft ones (new categories)."], ["pandera", "A library for the same checks as declarative schemas, for pandas and polars DataFrames."], ["Pipeline", "Put every fitted step (scaling, imputation, feature selection) inside a scikit-learn Pipeline so CV refits it per fold."], ["Time and group splits", "Split by time or entity when rows aren't independent (TimeSeriesSplit, GroupKFold)."]],
  pros: ["Cheap checks catch silent failures before they reach a model or a report.", "The leakage demo is a quick test for your own pipeline: run it on shuffled labels.", "Schemas document what the data is supposed to look like."],
  cons: ["Schemas need maintenance when the data legitimately changes.", "Checks catch what you thought to check; they don't prove the data is right.", "Some leakage (future information in a feature) needs domain knowledge to spot."],
  gotchas: ["Target leakage: a feature recorded after the outcome (e.g. 'refund issued' when predicting churn) gives near-perfect scores that vanish in production.", "Preprocessing on all rows before splitting (scaling, imputation, feature selection) leaks test information. The example gets 79% accuracy on pure noise this way.", "Duplicate or near-duplicate rows across train and test inflate scores; deduplicate or split by entity.", "If shuffled labels still score well above chance, something leaks."],
  code: `import numpy as np
import pandas as pd
from sklearn.datasets import make_classification
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline

# ── Part 1: check incoming data against a schema before using it ──
SCHEMA = {
    "customer_id": {"dtype": "int", "unique": True, "nullable": False},
    "age":         {"dtype": "int", "min": 18, "max": 110, "nullable": False},
    "plan":        {"allowed": {"basic", "pro", "team"}, "nullable": False},
    "spend":       {"dtype": "float", "min": 0, "nullable": True},
}

def validate(df, schema):
    problems = []
    for col, rules in schema.items():
        if col not in df:
            problems.append(f"{col}: missing column"); continue
        s = df[col]
        if not rules.get("nullable", True) and s.isna().any():
            problems.append(f"{col}: {s.isna().sum()} missing values")
        if rules.get("dtype") == "int" and not pd.api.types.is_integer_dtype(s):
            problems.append(f"{col}: expected integers, got {s.dtype}")
        if rules.get("dtype") == "float" and not pd.api.types.is_numeric_dtype(s):
            problems.append(f"{col}: expected numbers, got {s.dtype}")
        if "min" in rules and (s < rules["min"]).any():
            problems.append(f"{col}: {(s < rules['min']).sum()} values below {rules['min']}")
        if "max" in rules and (s > rules["max"]).any():
            problems.append(f"{col}: {(s > rules['max']).sum()} values above {rules['max']}")
        if "allowed" in rules and not s.dropna().isin(rules["allowed"]).all():
            problems.append(f"{col}: unexpected values {sorted(set(s.dropna()) - rules['allowed'])}")
        if rules.get("unique") and s.duplicated().any():
            problems.append(f"{col}: {s.duplicated().sum()} duplicates")
    extra = set(df) - set(schema)
    if extra:
        problems.append(f"unexpected columns: {sorted(extra)}")
    return problems

batch = pd.DataFrame({"customer_id": [1, 2, 2, 4], "age": [34, 17, 52, 41],
                      "plan": ["pro", "basic", "enterprise", "team"], "spend": [12.5, None, -3.0, 40.0]})
for p in validate(batch, SCHEMA) or ["all checks passed"]:
    print("•", p)

# ── Part 2: leakage makes a useless model look good ──
# Pure noise: no feature is related to the label, so honest accuracy is ~50%.
rng = np.random.default_rng(0)
X = rng.normal(size=(200, 5000)); y = rng.integers(0, 2, 200)

# Wrong: pick the 20 "best" features on ALL rows, then cross-validate
X_sel = SelectKBest(f_classif, k=20).fit_transform(X, y)
leaky = cross_val_score(LogisticRegression(max_iter=1000), X_sel, y, cv=5).mean()
# Right: selection happens inside each training fold
honest = cross_val_score(make_pipeline(SelectKBest(f_classif, k=20), LogisticRegression(max_iter=1000)), X, y, cv=5).mean()
print(f"\\nCV accuracy on pure noise, selection before CV: {leaky:.2f}  (leaky)")
print(f"CV accuracy on pure noise, selection inside CV: {honest:.2f}  (honest)")`,
  docs: [["scikit-learn: common pitfalls (data leakage)", "https://scikit-learn.org/stable/common_pitfalls.html"], ["pandera documentation", "https://pandera.readthedocs.io/en/stable/"]],
});

ENTRIES.push({
  id: "mlflow-tracking",
  title: "Experiment Tracking with MLflow",
  category: "MLOps",
  tags: ["mlflow", "experiment tracking", "model registry", "reproducibility"],
  summary: "Log every training run's parameters, metrics, code version and model, so you can compare runs, reproduce the best one and hand it to deployment.",
  when: ["You've lost track of which settings produced which score.", "Several people train models on the same problem.", "You need an audit trail from a deployed model back to its data, code and parameters."],
  params: [["set_tracking_uri", "Where runs are stored: a local SQLite file, or a shared tracking server for a team."], ["set_experiment", "Groups related runs (one per problem or dataset)."], ["start_run / log_params / log_metric", "One run per training job; log the inputs and the scores."], ["mlflow.sklearn.log_model", "Saves the model with its environment and an input example, ready to load or serve."], ["mlflow.autolog()", "Logs parameters, metrics and models automatically for supported libraries."]],
  pros: ["Comparing runs in the UI replaces spreadsheets of results.", "Models are stored with what's needed to reload them.", "Works with any library; autologging covers the common ones."],
  cons: ["One more service to run and back up if you use a shared server.", "Logging everything gets noisy; decide what matters.", "Doesn't version your data by itself; log a data hash or version tag."],
  gotchas: ["Recent MLflow refuses the plain ./mlruns folder by default (it's in maintenance mode); use a database such as sqlite:///mlflow.db.", "MLflow now saves scikit-learn models with skops, which refuses types you haven't approved. Pass skops_trusted_types only for models you created.", "Log the random seed and data version, or the 'best run' may not be reproducible."],
  code: `import mlflow
from sklearn.datasets import load_breast_cancer
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import train_test_split

mlflow.set_tracking_uri("sqlite:///mlflow.db")   # local SQLite file; use a server URI to share runs with a team
mlflow.set_experiment("breast-cancer")

X, y = load_breast_cancer(return_X_y=True)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, stratify=y, random_state=0)

for lr in [0.03, 0.1, 0.3]:
    with mlflow.start_run(run_name=f"hgb-lr{lr}"):
        params = {"learning_rate": lr, "max_leaf_nodes": 15, "random_state": 0}
        model = HistGradientBoostingClassifier(**params).fit(X_tr, y_tr)
        auc = roc_auc_score(y_te, model.predict_proba(X_te)[:, 1])
        mlflow.log_params(params)
        mlflow.log_metric("test_auc", auc)
        mlflow.set_tag("dataset", "sklearn breast_cancer")
        # MLflow saves scikit-learn models with skops, which only loads types you've approved.
        mlflow.sklearn.log_model(model, name="model", input_example=X_tr[:2],
            skops_trusted_types=["sklearn.ensemble._hist_gradient_boosting.predictor.TreePredictor"])

runs = mlflow.search_runs(experiment_names=["breast-cancer"], order_by=["metrics.test_auc DESC"])
print(runs[["tags.mlflow.runName", "params.learning_rate", "metrics.test_auc"]].head())
# Browse and compare runs:  mlflow server --backend-store-uri sqlite:///mlflow.db --port 5000`,
  docs: [["MLflow: tracking", "https://mlflow.org/docs/latest/ml/tracking/"], ["MLflow: migrating from the file store", "https://mlflow.org/docs/latest/self-hosting/migrate-from-file-store"]],
});
