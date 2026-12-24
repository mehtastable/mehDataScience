#!/usr/bin/env python3
"""Recompute the worked examples in the "Show the math" sections and check that every formula parses.

    python3 tools/check_math.py

Each line below is (entry id, what's being checked, the number printed on the page, the number computed here).
Standard library, plus node for the formulas.
"""
import json
import math
import pathlib
import statistics as st
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ln, log2, e, sqrt = math.log, math.log2, math.exp, math.sqrt
phi = lambda x: e(-x * x / 2) / sqrt(2 * math.pi)
Phi = st.NormalDist().cdf
H = lambda *p: -sum(q * log2(q) for q in p if q)
sm = lambda z: [e(v) / sum(map(e, z)) for v in z]
kap = lambda po, pe: (po - pe) / (1 - pe)
maj = lambda n, p: sum(math.comb(n, k) * p**k * (1 - p) ** (n - k) for k in range(n // 2 + 1, n + 1))
out = [1, 2, 3, 4, 100]

CHECKS = [
    ("correlation", "r", 0.982, 3 / sqrt(2 * 14 / 3)),
    ("outliers", "sd", 43.6, st.stdev(out)), ("outliers", "z", 1.79, 78 / st.stdev(out)), ("outliers", "M", 65.4, 0.6745 * 97),
    ("distributions", "P(0)", 0.050, e(-3)), ("confidence-intervals", "half width", 4.13, 2.064 * 2),
    ("bayesian-ab", "mean", 0.104, 21 / 202), ("stats-formulas", "rate ratio", 1.22, e(0.2)),
    ("hypothesis-tests", "t", 1.90, 0.6 / sqrt(0.1)), ("hypothesis-tests", "false positives", 0.64, 1 - 0.95**20),
    ("ab-testing", "se", 0.01427, sqrt(0.115 * 0.885 * 0.002)), ("ab-testing", "z", 2.10, 0.03 / sqrt(0.115 * 0.885 * 0.002)),
    ("ab-testing", "p", 0.035, 2 * (1 - Phi(0.03 / sqrt(0.115 * 0.885 * 0.002)))), ("ab-testing", "n", 3600, 16 * 0.09 / 0.02**2),
    ("preprocessing-pipeline", "sd", 8.165, st.pstdev([10, 20, 30])), ("preprocessing-pipeline", "z", 2.45, 20 / st.pstdev([10, 20, 30])),
    ("missing-values", "var", 2.67, st.pvariance([2, 4, 6])), ("missing-values", "var filled", 2.0, st.pvariance([2, 4, 6, 4])),
    ("feature-engineering", "chord", 0.261, 2 * math.sin(math.pi / 24)), ("feature-engineering", "encoding", 0.417, 5 / 12),
    ("linear-regression", "R2", 0.964, 1 - (1 / 6) / (14 / 3)), ("linear-regression", "intercept", 0.667, 11 / 3 - 3),
    ("logistic-regression", "p", 0.731, 1 / (1 + e(-1))), ("logistic-regression", "loss", 0.313, -ln(1 / (1 + e(-1)))),
    ("logistic-regression", "loss wrong", 1.313, -ln(1 - 1 / (1 + e(-1)))), ("logistic-regression", "odds", 1.65, e(0.5)),
    ("knn", "edge d=50", 0.91, 0.01 ** (1 / 50)), ("svm", "rbf", 0.135, e(-2)), ("naive-bayes", "P", 0.455, 0.020 / 0.044),
    ("decision-tree", "gini gain", 0.32, 0.48 - 0.5 * 0.32), ("decision-tree", "H parent", 0.971, H(0.6, 0.4)),
    ("decision-tree", "H right", 0.722, H(0.2, 0.8)), ("decision-tree", "gain", 0.610, H(0.6, 0.4) - H(0.2, 0.8) / 2),
    ("random-forest", "variance", 0.307, 0.3 + 0.7 / 100), ("random-forest", "oob", 0.368, e(-1)), ("gradient-boosting", "left", 0.35, 0.9**10),
    ("kmeans", "silhouette", 0.88, 7.5 / 8.5), ("hierarchical", "ward", 20, 100 / 20 * 4),
    ("gmm", "density 1", 0.2420, phi(1)), ("gmm", "density 2", 0.0044, phi(3)), ("gmm", "membership", 0.982, phi(1) / (phi(1) + phi(3))),
    ("classification-metrics", "f1", 0.727, 2 * 0.8 * (2 / 3) / (0.8 + 2 / 3)), ("regression-metrics", "rmse", 1.29, sqrt(5 / 3)),
    ("regression-metrics", "r2", 0.605, 1 - 5 / (3 * st.pvariance([3, 5, 8]))), ("hyperparameter-tuning", "p", 0.954, 1 - 0.95**60),
    ("imbalanced", "w-", 0.526, 1000 / 1900), ("calibration-conformal", "rank", 90, math.ceil(100 * 0.9 - 1e-9)),
    ("lime", "2 sigma", 0.018, e(-4)), ("arima", "variance", 1.64, 1 + 0.64), ("arima", "ceiling", 2.78, 1 / 0.36),
    ("forecast-baselines", "level", 106, 0.3 * 120 + 70), ("tfidf", "idf", 1.92, ln(5 / 2) + 1), ("hf-transformers", "p", 0.818, sm([2, 0.5])[0]),
    ("isolation-forest", "c", 10.25, 2 * sum(1 / k for k in range(1, 256)) - 2 * 255 / 256), ("isolation-forest", "score", 0.71, 2 ** (-5 / 10.25)),
    ("survival", "S", 0.686, 0.8 * 6 / 7), ("survival", "hr", 2.01, e(0.7)), ("pytorch-mlp", "weights", 4097, 31 * 64 + 65 * 32 + 33),
    ("cnn", "dense", 66560, 1024 * 65), ("lstm", "0.9^50", 0.005, 0.9**50), ("lstm", "0.99^50", 0.61, 0.99**50),
    ("llm-api", "cost", 0.0105, (2000 * 3 + 300 * 15) / 1e6), ("embeddings", "GB", 1.54, 1e6 * 384 * 4 / 1e9), ("rag", "MRR", 0.458, (1 + 1 / 3 + 1 / 2) / 4),
    ("drift", "PSI", 0.041, 0.1 * ln(1.2) - 0.1 * ln(0.8)),
    ("bayes-theorem", "first", 0.154, 0.009 / 0.0585), ("bayes-theorem", "second", 0.766, 0.9 * 0.1538 / (0.9 * 0.1538 + 0.05 * 0.8462)),
    ("association-measures", "rho", 0.8, 1 - 12 / 60), ("association-measures", "tau", 0.667, 4 / 6),
    ("power-analysis", "n d=0.2", 392, 2 * 2.8**2 / 0.04), ("power-analysis", "n d=0.5", 63, math.ceil(2 * 2.8**2 / 0.25)),
    ("sampling-bias", "n_eff", 360, 1000**2 / (900 * (5 / 9) ** 2 + 100 * 25)), ("randomness", "sd", 0.020, st.stdev([0.81, 0.84, 0.79, 0.83, 0.83])),
    ("randomness", "se acc", 0.021, sqrt(0.09 / 200)), ("model-comparison", "chi2", 5.6, 14**2 / 35), ("model-comparison", "shrink", 3.5, sqrt((0.01 + 1 / 9) / 0.01)),
    ("model-comparison", "p", 0.018, 2 * (1 - Phi(sqrt(5.6)))), ("metric-guide", "ndcg", 0.94, 4 / (3 + 2 / log2(3))), ("metric-guide", "log loss", 4.6, -ln(0.01)),
    ("gaussian-process", "k", 0.607, e(-0.5)), ("gaussian-process", "var", 0.632, 1 - e(-1)), ("gaussian-process", "k(3)", 0.011, e(-4.5)),
    ("lda-qda", "boundary", 1.45, 2 - ln(9) / 4), ("stacking-voting", "3 votes", 0.896, maj(3, 0.8)), ("stacking-voting", "11 votes", 0.988, maj(11, 0.8)),
    ("som", "left", 1.82, 0.5 * e(-0.5) * 6), ("som", "right", 8.09, 9 - 0.5 * e(-0.5) * 3), ("white-black-box", "p", 0.60, 1 / (1 + e(-0.4))),
    ("q-learning", "Q", 2.75, 2 + 0.5 * 1.5), ("q-learning", "discount", 5.9, 10 * 0.9**5),
    ("backprop", "new output", 3.74, 0.62 * 2 * 3.02), ("activations-losses", "p", 0.665, sm([2, 1, 0])[0]), ("activations-losses", "loss", 0.408, -ln(sm([2, 1, 0])[0])),
    ("optimizers", "cosine 1/4", 0.00085, 0.0005 * (1 + math.cos(math.pi / 4))), ("training-debugging", "ln 50000", 10.82, ln(50000)),
    ("regularization-dl", "layer norm", 1.22, 1 / st.pstdev([1, 2, 3])), ("transfer-learning", "head", 2565, 5 * 513),
    ("attention", "w1", 0.506, sm([1, 0, 0.5])[0]), ("attention", "output", 18.0, sum(a * b for a, b in zip(sm([1, 0, 0.5]), (10, 20, 30)))),
    ("attention", "weights (M)", 85, 144 * 768**2 / 1e6), ("tiny-gpt", "ln 21", 3.04, ln(21)), ("tiny-gpt", "T=.5", 0.88, sm([4, 2])[0]), ("tiny-gpt", "T=2", 0.62, sm([1, 0.5])[0]),
    ("tool-use", "10 steps", 0.60, 0.95**10), ("tool-use", "20 steps", 0.36, 0.95**20), ("local-llms", "KV GB", 1.07, 2 * 32 * 8 * 128 * 8192 * 2 / 1e9),
    ("lora", "share %", 0.39, 100 * 65536 / 4096**2), ("llm-evals", "margin 50", 0.11, 1.96 * sqrt(0.16 / 50)), ("llm-evals", "margin 500", 0.035, 1.96 * sqrt(0.16 / 500)),
    ("llm-evals", "kappa", 0.53, kap(0.85, 0.68)), ("llm-cost", "cached", 0.0093, (6000 * 0.3 + 500 * 3 + 400 * 15) / 1e6), ("llm-cost", "saving", 0.64, 1 - 0.0093 / 0.0255),
    ("llm-security", "leak", 0.87, 1 - 0.99**200), ("project-rag", "tf 2", 1.43, 2 * 2.5 / 3.5), ("project-rag", "tf 3", 1.67, 3 * 2.5 / 4.5),
    ("monte-carlo", "trials", 2213, math.ceil((1.96 * 12 / 0.5) ** 2)), ("monte-carlo", "rel. error %", 18, 100 / sqrt(32)), ("monte-carlo", "P(Z>4) ×1e5", 3.17, 1e5 * (1 - Phi(4))),
    ("markov-chains", "two days", 0.86, 0.81 + 0.05), ("markov-chains", "stationary", 0.833, 5 / 6),
    ("mcmc", "ratio up", 1.83, 0.6**7 * 0.4**3 / 0.5**10), ("mcmc", "ratio down", 0.077, 0.3**7 * 0.7**3 / 0.5**10),
    ("hidden-markov", "first", 0.75, 0.5 / (0.5 + 1 / 6)), ("hidden-markov", "next", 0.70, 0.75 * 0.9 + 0.025), ("hidden-markov", "second", 0.875, 0.35 / (0.35 + 0.05)),
    ("kalman-filter", "estimate", 22.4, 20 + 0.8 * 3), ("queue-simulation", "minutes", 48, 0.8 / (5 - 4) * 60), ("queue-simulation", "busier", 1.8, 0.9 / 0.5),
    ("queue-simulation", "two servers", 2.3, 60 * (0.32 / 0.6 / (1.8 + 0.32 / 0.6)) / 6),
    ("simulated-annealing", "T=4", 0.61, e(-0.5)), ("simulated-annealing", "T=.5", 0.018, e(-4)), ("simulated-annealing", "T0", 4.5, -1 / ln(0.8)), ("simulated-annealing", "steps", 6904, ln(0.001) / ln(0.999)),
    ("genetic-algorithm", "tournament", 0.059, 1 - 0.98**3), ("genetic-algorithm", "no mutation", 0.36, 0.98**50), ("genetic-algorithm", "2^40 (e12)", 1.1, 2**40 / 1e12),
    ("association-rules", "lift", 2.0, 0.2 / (0.4 * 0.25)), ("association-rules", "triples (M)", 166, math.comb(1000, 3) / 1e6),
]
PARSE = r'''
const fs=require("fs"), vm=require("vm"), ctx={window:{}}; vm.createContext(ctx);
for (const m of fs.readFileSync("index.html","utf8").matchAll(/src="(content\/[a-z]+\.js)/g)) if (fs.existsSync(m[1])) vm.runInContext(fs.readFileSync(m[1],"utf8"), ctx);
vm.runInContext(fs.readFileSync("assets/temml/temml.min.js","utf8")+";this.T=temml", ctx);
let n=0, bad=[];
for (const e of ctx.window.ENTRIES) for (const b of [...(e.basics||[]), ...(e.math||[])]) {
  const f = /^\$\$[\s\S]*\$\$$/.test(b) ? [b.slice(2,-2)] : (b.match(/\$[^$]+\$/g)||[]).map(x=>x.slice(1,-1));
  if ((b.match(/\$/g)||[]).length % 2) bad.push([e.id, "odd number of $: "+b]);
  for (const t of f) { n++; try { ctx.T.renderToString(t, {throwOnError:true}); } catch (x) { bad.push([e.id, String(x.message).slice(0,160)]); } }
}
console.log(JSON.stringify({n, bad}));
'''


def main():
    wrong = []
    for eid, what, shown, real in CHECKS:
        digits = len(repr(shown).split(".")[1]) if isinstance(shown, float) else 0
        if abs(shown - real) > 0.5001 * 10**-digits + 1e-9:
            wrong.append(f"{eid}: {what} is {real:.5g}, the page says {shown}")
    r = json.loads(subprocess.run(["node", "-e", PARSE], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    for w in wrong + [f"{i}: formula: {m}" for i, m in r["bad"]]:
        print("WRONG", w)
    print(f"{len(CHECKS)} numbers recomputed, {len(wrong)} wrong; {r['n']} formulas parsed, {len(r['bad'])} failed")
    sys.exit(1 if wrong or r["bad"] else 0)


if __name__ == "__main__":
    main()
