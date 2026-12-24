#!/usr/bin/env python3
"""Draw the concept figures: the pictures under "How it works" (assets/concepts/<entry id>.webp).

    python3 tools/concept_figures.py              # all of them
    python3 tools/concept_figures.py kmeans svm   # just these

Each function below is named after its entry (dashes become underscores) and draws from real computations or
simulated data; captions and alt text are in content/visuals.js. Colors and style follow the "A Clean Plotting
Style" entry. Needs the libraries in requirements.txt, and Pillow.
"""
import io
import pathlib
import sys
import warnings

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import LinearSegmentedColormap, ListedColormap
from matplotlib.patches import Ellipse, Rectangle

warnings.filterwarnings("ignore")
OUT = pathlib.Path(__file__).resolve().parent.parent / "assets" / "concepts"
P = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"]
INK, INK2, GRID, AXIS = "#191919", "#666666", "#e7e7e7", "#c2c2c2"
TINT = ListedColormap(["#d9e8fb", "#fde3d6", "#d2f3ea"])
BLUES = LinearSegmentedColormap.from_list("b", ["#f4f8fe", "#8fbdf2", "#257de0", "#0f3f7a"])
plt.rcParams.update({
    "font.size": 11, "axes.titlesize": 12, "axes.titleweight": "semibold", "axes.titlelocation": "left",
    "axes.spines.top": False, "axes.spines.right": False, "axes.edgecolor": AXIS, "axes.labelcolor": INK2,
    "xtick.color": INK2, "ytick.color": INK2, "text.color": INK, "axes.axisbelow": True, "lines.linewidth": 2,
    "legend.frameon": False, "axes.prop_cycle": plt.cycler(color=P), "figure.facecolor": "white"})


def row(n, h=3.6, w=11, **k):
    fig, ax = plt.subplots(1, n, figsize=(w, h), **k)
    return ax


def dots(ax, X, c, s=26, **k):
    ax.scatter(X[:, 0], X[:, 1], c=c, s=s, edgecolor="white", linewidth=0.7, **k)


def bare(*axes):
    for a in axes:
        a.set_xticks([]); a.set_yticks([])


def region(ax, predict, X, pad=0.5, cmap=TINT, n=250):
    (x0, y0), (x1, y1) = X.min(0) - pad, X.max(0) + pad
    gx, gy = np.meshgrid(np.linspace(x0, x1, n), np.linspace(y0, y1, n))
    z = np.asarray(predict(np.c_[gx.ravel(), gy.ravel()])).reshape(gx.shape)
    ax.pcolormesh(gx, gy, z, cmap=cmap, vmin=0, vmax=cmap.N - 1, shading="auto", rasterized=True)
    ax.set_xlim(x0, x1); ax.set_ylim(y0, y1)
    return gx, gy


def cls(y):
    return [P[int(i)] for i in y]


# ── Statistics ──
def distributions():
    from scipy import stats
    a, b, c = row(3)
    x = np.linspace(-4, 8, 300)
    for (m, s), col in zip([(0, 1), (0, 2), (3, 1)], P):
        a.plot(x, stats.norm.pdf(x, m, s), color=col, label=f"mean {m}, sd {s}")
    a.set_title("Normal: many small effects"); a.legend(fontsize=9)
    k = np.arange(0, 13)
    b.bar(k - 0.2, stats.binom.pmf(k, 10, 0.3), 0.38, color=P[0], label="binomial: 10 tries at 0.3")
    b.bar(k + 0.2, stats.poisson.pmf(k, 3), 0.38, color=P[1], label="Poisson: 3 on average")
    b.set_xticks(range(0, 13, 2)); b.set_title("Counts"); b.legend(fontsize=9); b.set_ylim(0, 0.36)
    rng = np.random.default_rng(0)
    for n, col in zip((1, 5, 40), P):
        c.hist(rng.exponential(1, (40000, n)).mean(1), bins=np.linspace(0, 3, 70), density=True, histtype="step", color=col, lw=2, label=f"mean of {n}")
    c.set_title("Averages of skewed data turn normal"); c.legend(fontsize=9)


def correlation():
    rng = np.random.default_rng(1)
    x = rng.uniform(-3, 3, 150)
    out = np.r_[rng.normal(0, 0.5, (149, 2)), [[8, 8]]]
    sets = [("Straight line", x, x + rng.normal(0, 0.8, 150)), ("U shape: r misses it", x, x**2 + rng.normal(0, 0.6, 150)),
            ("No relationship", x, rng.normal(0, 1, 150)), ("One outlier creates r", *out.T)]
    for ax, (t, a, b) in zip(row(4, 3.1), sets):
        ax.scatter(a, b, s=16, color=P[0], edgecolor="white", linewidth=0.5)
        ax.set_title(f"{t}\nr = {np.corrcoef(a, b)[0, 1]:.2f}", fontsize=11); bare(ax)


def association_measures():
    rng = np.random.default_rng(0)
    g = np.repeat([0, 1, 2], 80)
    x = g * 3 + rng.normal(0, 1, 240); y = g * 3 - 0.8 * (x - g * 3) + rng.normal(0, 0.5, 240)
    a, b = row(2, 3.8, 10)
    a.scatter(x, y, s=22, color=INK2, edgecolor="white", linewidth=0.5)
    a.plot(np.sort(x), np.polyval(np.polyfit(x, y, 1), np.sort(x)), color=INK)
    a.set_title("All data together: rising")
    for k in range(3):
        xx, yy = x[g == k], y[g == k]
        b.scatter(xx, yy, s=22, color=P[k], edgecolor="white", linewidth=0.5, label=f"group {k + 1}")
        b.plot(np.sort(xx), np.polyval(np.polyfit(xx, yy, 1), np.sort(xx)), color=P[k])
    b.set_title("Same data by group: falling in each"); b.legend(fontsize=9)
    for ax in (a, b): ax.set(xlabel="x", ylabel="y")


def outliers():
    d = np.array([1, 2, 3, 4, 100.0]); a = row(1, 2.3, 9)
    a.scatter(d, np.zeros(5), s=90, color=[P[0]] * 4 + [P[1]], zorder=3, edgecolor="white")
    m, s = d.mean(), d.std(ddof=1)
    a.axvspan(m - 3 * s, m + 3 * s, ymin=0.55, ymax=0.75, color=P[0], alpha=0.25); a.text(m, 0.24, "mean ± 3 sd: the outlier counts as normal", ha="center", va="center", fontsize=10)
    w = 3.5 / 0.6745
    a.axvspan(3 - w, 3 + w, ymin=0.25, ymax=0.45, color=P[2], alpha=0.5); a.text(3 + w + 2, -0.24, "median ± 3.5 robust units: the outlier stands out", va="center", fontsize=10)
    a.set_ylim(-0.8, 0.8); a.set_yticks([]); a.spines["left"].set_visible(False); a.set_title("Values 1, 2, 3, 4 and 100")


def confidence_intervals():
    from scipy import stats
    rng = np.random.default_rng(5); a = row(1, 3.9, 10); miss = 0
    for i in range(60):
        s = rng.normal(50, 10, 25); h = stats.t.ppf(0.975, 24) * s.std(ddof=1) / 5; ok = abs(s.mean() - 50) <= h; miss += not ok
        a.plot([i, i], [s.mean() - h, s.mean() + h], color=P[0] if ok else P[1], lw=2.4); a.plot(i, s.mean(), "o", ms=3.5, color=INK)
    a.axhline(50, color=INK, lw=1); a.set(xlabel="60 repeated samples of 25", ylabel="value", title=f"95% intervals from 60 samples: {miss} (orange) miss the true mean of 50")


def bayesian_ab():
    from scipy import stats
    x = np.linspace(0.05, 0.2, 400); a, b = row(2, 3.5, 10)
    for (s, n, name), c in zip([(100, 1000, "A: 100 of 1,000"), (130, 1000, "B: 130 of 1,000")], P):
        d = stats.beta(1 + s, 1 + n - s).pdf(x); a.fill_between(x, d, color=c, alpha=0.2); a.plot(x, d, color=c, label=name)
    a.legend(fontsize=9); a.set(title="What we believe about each rate", xlabel="conversion rate"); a.set_yticks([])
    rng = np.random.default_rng(0); diff = rng.beta(131, 871, 100000) - rng.beta(101, 901, 100000)
    n, e, pt = b.hist(diff * 100, bins=80, color=P[2])
    for q, l in zip(pt, e):
        if l < 0: q.set_facecolor(P[7])
    b.set(title=f"Chance that B beats A: {np.mean(diff > 0):.0%}", xlabel="B − A, percentage points"); b.set_yticks([])


def bayes_theorem():
    a = row(1, 3.0, 10); n = [("Ill, test positive", 90, P[1]), ("Healthy, test positive", 495, P[0]), ("Ill, test negative", 10, P[3])]
    a.barh([i[0] for i in n][::-1], [i[1] for i in n][::-1], color=[i[2] for i in n][::-1], height=0.55)
    for i, (_, v, _) in enumerate(n[::-1]): a.text(v + 6, i, f"{v}", va="center")
    a.set(title="10,000 people tested: only 90 of 585 positives (15%) are ill", xlabel="people (the other 9,405 are healthy with a negative test)", xlim=(0, 560))


def hypothesis_tests():
    from scipy import stats
    x = np.linspace(-4, 4, 500); a = row(1, 3.3, 9); d = stats.t.pdf(x, 38)
    a.plot(x, d, color=INK); t = 1.90
    for m in (x >= t, x <= -t): a.fill_between(x[m], d[m], color=P[1], alpha=0.75)
    a.axvline(t, color=P[1]); a.text(t + 0.1, 0.25, "our result\nt = 1.90"); a.set_yticks([])
    a.set(title=f"The shaded area is the p-value: {2 * stats.t.sf(t, 38):.3f}", xlabel="t values that chance alone would produce")


def ab_testing():
    from scipy import stats
    a, b = row(2, 3.6, 11); d = np.linspace(0.5, 4, 100); p = 0.10
    for pw, c in zip((0.8, 0.9), P): a.plot(d, 2 * (1.96 + stats.norm.ppf(pw)) ** 2 * p * (1 - p) / (d / 100) ** 2, color=c, label=f"{pw:.0%} power")
    a.set_yscale("log"); a.legend(fontsize=9); a.grid(axis="y", color=GRID); a.set(title="Small effects need huge samples", xlabel="lift to detect from a 10% base (points)", ylabel="visitors per group")
    rng = np.random.default_rng(0); days = np.arange(1, 21); fp = []
    A, B = rng.binomial(200, 0.1, (4000, 20)).cumsum(1), rng.binomial(200, 0.1, (4000, 20)).cumsum(1); n = 200 * days
    q = (A + B) / (2 * n); z = np.abs(A - B) / n / np.sqrt(q * (1 - q) * 2 / n); hit = z > 1.96
    b.plot(days, np.maximum.accumulate(hit, 1).mean(0) * 100, color=P[1], label="check daily, stop at p < 0.05"); b.plot(days, hit.mean(0) * 100, color=P[0], label="check once, on that day")
    b.set(title="Peeking: false alarms when nothing changed", xlabel="day", ylabel="% of tests 'significant'", ylim=(0, 32)); b.legend(fontsize=9); b.grid(axis="y", color=GRID)


def diff_in_diff():
    a = row(1, 3.7, 8.5); t = [0, 1]
    a.plot(t, [50, 58], "o-", color=P[0]); a.plot(t, [60, 80], "o-", color=P[1]); a.plot(t, [60, 68], "o--", color=P[1], alpha=0.6)
    a.annotate("", (1.03, 80), (1.03, 68), arrowprops=dict(arrowstyle="<->", color=INK)); a.text(1.05, 74, "effect = 12", va="center", weight="semibold")
    a.text(0.4, 51, "control stores"); a.text(0.3, 73, "treated stores"); a.text(0.62, 60.3, "treated, if they had\nmoved like control", color=INK2, fontsize=10)
    a.set(xlim=(-0.1, 1.35), ylim=(46, 84), ylabel="sales", title="Compare the changes, not the levels"); a.set_xticks(t, ["before", "after"])


def power_analysis():
    from statsmodels.stats.power import TTestIndPower
    a = row(1, 3.7, 9); n = np.arange(5, 401)
    for d, c in zip((0.2, 0.5, 0.8), P): a.plot(n, [TTestIndPower().power(d, k, 0.05) for k in n], color=c, label=f"d = {d}")
    a.axhline(0.8, color=INK2, lw=1, ls="--"); a.text(400, 0.815, "80% power", ha="right", color=INK2, fontsize=9); a.grid(axis="y", color=GRID)
    a.legend(title="effect size", loc="lower right"); a.set(title="Chance of detecting an effect that is really there", xlabel="people per group", ylabel="power", ylim=(0, 1.02))


def sampling_bias():
    rng = np.random.default_rng(0); a = row(1, 3.6, 9.5); ns = np.unique(np.logspace(1.3, 5, 40).astype(int))
    for share, c, lab in ((0.5, P[0], "random sample"), (0.9, P[1], "app survey, 90% young")):
        m = share * 0.8 + (1 - share) * 0.4; s = np.sqrt(m * (1 - m) / ns); e = m + rng.normal(0, s)
        a.fill_between(ns, m - 1.96 * s, m + 1.96 * s, color=c, alpha=0.18, lw=0); a.plot(ns, e, "o", ms=4, color=c, label=lab)
    a.axhline(0.6, color=INK, lw=1); a.text(2.1e4, 0.565, "truth: 60%"); a.set_xscale("log"); a.legend(); a.set(title="More data makes a biased survey precisely wrong", xlabel="answers collected", ylabel="estimated satisfaction", ylim=(0.35, 1))


# ── Experiments ──
def randomness():
    from sklearn.datasets import load_breast_cancer
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.model_selection import train_test_split
    X, y = load_breast_cancer(return_X_y=True)
    def s(a, b):
        Xt, Xe, yt, ye = train_test_split(X, y, test_size=0.25, stratify=y, random_state=a)
        return RandomForestClassifier(30, random_state=b, n_jobs=-1).fit(Xt, yt).score(Xe, ye)
    a = row(1, 2.9, 9); rng = np.random.default_rng(0)
    for i, (lab, v) in enumerate({"only the split changes": [s(k, 0) for k in range(40)], "only the model seed changes": [s(0, k) for k in range(40)]}.items()):
        a.scatter(v, i + rng.uniform(-0.17, 0.17, 40), color=P[i], s=34, edgecolor="white", alpha=0.9); a.plot([np.mean(v)] * 2, [i - 0.3, i + 0.3], color=INK)
    a.set_yticks([0, 1], ["only the split\nchanges", "only the model\nseed changes"]); a.set_ylim(-0.5, 1.5); a.grid(axis="x", color=GRID); a.set(title="Same model, same data: 40 runs each", xlabel="test accuracy (line = mean)")


def ablation():
    names, v, s = ["zodiac", "tickets", "plan", "usage", "usage + tickets"], [-0.007, 0.001, 0.056, 0.058, 0.154], [0.003, 0.002, 0.019, 0.017, 0.020]
    a = row(1, 3.2, 9); a.barh(names, v, xerr=s, height=0.55, color=[P[1] if k < 0 else P[0] for k in v], error_kw=dict(ecolor=INK2, lw=1.2))
    a.axvline(0, color=INK, lw=1); a.grid(axis="x", color=GRID); a.set(title="What each part is worth: AUC lost when it is removed", xlabel="AUC lost (bars: mean, lines: sd over folds)")


def model_comparison():
    from sklearn.datasets import make_classification
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score as auc
    from sklearn.model_selection import train_test_split
    X, y = make_classification(3000, n_features=20, n_informative=8, flip_y=0.08, class_sep=0.8, random_state=3)
    Xt, Xe, yt, ye = train_test_split(X, y, test_size=0.15, stratify=y, random_state=0)
    mb = LogisticRegression(max_iter=1000).fit(Xt, yt); pb = mb.predict_proba(Xe)[:, 1]
    keep = np.argsort(np.abs(mb.coef_[0] * Xt.std(0)))[np.r_[:16, 17:20]]          # drop one moderately useful feature
    pa = LogisticRegression(max_iter=1000).fit(Xt[:, keep], yt).predict_proba(Xe[:, keep])[:, 1]
    rng = np.random.default_rng(0); r = []
    for _ in range(1500):
        i = rng.integers(0, len(ye), len(ye)); r.append((auc(ye[i], pa[i]), auc(ye[i], pb[i])))
    r = np.array(r); a, b = row(2, 3.4, 11); bins = np.linspace(r.min(), r.max(), 50)
    a.hist(r[:, 0], bins, color=P[0], alpha=0.65, label="A: one feature fewer"); a.hist(r[:, 1], bins, color=P[1], alpha=0.65, label="B: all features"); a.legend(fontsize=9); a.set(title="Each score alone: the spreads overlap", xlabel="AUC over bootstrap samples")
    d = r[:, 1] - r[:, 0]; lo, hi = np.percentile(d, [2.5, 97.5]); b.hist(d, 50, color=P[2]); b.axvline(0, color=INK); b.axvspan(lo, hi, color=P[2], alpha=0.15)
    b.set(title=f"Paired difference: {lo:.3f} to {hi:.3f}", xlabel="AUC of B − AUC of A"); bare_y(a, b)


def bare_y(*axes):
    for a in axes: a.set_yticks([])


# ── ML ──
def split_cv():
    a = row(1, 3.2, 10)
    for f in range(5):
        for k in range(5):
            v = k == f; a.add_patch(Rectangle((k, 5 - f), 0.96, 0.8, color=P[1] if v else P[0], alpha=1 if v else 0.28)); a.text(k + 0.48, 5.4 - f, "validate" if v else "train", ha="center", va="center", fontsize=9.5, color=INK)
        a.text(-0.1, 5.4 - f, f"fold {f + 1}", ha="right", va="center")
    a.add_patch(Rectangle((5.25, 1), 1.4, 4.8, color=P[2], alpha=0.55, lw=0)); a.text(5.95, 3.4, "test set\n\nused once,\nat the end", ha="center", va="center"); a.set(xlim=(-0.8, 6.7), ylim=(0.9, 6.3)); a.axis("off"); a.set_title("5-fold cross-validation inside the training data")


def preprocessing_pipeline():
    rng = np.random.default_rng(0); X = np.c_[rng.lognormal(3, 0.6, 250), rng.normal(0.5, 0.1, 250)]; X[0, 0] = 220
    from sklearn.preprocessing import MinMaxScaler, RobustScaler, StandardScaler
    for ax, (t, Z) in zip(row(4, 3.0), [("Raw", X), ("StandardScaler", StandardScaler().fit_transform(X)), ("MinMaxScaler", MinMaxScaler().fit_transform(X)), ("RobustScaler", RobustScaler().fit_transform(X))]):
        ax.scatter(*Z.T, s=14, color=P[0], edgecolor="white", linewidth=0.4); ax.set_title(t); ax.set_xlabel("skewed, one outlier")


def missing_values():
    rng = np.random.default_rng(0); x = rng.normal(0, 1, 300); y = 0.9 * x + rng.normal(0, 0.45, 300); m = rng.random(300) < 0.35
    from sklearn.experimental import enable_iterative_imputer  # noqa
    from sklearn.impute import IterativeImputer
    D = np.c_[x, np.where(m, np.nan, y)]; mean = np.where(m, np.nanmean(D[:, 1]), y); it = IterativeImputer(random_state=0, sample_posterior=True).fit_transform(D)[:, 1]
    for ax, (t, v) in zip(row(3, 3.4, 11), [("True values", y), ("Filled with the mean", mean), ("Modeled from x, plus noise", it)]):
        ax.scatter(x[~m], v[~m], s=16, color=P[0], edgecolor="white", linewidth=0.4, label="observed"); ax.scatter(x[m], v[m], s=20, color=P[1], edgecolor="white", linewidth=0.4, label="was missing"); ax.set_title(f"{t}\nr = {np.corrcoef(x, v)[0, 1]:.2f}, sd = {v.std():.2f}", fontsize=11); ax.set_xlabel("x")
    ax.legend(fontsize=9)


def feature_engineering():
    h = np.arange(24); a, b = row(2, 3.7, 9.5); a.scatter(h, np.zeros(24), c=P[0], s=40); a.scatter([0, 23], [0, 0], c=P[1], s=90, zorder=3); a.set_yticks([]); a.set(title="As a number: 23 and 0 are far apart", xlabel="hour", ylim=(-1, 1))
    t = 2 * np.pi * h / 24; b.scatter(np.sin(t), np.cos(t), c=P[0], s=40); b.scatter(np.sin(t[[0, 23]]), np.cos(t[[0, 23]]), c=P[1], s=90, zorder=3)
    for k in (0, 6, 12, 18, 23): b.text(1.17 * np.sin(t[k]), 1.17 * np.cos(t[k]), str(k), ha="center", va="center")
    b.set_aspect("equal"); b.set(title="As sine and cosine: neighbors", xlabel="sin", ylabel="cos", xlim=(-1.35, 1.35), ylim=(-1.35, 1.35))


def feature_selection():
    from sklearn.feature_selection import f_regression, mutual_info_regression
    rng = np.random.default_rng(0); X = rng.uniform(-1, 1, (1000, 3)); y = X[:, 0] + np.sin(5 * X[:, 1]) ** 2 * 1.5 + rng.normal(0, 0.1, 1000); f = f_regression(X, y)[0]; m = mutual_info_regression(X, y, random_state=0)
    for i, ax in enumerate(row(3, 3.3, 11, sharey=True)):
        ax.scatter(X[:, i], y, s=8, color=P[0], alpha=0.5, linewidth=0); ax.set_title(f"F-test {f[i] / f.max():.2f}, mutual info {m[i] / m.max():.2f}", fontsize=11); ax.set_xlabel(["linear effect", "curved effect", "unrelated"][i])


def bias_variance():
    from sklearn.linear_model import LinearRegression
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import PolynomialFeatures, StandardScaler
    f = lambda x: np.sin(1.5 * np.pi * x); g = np.linspace(0.02, 0.98, 200)
    for ax, (d, t) in zip(row(3, 3.5, 11, sharey=True), [(1, "Degree 1: high bias"), (4, "Degree 4: about right"), (12, "Degree 12: high variance")]):
        rng = np.random.default_rng(0); allp = []
        for _ in range(25):
            x = rng.uniform(0, 1, 30); p = make_pipeline(PolynomialFeatures(d), StandardScaler(), LinearRegression()).fit(x[:, None], f(x) + rng.normal(0, 0.3, 30)).predict(g[:, None]); allp.append(p); ax.plot(g, p, color=P[0], lw=0.8, alpha=0.45)
        ax.plot(g, np.mean(allp, 0), color=P[1], lw=2.5, label="average model"); ax.plot(g, f(g), color=INK, lw=2, ls="--", label="truth"); ax.set(title=t, ylim=(-2, 2), xlabel="x")
    ax.legend(fontsize=9, loc="upper right")


def linear_regression():
    x, y = np.array([1, 2, 3.0]), np.array([2, 4, 5.0]); a, b = row(2, 3.6, 10); g = np.linspace(0.5, 3.5, 2); a.plot(g, 0.667 + 1.5 * g, color=P[0]); a.vlines(x, 0.667 + 1.5 * x, y, color=P[1], lw=3); a.scatter(x, y, s=70, color=INK, zorder=3)
    a.set(title="y = 0.667 + 1.5 x; orange = errors", xlabel="x", ylabel="y"); s = np.linspace(0, 3, 200); b.plot(s, [np.sum((y - y.mean() - k * (x - 2)) ** 2) for k in s], color=P[0]); b.scatter([1.5], [1 / 6], s=70, color=P[1], zorder=3); b.text(1.5, 0.65, "best slope 1.5", ha="center"); b.set(title="Squared error for every slope", xlabel="slope", ylabel="sum of squared errors")


def regularized_regression():
    from sklearn.datasets import load_diabetes
    from sklearn.linear_model import Ridge, lasso_path
    from sklearn.preprocessing import StandardScaler
    X, y = load_diabetes(return_X_y=True); X = StandardScaler().fit_transform(X); y = y - y.mean(); a, b = row(2, 3.7, 11, sharey=True); al = np.logspace(0, 5, 60); C = np.array([Ridge(alpha=k, fit_intercept=False).fit(X, y).coef_ for k in al])
    a.semilogx(al, C, color=P[0], lw=1.5); a.set(title="Ridge: shrinks, never exactly zero", xlabel="penalty (alpha)", ylabel="coefficient"); al, C, _ = lasso_path(X, y, alphas=np.logspace(-1.5, 1.7, 80)); b.semilogx(al, C.T, color=P[1], lw=1.5); b.set(title="Lasso: features drop out one by one", xlabel="penalty (alpha)")
    for ax in (a, b): ax.axhline(0, color=INK, lw=1)


def logistic_regression():
    rng = np.random.default_rng(0); h = rng.uniform(0, 12, 120); y = rng.random(120) < 1 / (1 + np.exp(3 - 0.5 * h)); a, b = row(2, 3.6, 10.5); g = np.linspace(0, 12, 200); a.plot(g, 1 / (1 + np.exp(3 - 0.5 * g)), color=P[0]); a.scatter(h, y + rng.uniform(-0.03, 0.03, 120), s=16, color=INK2, alpha=0.6, linewidth=0)
    a.plot([6, 6, 0], [0, 0.5, 0.5], color=INK2, lw=1, ls="--"); a.scatter([8], [0.731], s=70, color=P[1], zorder=3); a.text(8.3, 0.66, "8 hours: 0.73"); a.set(title="Probability of passing", xlabel="hours studied", ylabel="probability"); p = np.linspace(0.005, 0.995, 300)
    b.plot(p, -np.log(p), color=P[0], label="true answer: pass"); b.plot(p, -np.log(1 - p), color=P[1], label="true answer: fail"); b.legend(fontsize=9); b.set(title="Log loss punishes confident mistakes", xlabel="predicted probability of passing", ylabel="loss")


def _moons(n=200, noise=0.28, s=0):
    from sklearn.datasets import make_moons
    return make_moons(n, noise=noise, random_state=s)


def _panels(models, X, y, h=3.5):
    for ax, (t, m) in zip(row(len(models), h, 11), models):
        m.fit(X, y); region(ax, m.predict, X); dots(ax, X, cls(y), 20); ax.set_title(t); bare(ax)


def knn():
    from sklearn.neighbors import KNeighborsClassifier as K
    _panels([("k = 1: follows every point", K(1)), ("k = 15: smooth", K(15)), ("k = 120: too smooth", K(120))], *_moons())


def svm():
    from sklearn.datasets import make_blobs
    from sklearn.svm import SVC
    a, b, c = row(3, 3.6, 11); X, y = make_blobs(60, centers=[[-1.6, -1], [1.6, 1.2]], cluster_std=0.8, random_state=2); m = SVC(kernel="linear", C=10).fit(X, y); gx, gy = region(a, m.predict, X); a.contour(gx, gy, m.decision_function(np.c_[gx.ravel(), gy.ravel()]).reshape(gx.shape), [-1, 0, 1], colors=INK, linestyles=["--", "-", "--"], linewidths=1.3); dots(a, X, cls(y)); a.scatter(*m.support_vectors_.T, s=130, facecolor="none", edgecolor=INK, lw=1.4); a.set_title("Widest margin, support vectors", fontsize=11); bare(a)
    X, y = _moons()
    for ax, g in ((b, 0.7), (c, 40)): m = SVC(gamma=g).fit(X, y); region(ax, m.predict, X); dots(ax, X, cls(y), 20); ax.set_title(f"RBF kernel, gamma = {g}" + (": overfits" if g > 5 else "")); bare(ax)


def naive_bayes():
    from sklearn.datasets import make_blobs
    from sklearn.naive_bayes import GaussianNB
    rng = np.random.default_rng(0); L = np.array([[1, 0.85], [0, 0.5]]); X = np.r_[rng.normal(size=(120, 2)) @ L, rng.normal(size=(120, 2)) @ L + [0, 1.6]]; y = np.repeat([0, 1], 120); a, b = row(2, 3.7, 10); m = GaussianNB().fit(X, y)
    region(a, m.predict, X); dots(a, X, cls(y), 20)
    for k in (0, 1):
        s = 2 * np.sqrt(m.var_[k]) * 1.0; a.add_patch(Ellipse(m.theta_[k], 2 * s[0], 2 * s[1], fill=False, ec=P[k], lw=2.4))
    a.set_title("It assumes upright ovals; the data is tilted", fontsize=11); bare(a); e = np.linspace(0, 1, 9); p = m.predict_proba(X)[:, 1]
    b.bar(["spam", "not spam"], [0.020, 0.024], color=[P[1], P[0]], width=0.5); b.set_ylabel("prior × likelihoods"); b.set_title("'free' and 'meeting': 0.020 vs 0.024", fontsize=11)


def lda_qda():
    from sklearn.discriminant_analysis import LinearDiscriminantAnalysis as L, QuadraticDiscriminantAnalysis as Q
    rng = np.random.default_rng(1); X = np.r_[rng.multivariate_normal([0, 0], [[0.4, 0], [0, 0.4]], 120), rng.multivariate_normal([2, 1], [[2.2, -1.2], [-1.2, 1.4]], 120)]; y = np.repeat([0, 1], 120); _panels([("LDA: one shared spread, straight line", L()), ("QDA: a spread per class, curved line", Q())], X, y, 3.8)


def decision_tree():
    from sklearn.tree import DecisionTreeClassifier as T
    _panels([("Depth 2", T(max_depth=2, random_state=0)), ("Depth 5", T(max_depth=5, random_state=0)), ("No limit: memorizes noise", T(random_state=0))], *_moons())


def random_forest():
    from sklearn.ensemble import RandomForestClassifier as F
    from sklearn.tree import DecisionTreeClassifier as T
    _panels([("One tree", T(random_state=0)), ("10 trees", F(10, random_state=0)), ("300 trees", F(300, random_state=0))], *_moons(noise=0.38))


def gradient_boosting():
    from sklearn.ensemble import GradientBoostingRegressor as G
    rng = np.random.default_rng(0); x = np.sort(rng.uniform(0, 6, 120)); y = np.sin(x) * 2 + rng.normal(0, 0.35, 120); m = G(n_estimators=100, max_depth=2, learning_rate=0.1).fit(x[:, None], y); st = list(m.staged_predict(x[:, None]))
    for ax, k in zip(row(4, 3.1, sharey=True), (1, 5, 20, 100)): ax.scatter(x, y, s=12, color=AXIS); ax.plot(x, st[k - 1], color=P[0]); ax.set_title(f"after {k} tree{'s' * (k > 1)}"); ax.set_xlabel("x")


def kmeans():
    from sklearn.datasets import make_blobs
    X, _ = make_blobs(210, centers=[[0, 0], [4, 1], [1.6, 4]], cluster_std=0.85, random_state=1); C = np.array([[-1, 1], [0, 2.4], [1, 0.8]]); ax = row(4, 3.0)
    for i in range(12):
        l = ((X[:, None] - C) ** 2).sum(-1).argmin(1); N = np.array([X[l == k].mean(0) for k in range(3)])
        if i in (0, 1, 3): a = ax[(0, 1, 3).index(i)]; dots(a, X, cls(l), 18); a.scatter(*C.T, marker="X", s=170, c=P[:3], edgecolor=INK, lw=1.3); [a.annotate("", N[k], C[k], arrowprops=dict(arrowstyle="->", color=INK, lw=1.4)) for k in range(3)]; a.set_title(f"round {i + 1}"); bare(a)
        C = N
    a = ax[3]; dots(a, X, cls(l), 18); a.scatter(*C.T, marker="X", s=170, c=P[:3], edgecolor=INK, lw=1.3); a.set_title("settled"); bare(a)


def dbscan():
    from sklearn.cluster import DBSCAN, KMeans
    from sklearn.datasets import make_moons
    X, _ = make_moons(300, noise=0.06, random_state=0); X = np.r_[X, np.random.default_rng(3).uniform([-1.4, -0.9], [2.4, 1.4], (18, 2))]; a, b = row(2, 3.6, 10); dots(a, X, cls(KMeans(2, n_init=5, random_state=0).fit_predict(X))); a.set_title("k-means cuts the shapes in half"); l = DBSCAN(eps=0.17, min_samples=6).fit_predict(X); dots(b, X, [P[k] if k >= 0 else "#9a9a9a" for k in l]); b.set_title("DBSCAN follows density; gray = noise"); bare(a, b)


def hierarchical():
    from scipy.cluster.hierarchy import dendrogram, linkage
    rng = np.random.default_rng(4); X = np.r_[rng.normal([0, 0], 0.5, (6, 2)), rng.normal([3, 0.5], 0.5, (6, 2)), rng.normal([1.2, 3], 0.5, (6, 2))]; Z = linkage(X, "ward"); a, b = row(2, 3.8, 11); l = np.repeat([0, 1, 2], 6); a.scatter(*X.T, s=0)
    for i, p in enumerate(X): a.text(*p, str(i), ha="center", va="center", color="white", fontsize=9, bbox=dict(boxstyle="circle,pad=0.25", fc=["#1b62b5", "#b8480f", "#007a62"][l[i]], ec="none"))
    a.set_title("The points"); bare(a); a.margins(0.1); dendrogram(Z, ax=b, color_threshold=0, above_threshold_color=INK2); c = (Z[-3, 2] + Z[-2, 2]) / 2; b.axhline(c, color=P[1], ls="--"); b.text(b.get_xlim()[1], c + 0.2, "cut here: 3 clusters", ha="right", bbox=dict(fc="white", ec="none", pad=1)); b.set(title="Every merge, and how far apart it was", ylabel="Ward distance")


def gmm():
    from sklearn.cluster import KMeans
    from sklearn.mixture import GaussianMixture
    rng = np.random.default_rng(0); A = np.array([[1.6, 0.9], [0, 0.35]]); X = np.r_[rng.normal(size=(200, 2)) @ A, rng.normal(size=(200, 2)) @ A + [0, 2.6]]; a, b = row(2, 3.7, 10.5); dots(a, X, cls(KMeans(2, n_init=5, random_state=0).fit_predict(X)), 20); a.set_title("k-means assumes round clusters"); m = GaussianMixture(2, n_init=20, init_params='random_from_data', random_state=0).fit(X); r = m.predict_proba(X)[:, 0:1]; c0, c1 = (np.array(matplotlib.colors.to_rgb(k)) for k in P[:2]); dots(b, X, r * c0 + (1 - r) * c1, 20)
    for k in range(2):
        v, w = np.linalg.eigh(m.covariances_[k]); ang = np.degrees(np.arctan2(*w[:, 1][::-1])); [b.add_patch(Ellipse(m.means_[k], *(2 * s * np.sqrt(v[::-1])), angle=ang, fill=False, ec=P[k], lw=2)) for s in (1, 2)]
    b.set_title("Gaussian mixture learns the shape"); bare(a, b)


def pca():
    rng = np.random.default_rng(0); X = rng.multivariate_normal([0, 0], [[2, 1], [1, 2]], 250); v, w = np.linalg.eigh(np.cov(X.T)); w = w[:, ::-1]; v = v[::-1]; w *= np.sign(w[0]); a, b, c = row(3, 3.6, 11); dots(a, X, P[0], 18); [a.annotate("", 2 * np.sqrt(v[k]) * w[:, k], (0, 0), arrowprops=dict(arrowstyle="-|>", color=[P[1], P[2]][k], lw=3)) for k in range(2)]; a.set_aspect("equal"); a.set_title("New axes along the spread"); Z = X @ w; dots(b, Z, P[0], 18); b.set_aspect("equal"); b.set(title="The same data, rotated", xlabel="component 1", ylabel="component 2")
    from sklearn.datasets import load_digits
    from sklearn.decomposition import PCA
    e = PCA().fit(load_digits().data).explained_variance_ratio_.cumsum(); c.plot(range(1, 65), e, color=P[0]); k = int(np.argmax(e >= 0.9)) + 1; c.scatter([k], [e[k - 1]], s=60, color=P[1], zorder=3); c.text(k + 3, 0.72, f"{k} of 64 components\nkeep 90%"); c.set(title="Digits: variance kept", xlabel="components", ylim=(0, 1.03)); c.grid(axis="y", color=GRID)


def tsne_umap():
    from sklearn.datasets import load_digits
    from sklearn.decomposition import PCA
    from sklearn.manifold import TSNE
    X, y = load_digits(return_X_y=True); X, y = X[:900], y[:900]
    for ax, (t, Z) in zip(row(4, 3.1), [("PCA", PCA(2).fit_transform(X))] + [(f"t-SNE, perplexity {p}", TSNE(perplexity=p, random_state=0).fit_transform(X)) for p in (3, 30, 150)]):
        ax.scatter(*Z.T, s=7, color="#c9ced6", linewidth=0); [ax.scatter(*Z[y == d].T, s=7, color=c, linewidth=0) for d, c in ((0, P[0]), (1, P[1]), (4, P[2]))]; [ax.text(*np.median(Z[y == d], 0), str(d), fontsize=12, weight="bold", ha="center", va="center", bbox=dict(boxstyle="round,pad=0.12", fc="white", ec="none", alpha=0.75)) for d in range(10)]; ax.set_title(t); bare(ax)


def som():
    rng = np.random.default_rng(0); t = rng.uniform(0, 1.6 * np.pi, 1500); r = rng.uniform(0.7, 1.3, 1500); X = np.c_[r * np.cos(t), r * np.sin(t)]; R, C = 5, 18; pos = np.array([(i, j) for i in range(R) for j in range(C)], float); W = rng.normal(0, 0.12, (R * C, 2)); T = 20000; snaps = {0: 0, 300: 1, 3000: 2, T: 3}; ax = row(4, 3.1)
    for s in range(T + 1):
        if s in snaps:
            a = ax[snaps[s]]; a.scatter(*X.T, s=4, color="#cdd6e2", linewidth=0); G = W.reshape(R, C, 2); [a.plot(*G[i].T, color=P[0], lw=0.9) for i in range(R)]; [a.plot(*G[:, j].T, color=P[0], lw=0.9) for j in range(C)]; a.scatter(*W.T, s=9, color=P[1], zorder=3); a.set_aspect("equal"); a.set(xlim=(-1.45, 1.45), ylim=(-1.45, 1.45), title=f"after {s:,} records"); bare(a)
        x = X[rng.integers(1500)]; c = ((W - x) ** 2).sum(1).argmin(); f = s / T; sg = 7 * (0.5 / 7) ** f; W += (0.5 * (1 - f) + 0.02) * np.exp(-((pos - pos[c]) ** 2).sum(1) / (2 * sg**2))[:, None] * (x - W)


def white_black_box():
    from sklearn.datasets import make_hastie_10_2
    from sklearn.ensemble import HistGradientBoostingClassifier as H
    from sklearn.linear_model import LogisticRegression as L
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import SplineTransformer
    rng = np.random.default_rng(0); X = rng.uniform(-2, 2, (3000, 2)); z = 2 * np.sin(1.8 * X[:, 0]) - X[:, 1] ** 2 + 1.2; y = (rng.random(3000) < 1 / (1 + np.exp(-2 * z))).astype(int); a, b, c = row(3, 3.5, 11); m = make_pipeline(SplineTransformer(6, include_bias=False), L(alpha=0.1, max_iter=3000)).fit(X, y); S, co = m[0], m[1].coef_[0]; g = np.linspace(-2, 2, 200); k = len(co) // 2
    for ax, j, col in ((a, 0, P[0]), (b, 1, P[1])): Z = np.zeros((200, 2)); Z[:, j] = g; f = S.transform(Z)[:, j * k:(j + 1) * k] @ co[j * k:(j + 1) * k]; ax.plot(g, f - f.mean(), color=col); ax.axhline(0, color=AXIS, lw=1); ax.set(title=f"Additive: effect of feature {j + 1}", xlabel=f"feature {j + 1}", ylabel="added to the score"); ax.title.set_fontsize(11)
    h = H(random_state=0).fit(X, y); gx, gy = np.meshgrid(np.linspace(-2, 2, 200), np.linspace(-2, 2, 200)); im = c.pcolormesh(gx, gy, h.predict_proba(np.c_[gx.ravel(), gy.ravel()])[:, 1].reshape(gx.shape), cmap=BLUES, rasterized=True); plt.colorbar(im, ax=c, label="P(yes)"); c.set(title="Boosted trees: only the output", xlabel="feature 1", ylabel="feature 2"); c.title.set_fontsize(11)


def _rare():
    from sklearn.datasets import make_classification
    from sklearn.linear_model import LogisticRegression
    from sklearn.model_selection import train_test_split
    X, y = make_classification(12000, weights=[0.92], n_informative=4, class_sep=0.9, flip_y=0.02, random_state=0); a, b, c, d = train_test_split(X, y, stratify=y, test_size=0.5, random_state=0); return d, LogisticRegression(max_iter=1000).fit(a, c).predict_proba(b)[:, 1]


def classification_metrics():
    from sklearn.metrics import average_precision_score, precision_recall_curve, roc_auc_score, roc_curve
    y, p = _rare(); a, b, c = row(3, 3.6, 11); bins = np.linspace(0, 1, 41); a.hist(p[y == 0], bins, color=P[0], alpha=0.7, label="negative"); a.hist(p[y == 1], bins, color=P[1], alpha=0.8, label="positive"); a.set_yscale("log"); a.axvline(0.5, color=INK, ls="--", lw=1); a.legend(fontsize=9); a.set(title="Scores and a threshold", xlabel="predicted probability", ylabel="count (log scale)"); f, t, _ = roc_curve(y, p); b.plot(f, t, color=P[0]); b.plot([0, 1], [0, 1], color=AXIS, ls="--"); b.set(title=f"ROC: AUC {roc_auc_score(y, p):.2f}", xlabel="false positive rate", ylabel="recall"); q, r, _ = precision_recall_curve(y, p); c.plot(r, q, color=P[1]); c.axhline(y.mean(), color=AXIS, ls="--"); c.text(0.02, y.mean() + 0.02, "guessing", color=INK2, fontsize=9); c.set(title=f"Precision-recall: AP {average_precision_score(y, p):.2f}", xlabel="recall", ylabel="precision", ylim=(0, 1.03))


def regression_metrics():
    e = np.linspace(-4, 4, 300); a = row(1, 3.5, 9); a.plot(e, np.abs(e), color=P[0], label="absolute (MAE)"); a.plot(e, e**2, color=P[1], label="squared (RMSE)"); a.plot(e, np.where(np.abs(e) < 1, 0.5 * e**2, np.abs(e) - 0.5), color=P[2], label="Huber"); a.plot(e, np.maximum(0.9 * e, -0.1 * e), color=P[6], label="pinball, 90th percentile"); a.set(ylim=(0, 8), title="How much each error costs", xlabel="true value − prediction", ylabel="penalty"); a.legend(fontsize=9)


def metric_guide():
    from sklearn import metrics as M
    from sklearn.linear_model import LogisticRegression
    a = row(1, 3.5, 9.5); rng = np.random.default_rng(0); sh = np.array([0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005]); R = []
    for s in sh: n1 = 4000; n0 = int(n1 * (1 - s) / s); y = np.r_[np.ones(n1), np.zeros(n0)]; x = np.r_[rng.normal(2, 1, n1), rng.normal(0, 1, n0)]; R.append([M.roc_auc_score(y, x), M.average_precision_score(y, x), M.precision_score(y, x > 1)])
    for v, c, l in zip(np.array(R).T, P, ("ROC AUC", "PR AUC", "precision")): a.plot(sh * 100, v, "o-", color=c, label=l)
    a.set_xscale("log"); a.invert_xaxis(); a.set_xticks(sh * 100, [f"{k * 100:g}%" for k in sh]); a.minorticks_off(); a.grid(axis="y", color=GRID); a.legend(fontsize=9); a.set(title="The same classifier as positives get rarer", xlabel="share of positives", ylim=(0, 1.03))


def hyperparameter_tuning():
    f = lambda x, y: np.exp(-(x - 0.62) ** 2 / 0.006) + 0.12 * np.exp(-(y - 0.4) ** 2 / 0.1); rng = np.random.default_rng(4); a, b = row(2, 3.9, 9); g = np.array([(i, j) for i in (0.2, 0.5, 0.8) for j in (0.2, 0.5, 0.8)]); r = rng.random((9, 2)); xx = np.linspace(0, 1, 200); G = np.meshgrid(xx, xx)
    for ax, q, t in ((a, g, "Grid: 9 runs, 3 values of what matters"), (b, r, "Random: 9 runs, 9 values")): ax.contourf(*G, f(*G), 12, cmap=BLUES, alpha=0.75); s = f(*q.T); ax.scatter(*q.T, s=60, color=P[1], edgecolor="white", zorder=3); ax.set(title=f"{t}\nbest score {s.max():.2f}", xlabel="setting that matters", ylabel="setting that barely matters"); ax.title.set_fontsize(11); ax.vlines(q[:, 0], -0.05, -0.02, color=P[1], clip_on=False)


def imbalanced():
    y, p = _rare(); t = np.linspace(0.01, 0.95, 95); a, b = row(2, 3.6, 10.5); pr = [y[p >= k].mean() if (p >= k).any() else np.nan for k in t]; re = [(p[y == 1] >= k).mean() for k in t]; a.plot(t, pr, color=P[0], label="precision"); a.plot(t, re, color=P[1], label="recall"); a.legend(); a.set(title="The threshold trades one for the other", xlabel="threshold", ylim=(0, 1.03)); c = np.array([9 * ((p < k) & (y == 1)).sum() + ((p >= k) & (y == 0)).sum() for k in t]); b.plot(t, c, color=P[2]); i = c.argmin(); b.scatter([t[i]], [c[i]], s=60, color=INK, zorder=3); b.text(t[i] + 0.04, c[i] * 0.93, f"cheapest at {t[i]:.2f}, theory says 0.10"); b.axvline(0.5, color=AXIS, ls="--"); b.set(title="Total cost when a miss costs 9× an alarm", xlabel="threshold", ylabel="cost", ylim=(0, None))


def calibration_conformal():
    from sklearn.calibration import CalibratedClassifierCV, calibration_curve
    from sklearn.datasets import make_classification
    from sklearn.ensemble import GradientBoostingRegressor
    from sklearn.naive_bayes import GaussianNB
    X, y = make_classification(20000, n_informative=3, n_redundant=8, random_state=0); a, b = row(2, 3.7, 10.5); n = 10000
    for m, c, l in ((GaussianNB(), P[1], "naive Bayes"), (CalibratedClassifierCV(GaussianNB(), method="isotonic"), P[0], "after calibration")): t, q = calibration_curve(y[n:], m.fit(X[:n], y[:n]).predict_proba(X[n:])[:, 1], n_bins=10); a.plot(q, t, "o-", color=c, label=l)
    a.plot([0, 1], [0, 1], color=AXIS, ls="--"); a.legend(fontsize=9); a.set(title="Does 70% mean 70%?", xlabel="predicted probability", ylabel="what happened"); rng = np.random.default_rng(0); x = rng.uniform(0, 6, 900); f = lambda x: np.sin(x) * 2 + x; yy = f(x) + rng.normal(0, 0.6, 900); m = GradientBoostingRegressor(max_depth=2, n_estimators=60).fit(x[:300, None], yy[:300]); s = np.sort(np.abs(yy[300:600] - m.predict(x[300:600, None]))); q = s[int(np.ceil(301 * 0.9)) - 1]; g = np.linspace(0, 6, 300); h = m.predict(g[:, None]); cov = np.mean(np.abs(yy[600:] - m.predict(x[600:, None])) <= q); b.fill_between(g, h - q, h + q, color=P[0], alpha=0.2, lw=0); b.plot(g, h, color=P[0]); b.scatter(x[600:], yy[600:], s=10, color=INK2, linewidth=0); b.set(title=f"Conformal 90% band: covers {cov:.0%} of new points", xlabel="x")


def stacking_voting():
    from sklearn.ensemble import VotingClassifier
    from sklearn.linear_model import LogisticRegression
    from sklearn.neighbors import KNeighborsClassifier
    from sklearn.pipeline import make_pipeline
    from sklearn.tree import DecisionTreeClassifier
    b = [("a", LogisticRegression()), ("b", KNeighborsClassifier(9)), ("c", DecisionTreeClassifier(max_depth=4, random_state=0))]; _panels([("Logistic regression", b[0][1]), ("k-nearest neighbors", b[1][1]), ("Decision tree", b[2][1]), ("Average of the three", VotingClassifier(b, voting="soft"))], *_moons(), 3.1)


def gaussian_process():
    from sklearn.gaussian_process import GaussianProcessRegressor as G
    from sklearn.gaussian_process.kernels import RBF
    g = np.linspace(0, 10, 400); f = lambda x: np.sin(x) + 0.3 * np.cos(2.3 * x); xs = np.array([1, 2.2, 4, 7.5, 8.2])
    for ax, n in zip(row(3, 3.4, 11, sharey=True), (1, 3, 5)): m = G(RBF(1.0), optimizer=None, alpha=1e-6).fit(xs[:n, None], f(xs[:n])); u, s = m.predict(g[:, None], return_std=True); ax.fill_between(g, u - 2 * s, u + 2 * s, color=P[0], alpha=0.2, lw=0); ax.plot(g, u, color=P[0]); ax.plot(g, f(g), color=INK, lw=1.2, ls="--"); ax.scatter(xs[:n], f(xs[:n]), s=50, color=P[1], zorder=3); ax.set(title=f"{n} observation{'s' * (n > 1)}", xlabel="x")


def isolation_forest():
    from sklearn.ensemble import IsolationForest
    rng = np.random.default_rng(1); X = np.r_[rng.normal(0, 1, (300, 2)), [[4.6, 3.8]]]; ax = row(3, 3.6, 11)
    for a, p, t in ((ax[0], X[-1], "Outlier"), (ax[1], X[np.abs(X).sum(1).argmin()], "Typical point")):
        r = np.random.default_rng(6); lo, hi = X.min(0).copy(), X.max(0).copy(); k = 0; dots(a, X, AXIS, 14)
        while ((X >= lo) & (X <= hi)).all(1).sum() > 1 and k < 60:
            I = X[((X >= lo) & (X <= hi)).all(1)]; j = r.integers(2); c = r.uniform(I[:, j].min(), I[:, j].max()); (a.plot([c, c], [lo[1], hi[1]], color=P[0], lw=1) if j == 0 else a.plot([lo[0], hi[0]], [c, c], color=P[0], lw=1)); k += 1
            if p[j] <= c: hi[j] = c
            else: lo[j] = c
        a.scatter(*p, s=90, color=P[1], zorder=4, edgecolor="white"); a.set_title(f"{t}: alone after {k} cuts"); bare(a)
    m = IsolationForest(random_state=0).fit(X); gx, gy = np.meshgrid(np.linspace(-5, 6, 150), np.linspace(-5, 5.5, 150)); im = ax[2].pcolormesh(gx, gy, -m.score_samples(np.c_[gx.ravel(), gy.ravel()]).reshape(gx.shape), cmap=BLUES, rasterized=True); dots(ax[2], X, P[1], 12); ax[2].set_title("Average over 100 trees"); bare(ax[2]); plt.colorbar(im, ax=ax[2], label="anomaly score")


def arima():
    from statsmodels.tsa.arima.model import ARIMA
    from statsmodels.tsa.stattools import acf
    rng = np.random.default_rng(0); e = rng.normal(0, 1, 160); y = np.zeros(160)
    for t in range(1, 160): y[t] = 0.8 * y[t - 1] + e[t]
    a, b = row(2, 3.5, 11); r = acf(y, nlags=15); a.bar(range(16), r, color=P[0], width=0.5); a.plot(range(16), 0.8 ** np.arange(16), "o--", color=P[1], ms=4, lw=1.2, label="theory: 0.8 to the power of the lag"); a.axhline(0, color=INK, lw=1); a.legend(fontsize=9); a.set(title="An AR(1) series remembers, and fades", xlabel="lag", ylabel="autocorrelation"); f = ARIMA(y[:140], order=(1, 0, 0)).fit().get_forecast(20); ci = f.conf_int(alpha=0.05); T = np.arange(140, 160); b.plot(range(100, 140), y[100:140], color=INK2); b.plot(T, y[140:], color=INK2, ls=":", label="what happened"); b.plot(T, f.predicted_mean, color=P[0], label="forecast"); b.fill_between(T, *ci.T, color=P[0], alpha=0.18, lw=0); b.legend(fontsize=9); b.set(title="The forecast returns to the mean", xlabel="time")


def ts_ml():
    a = row(1, 3.0, 10)
    for f in range(4): n = 5 + 2 * f; a.add_patch(Rectangle((0, 3 - f), n - 0.08, 0.7, color=P[0], alpha=0.35)); a.add_patch(Rectangle((n, 3 - f), 1.92, 0.7, color=P[1])); a.text(n / 2, 3.35 - f, "train on the past", ha="center", va="center", fontsize=9.5); a.text(n + 0.96, 3.35 - f, "test", ha="center", va="center", fontsize=9.5); a.text(-0.15, 3.35 - f, f"split {f + 1}", ha="right", va="center")
    a.annotate("", (13, -0.25), (0, -0.25), arrowprops=dict(arrowstyle="->", color=INK2)); a.text(6.5, -0.6, "time", ha="center", color=INK2); a.set(xlim=(-1.2, 13.2), ylim=(-0.8, 4)); a.axis("off"); a.set_title("Always test on data that comes later")


def survival():
    from lifelines import KaplanMeierFitter
    rng = np.random.default_rng(0); a = row(1, 3.7, 9)
    for s, c, l in ((14, P[0], "monthly plan"), (30, P[1], "yearly plan")): T = rng.exponential(s, 150); C = rng.uniform(4, 30, 150); k = KaplanMeierFitter().fit(np.minimum(T, C), T <= C); t = k.survival_function_.index.values; v = k.survival_function_.iloc[:, 0].values; a.step(t, v, where="post", color=c, label=l); q = k.confidence_interval_.values; a.fill_between(t, *q.T, step="post", color=c, alpha=0.15, lw=0); z = np.minimum(T, C)[T > C]; a.plot(z, np.interp(z, t, v), "|", color=INK, ms=6, mew=1)
    a.legend(); a.grid(axis="y", color=GRID); a.set(title="Share of customers still subscribed (ticks = censored)", xlabel="months", ylabel="still subscribed", ylim=(0, 1.02))


def q_learning():
    G = ["S..#.", ".#...", ".#.X.", "....G"]; H, W = 4, 5; M = [(-1, 0), (1, 0), (0, -1), (0, 1)]; rng = np.random.default_rng(0); Q = np.zeros((H, W, 4)); rew = []
    def step(s, a): r, c = s[0] + M[a][0], s[1] + M[a][1]; r, c = s if not (0 <= r < H and 0 <= c < W) or G[r][c] == "#" else (r, c); return (r, c), {"G": 10, "X": -10}.get(G[r][c], -1), G[r][c] in "GX"
    for ep in range(1500):
        s, d, tot = (0, 0), False, 0
        while not d: a = rng.integers(4) if rng.random() < max(0.05, 1 - ep / 800) else int(Q[s].argmax()); n, r, d = step(s, a); Q[s][a] += 0.3 * (r + (0 if d else 0.95 * Q[n].max()) - Q[s][a]); s = n; tot += r
        rew.append(tot)
    a, b = row(2, 3.6, 10.5); V = Q.max(2); mask = np.array([[g in "#GX" for g in r] for r in G]); im = a.imshow(np.ma.array(V, mask=mask), cmap=BLUES); plt.colorbar(im, ax=a, label="expected future reward")
    for i in range(H):
        for j in range(W): t = G[i][j]; a.text(j, i, {"#": "wall", "G": "goal", "X": "pit"}.get(t, "↑↓←→"[Q[i, j].argmax()]), ha="center", va="center", fontsize=10 if t in "#GX" else 17, color="white" if t not in "#GX" and V[i, j] > 4 else INK)
    a.set_title("What the agent learned"); bare(a); b.plot(np.convolve(np.clip(rew, -100, 10), np.ones(50) / 50, "valid"), color=P[0]); b.axhline(4, color=AXIS, ls="--"); b.text(0, 6, "best possible: 4", color=INK2, fontsize=9); b.set(title="Reward per episode (average of 50)", xlabel="episode", ylim=(None, 12))


# ── Deep learning ──
def _path(opt, start, n):
    import torch
    w = torch.tensor(start, requires_grad=True); o = opt([w]); out = [w.detach().numpy().copy()]
    for _ in range(n): o.zero_grad(); (0.5 * (w[0] ** 2 + 20 * w[1] ** 2)).backward(); o.step(); out.append(w.detach().numpy().copy())
    return np.array(out)


def _valley(ax):
    G = np.meshgrid(np.linspace(-11, 3, 200), np.linspace(-2.2, 2.2, 200)); ax.contour(*G, 0.5 * (G[0] ** 2 + 20 * G[1] ** 2), [1, 4, 10, 20, 35, 55, 80], colors=AXIS, linewidths=1); ax.plot(0, 0, "*", color=INK, ms=11); bare(ax)


def gradient_descent():
    w = np.linspace(-1, 7, 200)
    for ax, (lr, t) in zip(row(3, 3.4, 11, sharey=True), ((0.05, "Rate 0.05: slow"), (0.3, "Rate 0.3: good"), (1.03, "Rate 1.03: diverges"))):
        p = [0.0]; [p.append(p[-1] - lr * 2 * (p[-1] - 3)) for _ in range(10)]; p = np.array(p); ax.plot(w, (w - 3) ** 2, color=AXIS); ax.plot(p, (p - 3) ** 2, "o-", color=P[1], ms=5, lw=1.2); ax.set(title=t, xlabel="weight", xlim=(-1.5, 7.5), ylim=(-0.5, 18))
    plt.gcf().axes[0].set_ylabel("loss")


def optimizers():
    import torch
    for ax, (t, o) in zip(row(3, 3.1, 11), (("SGD: zigzags", lambda p: torch.optim.SGD(p, lr=0.09)), ("SGD + momentum: overshoots", lambda p: torch.optim.SGD(p, lr=0.03, momentum=0.85)), ("Adam: a step size per weight", lambda p: torch.optim.Adam(p, lr=0.6)))): q = _path(o, [-10.0, 1.8], 40); _valley(ax); ax.plot(*q.T, "o-", color=P[0], ms=3.5, lw=1.2); ax.set_title(t, fontsize=11)


def activations_losses():
    z = np.linspace(-5, 5, 300); s = 1 / (1 + np.exp(-z)); a, b, c = row(3, 3.4, 11); from scipy.stats import norm
    for f, l, k in ((np.maximum(0, z), "ReLU", P[0]), (z * norm.cdf(z), "GELU", P[1]), (np.tanh(z), "tanh", P[2]), (s, "sigmoid", P[6])): a.plot(z, f, color=k, label=l); b.plot(z, np.gradient(f, z), color=k)
    a.legend(fontsize=9); a.set(title="Activations", xlabel="input", ylim=(-1.2, 3)); b.set(title="Slopes: flat = no learning", xlabel="input"); b.title.set_fontsize(11); c.plot(z, np.log1p(np.exp(-z)), color=P[0], label="cross-entropy"); c.plot(z, (1 - s) ** 2, color=P[1], label="squared error"); c.legend(fontsize=9); c.set(title="Loss when the answer is yes", xlabel="logit")


def backprop():
    from sklearn.datasets import make_moons
    X, y = make_moons(400, noise=0.2, random_state=0); Y = y[:, None]; rng = np.random.default_rng(0); w = [rng.normal(0, 0.5, (2, 16)), np.zeros(16), rng.normal(0, 0.5, (16, 1)), np.zeros(1)]; ax = row(4, 3.0); sh = {0: 0, 100: 1, 500: 2, 3000: 3}; f = lambda X: 1 / (1 + np.exp(-(np.tanh(X @ w[0] + w[1]) @ w[2] + w[3])))
    for e in range(3001):
        if e in sh: a = ax[sh[e]]; region(a, lambda q: f(q)[:, 0] > 0.5, X); dots(a, X, cls(y), 12); a.set_title(f"epoch {e:,}: {((f(X) > 0.5) == Y).mean():.0%} right"); bare(a)
        h = np.tanh(X @ w[0] + w[1]); d2 = (f(X) - Y) / 400; d1 = (d2 @ w[2].T) * (1 - h**2)
        for p, g in zip(w, (X.T @ d1, d1.sum(0), h.T @ d2, d2.sum(0))): p -= 0.5 * g


def _digits_net(n_train, epochs, dropout=0.0, lr=2e-3, hidden=256, flip=0.0):
    import torch
    from torch import nn
    from sklearn.datasets import load_digits
    X, y = load_digits(return_X_y=True); X, y = torch.tensor(X / 16, dtype=torch.float32), torch.tensor(y); torch.manual_seed(0); i = torch.randperm(len(y)); tr, va = i[:n_train], i[800:]; bad = tr[: int(flip * n_train)]; y[bad] = (y[bad] + torch.randint(1, 10, (len(bad),))) % 10; m = nn.Sequential(nn.Linear(64, hidden), nn.ReLU(), nn.Dropout(dropout), nn.Linear(hidden, hidden), nn.ReLU(), nn.Dropout(dropout), nn.Linear(hidden, 10)); o = torch.optim.Adam(m.parameters(), lr=lr); L = nn.CrossEntropyLoss(); H = []
    for _ in range(epochs):
        m.train(); [(o.zero_grad(), L(m(X[b]), y[b]).backward(), o.step()) for b in tr[torch.randperm(n_train)].split(32)]; m.eval()
        with torch.no_grad(): H.append((L(m(X[tr]), y[tr]).item(), L(m(X[va]), y[va]).item()))
    return np.array(H)


def regularization_dl():
    a, b = row(2, 3.7, 11); rng = np.random.default_rng(0); h = _digits_net(150, 150, 0, 3e-3, 512, flip=0.15)
    a.plot(h[:, 0], color=P[0], label="training"); a.plot(h[:, 1], color=P[1], label="validation"); k = h[:, 1].argmin(); a.scatter([k], [h[k, 1]], s=60, color=INK, zorder=3); a.annotate("stop here", (k, h[k, 1]), (k + 12, h[k, 1] + 0.75), arrowprops=dict(arrowstyle="-", color=INK2)); a.legend(fontsize=9, loc="center right"); a.set(title="Overfitting (15% of labels are wrong)", xlabel="epoch", ylabel="loss", ylim=(0, None))
    n, v = ["none", "dropout", "augmentation", "early stopping", "weight decay", "augment + dropout"], [0.506, 0.440, 0.390, 0.389, 0.337, 0.314]; q = b.barh(n[::-1], v[::-1], color=P[0], height=0.55); b.bar_label(q, fmt="%.2f", padding=3); b.set(title="Test loss in the example below", xlabel="lower is better", xlim=(0, 0.6))


def pytorch_mlp():
    h = _digits_net(700, 40, 0.2, 1e-3, 128); a = row(1, 3.3, 8.5); a.plot(h[:, 0], color=P[0], label="training"); a.plot(h[:, 1], color=P[1], label="validation"); a.legend(); a.grid(axis="y", color=GRID); a.set(title="A healthy run: both curves fall and stay close", xlabel="epoch", ylabel="loss")


def training_debugging():
    a = row(1, 3.6, 9)
    for lr, c, l in ((3e-5, P[3], "too low (3e-5): crawls"), (2e-3, P[0], "good (2e-3)"), (0.05, P[1], "too high (0.05): jumps around")): a.plot(_digits_net(700, 30, 0, lr, 128)[:, 0], color=c, label=l)
    a.axhline(np.log(10), color=AXIS, ls="--"); a.text(29.5, np.log(10) + 0.05, "guessing: ln 10 = 2.30", ha="right", color=INK2, fontsize=9); a.legend(fontsize=9, loc="center right"); a.set(title="Read the learning rate from the training curve", xlabel="epoch", ylabel="training loss", ylim=(0, 2.7))


def cnn():
    from scipy.ndimage import convolve
    from sklearn.datasets import load_digits
    im = load_digits().images[7] / 16; ks = [("vertical edges", [[-1, 0, 1]] * 3), ("horizontal edges", [[-1] * 3, [0] * 3, [1] * 3])]; ax = row(4, 3.0); ax[0].imshow(im, cmap="gray_r"); ax[0].set_title("input, 8×8"); lim = 3
    for a, (t, k) in zip(ax[1:3], ks): a.imshow(convolve(im, np.array(k, float)[::-1, ::-1], mode="constant"), cmap=LinearSegmentedColormap.from_list("d", [P[1], "#f2f2f2", P[0]]), vmin=-lim, vmax=lim); a.set_title(f"filter: {t}", fontsize=11)
    v = np.maximum(0, convolve(im, np.array(ks[0][1], float)[::-1, ::-1], mode="constant")).reshape(4, 2, 4, 2).max((1, 3)); ax[3].imshow(v, cmap=BLUES); ax[3].set_title("ReLU, then pooling: 4×4", fontsize=11); bare(*ax)


def lstm():
    n = np.arange(0, 101); a = row(1, 3.4, 9); a.plot(n, 0.9**n, color=P[1], label="plain recurrent network, factor 0.9 per step"); a.plot(n, 0.99**n, color=P[0], label="LSTM memory, forget gate at 0.99"); a.legend(fontsize=9); a.grid(axis="y", color=GRID); a.set(title="How much of the signal survives", xlabel="steps back in time", ylabel="share left", ylim=(0, 1.02))


def autoencoder():
    import torch
    from torch import nn
    from sklearn.datasets import load_digits
    from sklearn.decomposition import PCA
    X, y = load_digits(return_X_y=True); X = torch.tensor(X / 16, dtype=torch.float32); torch.manual_seed(0); m = nn.Sequential(nn.Linear(64, 128), nn.ReLU(), nn.Linear(128, 8), nn.Linear(8, 128), nn.ReLU(), nn.Linear(128, 64), nn.Sigmoid()); o = torch.optim.Adam(m.parameters(), lr=2e-3)
    for _ in range(250): [(o.zero_grad(), (m(X[b]) - X[b]).pow(2).mean().backward(), o.step()) for b in torch.randperm(1400).split(128)]
    p = PCA(8).fit(X[:1400]); idx = [1400 + i for i in range(10)]; fig, ax = plt.subplots(3, 10, figsize=(10, 3.3)); rows = [X[idx], m(X[idx]).detach(), p.inverse_transform(p.transform(X[idx]))]
    for r, (R, t) in enumerate(zip(rows, ("original", "autoencoder", "PCA"))): [(ax[r, c].imshow(np.asarray(R[c]).reshape(8, 8), cmap="gray_r", vmin=0, vmax=1), bare(ax[r, c])) for c in range(10)]; ax[r, 0].set_ylabel(t, rotation=0, ha="right", va="center")
    fig.suptitle("New digits rebuilt from 8 numbers each", x=0.13, ha="left", weight="semibold", fontsize=12)


def transfer_learning():
    n, a = ["from scratch", "new head only", "fine-tuned"], row(2, 3.3, 10.5, sharey=True)
    for ax, v, t in zip(a, ([0.471, 0.511, 0.529], [0.915, 0.674, 0.803]), ("Broad source task: helps", "Narrow source task: hurts")): b = ax.bar(n, v, color=[AXIS, P[0], P[1]], width=0.55); ax.bar_label(b, fmt="%.2f", padding=2); ax.set(title=t, ylim=(0, 1.05))
    a[0].set_ylabel("accuracy, 5 labels per class")


def attention():
    T = ["the", "cat", "sat", "because", "it", "slept"]; X = np.array([[0, 0, 0], [3, 0, 0], [0, 0, 3], [0, 0, 0], [0, 3, 0], [0, 0, 3.0]]); Q = np.array([[0, 0, 0], [1, 0, 0], [0, 0, 0.0]]); S = X @ Q @ X.T / np.sqrt(3); a, b = row(2, 3.9, 9.5)
    for ax, m, t in ((a, S, "BERT-style: every token sees all"), (b, np.where(np.tri(6), S, -np.inf), "GPT-style: only the past")):
        W = np.exp(m - m.max(1, keepdims=True)); W /= W.sum(1, keepdims=True); ax.imshow(W, cmap=BLUES, vmin=0, vmax=1); ax.set_xticks(range(6), T, rotation=35, ha="right"); ax.set_yticks(range(6), T); ax.set_title(t, fontsize=11); [ax.text(j, i, f"{W[i, j]:.2f}", ha="center", va="center", fontsize=8.5, color="white" if W[i, j] > 0.5 else INK) for i in range(6) for j in range(6) if W[i, j] > 0.005]; [s.set_visible(False) for s in ax.spines.values()]; ax.set_ylabel("this token…"); ax.set_xlabel("…attends to")


def tiny_gpt():
    w = ["roof", "hill", "mat", "tree", "moon"]; z = np.array([3.0, 2.4, 1.8, 0.4, -1.0])
    for ax, T in zip(row(3, 3.1, 11, sharey=True), (0.3, 1.0, 2.0)): p = np.exp(z / T) / np.exp(z / T).sum(); b = ax.bar(w, p, color=P[0], width=0.6); ax.bar_label(b, fmt="%.2f", padding=2, fontsize=9); ax.set(title=f"temperature {T}", ylim=(0, 1.02))
    plt.gcf().axes[0].set_ylabel("P(next word)")


def quantization():
    w = np.linspace(-0.8, 0.8, 600); a, b = row(2, 3.5, 10.5)
    for n, c in ((3, P[1]), (4, P[0])): t = 2 ** (n - 1) - 1; s = 0.7 / t; a.plot(w, np.clip(np.round(w / s), -t, t) * s, color=c, label=f"{n}-bit: {2 * t + 1} levels")
    a.plot(w, w, color=AXIS, lw=1, ls="--"); a.legend(fontsize=9); a.set(title="Rounding weights to a few levels", xlabel="original weight", ylabel="stored weight"); bits = [32, 8, 4, 3, 2]; x = range(5); b.plot(x, [0.969, 0.969, 0.965, 0.954, 0.154], "o-", color=P[1], label="one scale per matrix"); b.plot(x, [0.969, 0.967, 0.969, 0.969, 0.874], "o-", color=P[0], label="groups of 32"); b.set_xticks(x, bits); b.legend(fontsize=9, loc="lower left"); b.grid(axis="y", color=GRID); b.set(title="Accuracy of the small network below", xlabel="bits per weight", ylim=(0, 1.03))


def embeddings():
    a = row(1, 4.0, 6.6); pts = {"refund": (0.9, 0.55), "money back": (0.8, 0.68), "return policy": (0.95, 0.3), "password": (-0.5, 0.9), "login": (-0.7, 0.75), "shipping": (0.5, -0.8), "delivery": (0.12, -1.0)}; th = np.linspace(0, 2 * np.pi, 200); a.plot(np.cos(th), np.sin(th), color=GRID, lw=1.5)
    for t, v in pts.items(): v = np.array(v) / np.linalg.norm(v); c = P[1] if t == "refund" else P[0]; a.annotate("", v, (0, 0), arrowprops=dict(arrowstyle="-|>", color=c, lw=2)); a.text(*(1.12 * v), t, ha="left" if v[0] > 0.05 else "right", va="center", weight="semibold" if t == "refund" else "normal")
    a.set_aspect("equal"); a.set(xlim=(-1.9, 2.0), ylim=(-1.25, 1.25)); a.axis("off"); a.set_title("Close in meaning = small angle (drawn by hand in 2D)", fontsize=11)


def fairness():
    rng = np.random.default_rng(0); x = np.linspace(-4, 5, 300); from scipy.stats import norm; a, b = row(2, 3.5, 10.5)
    for ax, m, t in ((a, 1.0, "Group A"), (b, 0.3, "Group B: lower scores for both classes")): ax.fill_between(x, norm.pdf(x, m - 1, 1), color=P[0], alpha=0.35, lw=0, label="would not repay"); ax.fill_between(x, norm.pdf(x, m + 1, 1), color=P[1], alpha=0.35, lw=0, label="would repay"); ax.axvline(1, color=INK, ls="--"); ax.set(title=f"{t}\n{norm.sf(1, m + 1):.0%} of good applicants approved", xlabel="score (same cut-off for both)"); ax.title.set_fontsize(11); bare_y(ax)
    a.legend(fontsize=9)


def drift():
    rng = np.random.default_rng(0); b = np.linspace(-4, 6, 40); r = rng.normal(0, 1, 5000); q = np.quantile(r, np.linspace(0, 1, 11)); q[[0, -1]] = -np.inf, np.inf
    for ax, (m, s) in zip(row(3, 3.2, 11, sharey=True), ((0.05, 1), (0.35, 1), (1.0, 1.3))): n = rng.normal(m, s, 5000); e, a = (np.histogram(k, q)[0] / 5000 for k in (r, n)); psi = np.sum((a - e) * np.log(a / e)); ax.hist(r, b, color=P[0], alpha=0.6, density=True, label="training"); ax.hist(n, b, color=P[1], alpha=0.6, density=True, label="now"); ax.set_title(f"PSI = {psi:.2f}"); bare_y(ax)
    ax.legend(fontsize=9)


def local_llms():
    a = row(1, 3.5, 9.5); m = [("8B, 4-bit", 4.4), ("8B, 8-bit", 8.8), ("8B, 16-bit", 17.6), ("32B, 4-bit", 17.6), ("70B, 4-bit", 38.5)][::-1]; c = [1.1, 1.1, 1.1, 2.1, 2.7][::-1]; y = np.arange(5); a.barh(y, [k[1] for k in m], color=P[0], height=0.55, label="weights"); a.barh(y, c, left=[k[1] + 0.15 for k in m], color=P[1], height=0.55, label="KV cache, 8K context"); a.set_yticks(y, [k[0] for k in m])
    for g in (8, 16, 24, 48): a.axvline(g, color=INK2, lw=1, ls="--"); a.text(g, 4.55, f"{g} GB", ha="center", fontsize=9, color=INK2)
    a.set(xlabel="memory, GB (estimates)", xlim=(0, 52)); a.set_title("What fits where", pad=18); a.legend(loc="upper right", bbox_to_anchor=(0.9, 0.75), fontsize=9)


# ── Simulation & optimization ──
def monte_carlo():
    rng = np.random.default_rng(0); N = 100_000; f = np.maximum(rng.triangular(20, 30, 60, N), rng.triangular(25, 32, 50, N)) + rng.triangular(8, 10, 25, N); a, b = row(2, 3.7, 11)
    a.hist(f, 90, color=P[0], alpha=0.75); a.set_yticks([]); top = a.get_ylim()[1]
    for v, t, c, h in ((51.0, f"plan: 51 ({np.mean(f <= 51):.0%} of trials)", P[1], 1.12), (np.percentile(f, 80), "80% sure", INK, 1.02), (np.percentile(f, 95), "95% sure", INK, 0.62)): a.plot([v, v], [0, top * h], color=c, lw=1.6); a.text(v + 0.5, top * h, t, va="top", fontsize=10)
    a.set(title="100,000 possible finish dates", xlabel="days", ylim=(0, top * 1.15)); n = np.logspace(1, 5, 9).astype(int); er = [np.std([rng.choice(f, k).mean() for _ in range(200)]) for k in n]; b.loglog(n, er, "o", color=P[0], label="simulated"); b.loglog(n, f.std() / np.sqrt(n), color=P[1], lw=1.4, label="sd / √N"); b.legend(fontsize=9); b.grid(axis="y", color=GRID); b.set(title="Error in the average", xlabel="number of trials", ylabel="days")


def markov_chains():
    M = np.array([[0.5, 0.3, 0, 0.2], [0, 0.9, 0.06, 0.04], [0, 0.35, 0.45, 0.2], [0, 0, 0, 1]]); x = [np.array([1, 0, 0, 0.0])]; [x.append(x[-1] @ M) for _ in range(24)]; x = np.array(x); a, b = row(2, 3.6, 11)
    for i, (n, c) in enumerate(zip(("trial", "paid", "paused", "gone"), P)): a.plot(x[:, i], color=c, label=n)
    a.legend(fontsize=9, loc="center right", bbox_to_anchor=(1, 0.42)); a.grid(axis="y", color=GRID); a.set(title="Where 1,000 trials go", xlabel="months", ylabel="share", ylim=(0, 1.02)); W = np.array([[0.9, 0.1], [0.5, 0.5]])
    for s, c, l in (([1, 0], P[0], "sunny today"), ([0, 1], P[1], "rainy today")): q = np.array(s, float); o = [q[0]]; [o.append((s := np.array(s) @ W)[0]) for _ in range(10)]; b.plot(o, "o-", color=c, ms=5, label=l)
    b.axhline(5 / 6, color=AXIS, ls="--"); b.legend(fontsize=9, loc="lower right"); b.set(title="Both starts end at 0.83", xlabel="days ahead", ylabel="P(sunny)", ylim=(0, 1.05)); b.grid(axis="y", color=GRID)


def mcmc():
    from scipy import stats
    lp = lambda t: 7 * np.log(t) + 3 * np.log(1 - t) if 0 < t < 1 else -np.inf; ax = row(4, 3.2, 13)
    def run(step, n, s):
        r = np.random.default_rng(s); x = 0.15; o = []
        for _ in range(n): y = x + r.normal(0, step); x = y if np.log(r.random()) < lp(y) - lp(x) else x; o.append(x)
        return np.array(o)
    for a, s, t in zip(ax, (0.01, 0.3, 5.0), ("Step 0.01: crawls", "Step 0.3: mixes well", "Step 5: gets stuck")): a.plot(run(s, 800, 1), color=P[0], lw=0.9); a.set(title=t, ylim=(0, 1), xlabel="step"); a.title.set_fontsize(11)
    ax[0].set_ylabel("θ"); d = run(0.3, 40000, 2)[500:]; g = np.linspace(0, 1, 200); ax[3].hist(d, 50, density=True, color=P[0], alpha=0.6, label="draws"); ax[3].plot(g, stats.beta.pdf(g, 8, 4), color=P[1], label="exact"); ax[3].legend(fontsize=9, loc="upper left"); ax[3].set(title="Draws vs exact posterior", xlabel="θ"); ax[3].title.set_fontsize(11); bare_y(ax[3])


def hidden_markov():
    A = np.array([[0.95, 0.05], [0.1, 0.9]]); B = np.array([[1 / 6] * 6, [0.1] * 5 + [0.5]]); r = np.random.default_rng(4); z = [0]; T = 300
    for _ in range(T - 1): z.append(r.choice(2, p=A[z[-1]]))
    x = np.array([r.choice(6, p=B[s]) for s in z]); f = np.zeros((T, 2)); b = np.ones((T, 2)); c = np.zeros(T)
    for t in range(T): f[t] = B[:, x[t]] * (np.array([0.5, 0.5]) if t == 0 else f[t - 1] @ A); c[t] = f[t].sum(); f[t] /= c[t]
    for t in range(T - 2, -1, -1): b[t] = A @ (B[:, x[t + 1]] * b[t + 1]) / c[t + 1]
    p = (f * b)[:, 1]; fig, (u, v) = plt.subplots(2, 1, figsize=(11, 4.2), sharex=True, height_ratios=[1, 1.5]); six = x == 5; u.scatter(np.flatnonzero(~six), x[~six] + 1, s=9, color=AXIS); u.scatter(np.flatnonzero(six), x[six] + 1, s=13, color=P[1]); u.set(ylabel="roll", title="What you see: rolls (sixes in orange)"); v.plot(p, color=P[0]); v.fill_between(range(T), 0, 1, where=np.array(z) == 1, color=P[3], alpha=0.25, lw=0, step="mid"); v.set(title="What it infers: P(loaded). Shaded: truly loaded", xlabel="roll number", ylim=(0, 1.02))


def kalman_filter():
    r = np.random.default_rng(1); s = np.where(np.arange(80) < 40, 1.0, 2.0); pos = np.cumsum(s); z = pos + r.normal(0, 4, 80); z[55:62] = np.nan; F = np.array([[1, 1], [0, 1.0]]); Q = 0.01 * np.array([[1 / 3, 0.5], [0.5, 1]]); x, C, o = np.zeros(2), np.eye(2) * 100, []
    for k in z:
        x, C = F @ x, F @ C @ F.T + Q
        if not np.isnan(k): K = C[:, 0] / (C[0, 0] + 16); x = x + K * (k - x[0]); C = C - np.outer(K, C[0])
        o.append([*x, *np.sqrt(np.diag(C))])
    o = np.array(o); t = np.arange(80); a, b = row(2, 3.8, 11); a.axvspan(55, 61, color=GRID, lw=0); a.text(58, 8, "tunnel", ha="center", color=INK2, fontsize=9); a.scatter(t, z, s=16, color=P[1], label="GPS readings"); a.plot(t, pos, color=INK, lw=1.2, ls="--", label="truth"); a.fill_between(t, o[:, 0] - 2 * o[:, 2], o[:, 0] + 2 * o[:, 2], color=P[0], alpha=0.2, lw=0); a.plot(t, o[:, 0], color=P[0], label="Kalman estimate"); a.legend(fontsize=9); a.set(title="Position", xlabel="second", ylim=(-12, 130)); b.axvspan(55, 61, color=GRID, lw=0); b.plot(t[4:], s[4:], color=INK, lw=1.2, ls="--", label="truth"); b.fill_between(t[4:], (o[:, 1] - 2 * o[:, 3])[4:], (o[:, 1] + 2 * o[:, 3])[4:], color=P[0], alpha=0.2, lw=0); b.plot(t[4:], o[4:, 1], color=P[0], label="Kalman estimate"); b.legend(fontsize=9, loc="lower right"); b.set(title="Speed, never measured", xlabel="second", ylim=(-0.5, 3.2))


def queue_simulation():
    a, b = row(2, 3.6, 11); q = np.linspace(0.05, 0.97, 200); a.plot(q * 100, q / (5 - 5 * q) * 60, color=P[0])
    for u in (0.8, 0.9, 0.95): w = u / (5 - 5 * u) * 60; a.scatter([u * 100], [w], s=50, color=P[1], zorder=3); a.text(u * 100 - 2, w + 4, f"{u:.0%}: {w:.0f} min", ha="right", fontsize=10)
    a.set(title="Average wait, one server", xlabel="% of time busy", ylabel="minutes", ylim=(0, 330)); a.grid(axis="y", color=GRID); r = np.random.default_rng(11); arr = np.cumsum(r.exponential(1 / 4, 200)); end = 0; dep = []
    for t in arr: end = max(end, t) + r.exponential(1 / 5); dep.append(end)
    ev = sorted([(t, 1) for t in arr] + [(t, -1) for t in dep]); T, n = zip(*ev); n = np.cumsum(n); T = np.array(T); k = T < 30; b.step(T[k], n[k], where="post", color=P[0], lw=1.5); b.set(title="People in the system, 80% busy", xlabel="hours", ylabel="people"); b.grid(axis="y", color=GRID)


def simulated_annealing():
    r = np.random.default_rng(3); X = r.random((40, 2)) * 100; D = np.linalg.norm(X[:, None] - X[None], axis=-1); L = lambda t: D[t, np.roll(t, -1)].sum(); q = np.random.default_rng(0); t = q.permutation(40); t0 = t.copy(); c = L(t); T = 100.0; H = []; best, bt = c, t.copy()
    for _ in range(40000):
        i, j = sorted(q.integers(0, 40, 2)); H.append(c)
        if j - i not in (0, 39):
            d = D[t[i - 1], t[j]] + D[t[i], t[(j + 1) % 40]] - D[t[i - 1], t[i]] - D[t[j], t[(j + 1) % 40]]
            if d <= 0 or q.random() < np.exp(-d / T): t[i:j + 1] = t[i:j + 1][::-1].copy(); c += d
            if c < best: best, bt = c, t.copy()
        T *= 0.9998
    a, b, e = row(3, 3.7, 12); a.plot(H[::20], color=P[0], lw=0.8); a.set_xticks([0, 500, 1000, 1500, 2000], ["0", "10k", "20k", "30k", "40k"]); a.set(title="Cost while cooling", xlabel="step", ylabel="route length", ylim=(0, None)); a.grid(axis="y", color=GRID)
    for ax, k, n in ((b, t0, "Start: random"), (e, bt, "End")): p = X[np.r_[k, k[0]]]; ax.plot(*p.T, color=P[0] if ax is e else AXIS, lw=1.5); ax.scatter(*X.T, s=28, color=P[1], zorder=3); ax.set_title(f"{n}, length {L(k):.0f}"); bare(ax)


def genetic_algorithm():
    r = np.random.default_rng(0); n = 40; w = r.integers(5, 60, n); v = w + r.integers(5, 25, n); cap = int(w.sum() * 0.35); q = np.random.default_rng(0)
    def fix(b):
        while w[b].sum() > cap: b[q.choice(np.flatnonzero(b))] = False
        return b
    pop = np.array([fix(b) for b in q.random((100, n)) < 0.35]); hi, av, snap = [], [], {}
    for g in range(121):
        f = pop @ v; hi.append(f.max()); av.append(f.mean())
        if g in (0, 60): snap[g] = pop[np.argsort(-f)].copy()
        def par(): i = q.integers(0, 100, 3); return pop[i[f[i].argmax()]]
        ch = [pop[i].copy() for i in np.argsort(-f)[:2]]
        while len(ch) < 100: c = np.where(q.random(n) < 0.5, par(), par()); c ^= q.random(n) < 1 / n; ch.append(fix(c))
        pop = np.array(ch)
    t = np.zeros(cap + 1, int)
    for a_, b_ in zip(w, v): t[a_:] = np.maximum(t[a_:], t[:cap + 1 - a_] + b_)
    a, b, c = row(3, 3.6, 12); a.plot(hi, color=P[0], label="best"); a.plot(av, color=P[1], label="average"); a.axhline(t[-1], color=INK, ls="--", lw=1, label="exact optimum"); a.legend(fontsize=9, loc="lower right"); a.set(title="Value of the bags", xlabel="generation")
    for ax, g in ((b, 0), (c, 60)): ax.imshow(snap[g], cmap=ListedColormap(["#eef2f7", P[0]]), aspect="auto", interpolation="nearest"); ax.set(title=f"Population, generation {g}", xlabel="40 items (blue = packed)", ylabel="100 bags"); bare(ax)


def linear_programming():
    a = row(1, 4.6, 7.2); x = np.linspace(0, 80, 200); a.fill_between(x, 0, np.maximum(0, np.minimum(100 - 2 * x, 80 - x)), color=P[0], alpha=0.18, lw=0); a.plot(x, 100 - 2 * x, color=P[0], label="wood: 2x + y ≤ 100"); a.plot(x, 80 - x, color=P[2], label="hours: x + y ≤ 80")
    for p in (900, 1350, 1800): a.plot(x, (p - 30 * x) / 20, color=P[1], ls="--", lw=1.3, label="equal profit" if p == 900 else None); y = 6; a.text((p - 20 * y) / 30 + 0.7, y, f"{p:,}", color=INK, fontsize=9, bbox=dict(fc="white", ec="none", pad=0.6, alpha=0.8))
    for u, v in ((0, 0), (50, 0), (0, 80)): a.scatter([u], [v], s=45, color=INK, zorder=4, clip_on=False)
    a.scatter([20], [60], s=95, color=P[1], zorder=5); a.annotate("best: 20 chairs, 60 stools\nprofit 1,800", (20, 60), (31, 71), arrowprops=dict(arrowstyle="-", color=INK2)); a.legend(fontsize=9, loc="upper right", bbox_to_anchor=(1, 0.72)); a.set(xlim=(0, 80), ylim=(0, 95), xlabel="chairs (x)", ylabel="stools (y)", title="The best plan sits at a corner")


def main():
    from PIL import Image
    ids = [a.replace("-", "_") for a in sys.argv[1:]]
    skip = {"row", "dots", "bare", "bare_y", "region", "cls", "main"}
    funcs = {k: v for k, v in globals().items() if callable(v) and getattr(v, "__module__", "") == "__main__" and not k.startswith("_") and k not in skip}
    OUT.mkdir(parents=True, exist_ok=True)
    failed = []
    for name, f in funcs.items():
        if ids and name not in ids:
            continue
        try:
            plt.close("all"); f(); fig = plt.gcf(); fig.tight_layout()
            buf = io.BytesIO(); fig.savefig(buf, dpi=150, bbox_inches="tight", facecolor="white"); buf.seek(0)
            im = Image.open(buf).convert("RGB")
            if im.width > 1600: im = im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS)
            im.save(OUT / f"{name.replace('_', '-')}.webp", "WEBP", quality=88, method=6)
            print("ok  ", name)
        except Exception as e:
            failed.append(name); print("FAIL", name, type(e).__name__, e)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
