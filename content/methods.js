// Statistics, experiments and classic machine-learning methods added alongside content/depth.js.
// Same fields as every other entry, plus basics, math and run (described in depth.js) and output (generated, see outputs.js).
(function () {
const R = String.raw;
window.ENTRIES.push(
// ───────────────────────── Statistics ─────────────────────────
{
  id: "bayes-theorem",
  title: "Bayes' Theorem & Bayesian Thinking",
  category: "Statistics",
  tags: ["Bayes", "prior", "posterior", "likelihood", "conditional probability", "base rate", "probability"],
  summary: "A rule for updating a belief when evidence arrives. It explains why a positive test for a rare condition is often a false alarm, and it underlies naive Bayes, Bayesian A/B tests and Gaussian processes.",
  when: ["Turning P(evidence | cause) into P(cause | evidence).", "Rare events: fraud alerts, medical screening, spam.", "Small samples where you have real prior knowledge."],
  params: [["Prior", "What you believed before seeing the data."], ["Likelihood", "How probable the data is under each hypothesis."], ["Posterior", "The updated belief. It becomes the prior for the next piece of evidence."], ["Base rate", "How common the thing is in the first place. Ignoring it is the classic mistake."]],
  pros: ["Gives direct probability statements about what you care about.", "Combines prior knowledge with data, and updates step by step."],
  cons: ["You must choose a prior and defend it.", "Most realistic models have no closed-form answer and need sampling (PyMC, Stan)."],
  gotchas: ["P(A | B) and P(B | A) are different numbers. Most sick people test positive; that doesn't make most positives sick.", "With little data the prior drives the answer. Try several and show how much changes."],
  basics: [
    "Start with how likely something is before you look (the prior). Weight it by how well it explains what you saw (the likelihood). Rescale so that all the possibilities add to 1. What's left is the posterior.",
    "Frequentist methods treat the unknown quantity as fixed and the data as random. Bayesian methods describe your uncertainty about the quantity itself, which is why they can say 'there's a 95% probability it lies in this range', given the model and prior.",
  ],
  math: [
    R`$$ P(H\mid E) = \frac{P(E\mid H)\,P(H)}{P(E)}, \qquad P(E) = P(E\mid H)P(H)+P(E\mid \bar H)P(\bar H) $$`,
    "## By hand: a screening test",
    "1% of people have a condition. The test catches 90% of them and wrongly flags 5% of everyone else.",
    R`$$ P(\text{ill}\mid +) = \frac{0.90\times0.01}{0.90\times0.01+0.05\times0.99} = \frac{0.0090}{0.0585} = 0.154 $$`,
    "Out of 10,000 people, 90 true positives are mixed with 495 false ones. A second, independent positive test starts from 0.154 instead of 0.01:",
    R`$$ \frac{0.90\times0.154}{0.90\times0.154+0.05\times0.846} = 0.766 $$`,
    "## Odds form",
    R`$$ \text{posterior odds} = \text{prior odds}\times\frac{P(E\mid H)}{P(E\mid\bar H)} $$`,
    R`Here each positive multiplies the odds by $0.90/0.05 = 18$.`,
  ],
  run: [["Bayes' rule in a classifier", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/05.05-Naive-Bayes.ipynb"], ["Bayesian Methods for Hackers (notebooks)", "https://github.com/CamDavidsonPilon/Probabilistic-Programming-and-Bayesian-Methods-for-Hackers"]],
  code: R`import numpy as np
from scipy import stats

# 1) One update: a positive test for a rare condition
def update(prior, sensitivity, false_positive_rate):
    hit = sensitivity * prior
    return hit / (hit + false_positive_rate * (1 - prior))

p = 0.01
for test in (1, 2, 3):
    p = update(p, sensitivity=0.90, false_positive_rate=0.05)
    print(f"after positive test {test}: P(ill) = {p:.3f}")

# 2) Check the first answer by simulation
rng = np.random.default_rng(0)
ill = rng.random(1_000_000) < 0.01
positive = np.where(ill, rng.random(ill.size) < 0.90, rng.random(ill.size) < 0.05)
print(f"simulated: {ill[positive].mean():.3f}")

# 3) Estimating an unknown rate on a grid: 7 successes in 10 tries, three priors
grid = np.linspace(0, 1, 1001)
for name, prior in {"flat": np.ones_like(grid),
                    "expect about 50%": stats.beta(20, 20).pdf(grid),
                    "expect about 90%": stats.beta(18, 2).pdf(grid)}.items():
    posterior = prior * stats.binom.pmf(7, 10, grid)
    posterior /= posterior.sum()
    print(f"{name:17s} posterior mean = {(grid * posterior).sum():.3f}")`,
  docs: [["SciPy: beta distribution", "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.beta.html"], ["Bayesian Methods for Hackers (free book)", "https://github.com/CamDavidsonPilon/Probabilistic-Programming-and-Bayesian-Methods-for-Hackers"]],
},
{
  id: "association-measures",
  title: "Association Beyond Pearson",
  category: "Statistics",
  tags: ["correlation", "Spearman", "Kendall", "Cramér's V", "partial correlation", "Simpson's paradox", "mutual information"],
  summary: "Pearson's r fits one case: two numeric columns with a straight-line relationship. This page covers what to use for ranks, curves, categories and relationships that a third variable explains.",
  when: ["Numeric and steadily rising or falling, or outliers present → Spearman or Kendall.", "Two categorical columns → Cramér's V with a chi-squared test.", "A yes/no column with a numeric one → point-biserial (it's Pearson with 0/1).", "Any shape → mutual information.", "A third variable may explain it → partial correlation, or compare within groups."],
  params: [["Spearman's ρ", "Pearson on ranks."], ["Kendall's τ", "Share of pairs in the same order minus the share in opposite order. Good for small samples and ties."], ["Cramér's V", "0 to 1 for categories. No direction."], ["Partial correlation", "What's left between X and Y after removing what Z explains linearly."]],
  pros: ["Matches the measure to the data.", "Partial correlation and grouping expose relationships that aren't what they seem."],
  cons: ["Values from different measures aren't comparable: ρ = 0.6 and V = 0.6 don't mean the same strength.", "None of them shows causation."],
  gotchas: ["Always plot. Very different patterns can share the same r (Anscombe's quartet).", "Test 50 columns at the 5% level and two or three will look related by luck.", "Restricting the range (only admitted students, only current customers) can hide or even reverse a correlation."],
  basics: [
    "Every measure answers a slightly different question. Pearson: is it a straight line? Spearman: does one go up whenever the other does? Mutual information: does knowing one tell me anything about the other?",
    "A trend can also reverse when you split the data into groups. That's Simpson's paradox, and it's the reason to ask what else could be driving both columns before believing a number.",
  ],
  math: [
    R`$$ \rho = 1-\frac{6\sum d_i^2}{n(n^2-1)} \quad\text{(Spearman, no ties; } d_i = \text{difference in ranks)} $$`,
    R`Ranks $(1,2,3,4)$ against $(1,2,4,3)$: $\sum d^2 = 2$, so $\rho = 1-12/60 = 0.8$.`,
    R`$$ \tau = \frac{\text{concordant}-\text{discordant}}{n(n-1)/2} $$`,
    R`Same data: 5 of the 6 pairs agree and 1 doesn't, so $\tau = 4/6 = 0.667$.`,
    R`$$ V = \sqrt{\frac{\chi^2/n}{\min(r-1,\ c-1)}} $$`,
    R`$r$ and $c$ are the numbers of rows and columns in the table.`,
    R`$$ r_{xy\cdot z} = \frac{r_{xy}-r_{xz}r_{yz}}{\sqrt{(1-r_{xz}^2)(1-r_{yz}^2)}} $$`,
    R`If $r_{xy}=0.48$, $r_{xz}=0.8$ and $r_{yz}=0.6$, the top is $0.48-0.48=0$: $z$ explains the whole relationship.`,
  ],
  code: R`import numpy as np
import pandas as pd
from scipy import stats
from sklearn.feature_selection import mutual_info_regression

rng = np.random.default_rng(0)
n = 500
x = rng.uniform(-3, 3, n)
shapes = {"line":  x + rng.normal(0, 1, n),
          "curve": np.exp(x) + rng.normal(0, 0.5, n),
          "U":     x**2 + rng.normal(0, 0.5, n)}
print("shape    Pearson  Spearman  mutual info")
for name, y in shapes.items():
    mi = mutual_info_regression(x.reshape(-1, 1), y, random_state=0)[0]
    print(f"{name:6s} {stats.pearsonr(x, y)[0]:9.2f} {stats.spearmanr(x, y)[0]:9.2f} {mi:12.2f}")

# Two categorical columns: Cramér's V
table = pd.DataFrame({"yes": [90, 40], "no": [60, 110]}, index=["contract", "monthly"])
chi2, p, _, _ = stats.chi2_contingency(table, correction=False)
v = np.sqrt(chi2 / table.to_numpy().sum() / (min(table.shape) - 1))
print(f"\nCramér's V = {v:.2f} (p = {p:.1e})")

# A third variable drives both: ice cream sales and sunburn, through temperature
temp = rng.normal(25, 5, n)
ice, burn = 2 * temp + rng.normal(0, 6, n), temp + rng.normal(0, 4, n)
resid = lambda y, z: y - np.polyval(np.polyfit(z, y, 1), z)
print(f"\nice cream vs sunburn: r = {np.corrcoef(ice, burn)[0, 1]:.2f}, "
      f"after removing temperature: {np.corrcoef(resid(ice, temp), resid(burn, temp))[0, 1]:.2f}")

# Simpson's paradox: the overall trend and the trend inside each group point opposite ways
g = np.repeat([0, 1, 2], 100)
a = g * 3 + rng.normal(0, 1, 300)
b = g * 3 - 0.8 * (a - g * 3) + rng.normal(0, 0.5, 300)
inside = [round(float(np.corrcoef(a[g == k], b[g == k])[0, 1]), 2) for k in range(3)]
print(f"overall r = {np.corrcoef(a, b)[0, 1]:.2f}, inside each group: {inside}")`,
  docs: [["SciPy: statistical functions", "https://docs.scipy.org/doc/scipy/reference/stats.html"], ["scikit-learn: mutual information", "https://scikit-learn.org/stable/modules/generated/sklearn.feature_selection.mutual_info_regression.html"]],
  run: [["scikit-learn: Comparison of F-test and mutual information", "https://scikit-learn.org/stable/auto_examples/feature_selection/plot_f_test_vs_mi.html"]],
},
{
  id: "power-analysis",
  title: "Effect Size & Power Analysis",
  category: "Statistics",
  tags: ["power", "sample size", "effect size", "Cohen's d", "type I error", "type II error", "experiment design"],
  summary: "How much data do you need to detect a difference worth caring about? Power analysis answers that before you collect it, and effect sizes say whether a significant result matters.",
  when: ["Planning an experiment, survey or A/B test.", "Judging a 'no significant difference' result: could the study have found one?", "Reporting how large a difference is, not only that it exists."],
  params: [["α", "False positive rate you accept, usually 0.05."], ["Power (1 − β)", "Chance of detecting the effect if it's real, usually 0.80 or 0.90."], ["Effect size", "Smallest difference worth detecting. It drives the answer more than anything else."], ["n", "Sample size per group."]],
  pros: ["Prevents studies that never had a chance of answering the question.", "Separates 'significant' from 'important'."],
  cons: ["You have to commit to a minimum effect in advance, which is a judgment call."],
  gotchas: ["Don't compute power afterwards from the effect you observed. It's only the p-value in another form. Report the confidence interval instead.", "In an underpowered study, the significant results are the lucky ones, so their effects are exaggerated.", "With millions of rows nearly everything is significant. Look at the size."],
  basics: [
    "Two mistakes are possible: seeing an effect that isn't there (type I) and missing one that is (type II). For a fixed amount of data, reducing one increases the other. Only more data, less noise or a bigger effect improves both.",
    "Cohen's d expresses a difference in standard deviations. The labels 0.2 small, 0.5 medium and 0.8 large are rough conventions; what counts as large depends on the field.",
  ],
  math: [
    R`$$ d = \frac{\bar x_1-\bar x_2}{s_{\text{pooled}}}, \qquad s_{\text{pooled}} = \sqrt{\frac{(n_1-1)s_1^2+(n_2-1)s_2^2}{n_1+n_2-2}} $$`,
    "## Sample size per group, two-sided test",
    R`$$ n \approx \frac{2\,(z_{1-\alpha/2}+z_{1-\beta})^2}{d^2} = \frac{2\,(1.96+0.84)^2}{d^2} \approx \frac{16}{d^2} $$`,
    R`For $d = 0.5$: 63 per group with this formula (64 once the t-distribution is used). For $d = 0.2$: 392. Halving the effect needs four times the data.`,
  ],
  code: R`import numpy as np
from scipy import stats
from statsmodels.stats.power import TTestIndPower

power = TTestIndPower()
print("people per group for 80% power at the 5% level")
for d in (0.2, 0.5, 0.8):
    print(f"  d = {d}: {int(np.ceil(power.solve_power(effect_size=d, alpha=0.05, power=0.8)))}")
print(f"power with only 20 per group at d = 0.5: {power.power(effect_size=0.5, nobs1=20, alpha=0.05):.2f}\n")

# What an underpowered study does to the results you'd publish (true d = 0.5, n = 20)
rng = np.random.default_rng(0)
found = []
for _ in range(5000):
    a, b = rng.normal(0.5, 1, 20), rng.normal(0, 1, 20)
    if stats.ttest_ind(a, b).pvalue < 0.05:
        found.append((a.mean() - b.mean()) / np.sqrt((a.var(ddof=1) + b.var(ddof=1)) / 2))
print(f"significant in {len(found) / 5000:.0%} of studies; those report an average d of {np.mean(found):.2f}, not 0.50")`,
  docs: [["statsmodels: power and sample size", "https://www.statsmodels.org/stable/stats.html#power-and-sample-size-calculations"]],
},
{
  id: "sampling-bias",
  title: "Sampling & Selection Bias",
  category: "Statistics",
  tags: ["sampling", "bias", "stratified", "survivorship", "representative", "weighting", "surveys"],
  summary: "A model or an average describes the data you collected, which may not be the population you care about. How the rows got into your dataset matters more than how many there are.",
  when: ["Before trusting any dataset you didn't design.", "Surveys, app logs, medical records, scraped data.", "A model that worked in testing and fails on real users."],
  params: [["Simple random", "Every member has the same chance."], ["Stratified", "Sample inside each group so small ones are represented."], ["Cluster", "Sample whole units (schools, stores). Cheaper, less precise."], ["Weights", "Give each row weight population share ÷ sample share to correct known imbalances."]],
  pros: ["A small random sample beats a huge biased one.", "Weighting corrects differences you can measure."],
  cons: ["Weighting can't fix groups that are missing altogether, or causes you didn't measure."],
  gotchas: ["Survivorship: studying only current customers or successful companies hides what made the others leave or fail.", "More data doesn't reduce bias. It gives you a narrow interval around the wrong number.", "Rows from the same person or place aren't independent. Split by group (GroupKFold) and expect a smaller effective sample."],
  basics: [
    "An estimate can be wrong in two ways. Variance is random scatter, and more data reduces it. Bias is being consistently off, and more data doesn't touch it.",
    "So the first question about any dataset is who had a chance to be in it and who didn't.",
  ],
  math: [
    R`$$ \text{MSE} = \text{bias}^2+\text{variance} \qquad \bar y_w = \frac{\sum w_iy_i}{\sum w_i}, \quad w_g = \frac{\text{population share of } g}{\text{sample share of } g} $$`,
    "## By hand",
    "A population is half young and half old; satisfaction is 80% for the young and 40% for the old, so the truth is 60%. An app survey reaches 90% young people:",
    R`$$ \text{raw: } 0.9\times80+0.1\times40 = 76\% \qquad w_{\text{young}} = \tfrac{0.5}{0.9} = 0.556,\quad w_{\text{old}} = \tfrac{0.5}{0.1} = 5 $$`,
    R`Weighted: $0.9\times0.556\times80+0.1\times5\times40 = 60\%$.`,
    "## The cost of weighting",
    R`$$ n_{\text{eff}} = \frac{(\sum w_i)^2}{\sum w_i^2} $$`,
    R`For 1,000 answers with these weights, $n_{\text{eff}} = 1000^2/(900\times0.309+100\times25) = 360$.`,
  ],
  code: R`import numpy as np
import pandas as pd

rng = np.random.default_rng(0)
N = 1_000_000                                                  # the population
young = rng.random(N) < 0.5
satisfied = rng.random(N) < np.where(young, 0.80, 0.40)
print(f"truth: {satisfied.mean():.3f}")

def report(name, idx, weights=None):
    print(f"{name:32s} n = {len(idx):7,d}  estimate = {np.average(satisfied[idx], weights=weights):.3f}")

report("random sample", rng.choice(N, 1_000, replace=False))

# An app survey: young people are nine times as likely to answer
answers = rng.random(N) < np.where(young, 0.36, 0.04)
big = np.flatnonzero(answers)
report("app survey (huge, biased)", big)

# Reweight to the known population shares
df = pd.DataFrame({"young": young[big]})
w = df["young"].map(0.5 / df["young"].value_counts(normalize=True))
report("app survey, reweighted", big, w)
print(f"effective sample size: {w.sum() ** 2 / (w ** 2).sum():,.0f} of {len(big):,}")`,
  docs: [["scikit-learn: cross-validation for grouped data", "https://scikit-learn.org/stable/modules/cross_validation.html"], ["Catalogue of Bias", "https://catalogofbias.org/"]],
},

// ───────────────────────── Experiments & Reproducibility ─────────────────────────
{
  id: "randomness",
  title: "Randomness, Seeds & Run-to-Run Variation",
  category: "Experiments & Reproducibility",
  tags: ["random seed", "random_state", "RNG", "variance", "nondeterminism", "Monte Carlo", "reproducibility"],
  summary: "Splits, initial weights, shuffling, dropout and bootstraps all use random numbers. Seeds make a run repeatable; repeating with several seeds tells you whether a result is real.",
  when: ["Any time you report a score or compare two models.", "Debugging: fix the seed so the bug repeats.", "Simulation, bootstrap and Monte Carlo estimates."],
  params: [["np.random.default_rng(seed)", "Its own generator. Prefer it to the global np.random.seed()."], ["random_state=", "scikit-learn's seed, needed on the splitter and on the model."], ["torch.manual_seed / keras.utils.set_random_seed", "The Keras call seeds Python, NumPy and the backend."], ["torch.use_deterministic_algorithms(True)", "Raises an error on operations with no deterministic version. Slower."]],
  pros: ["A fixed seed makes results checkable.", "Several seeds show how much of a difference is luck."],
  cons: ["Repeating over seeds multiplies the compute.", "Exact GPU reproducibility across hardware or library versions generally isn't possible."],
  gotchas: ["Never pick the best seed and report it. That's tuning on noise.", "One seed for everything ties the parts together: a new line that draws a random number changes everything after it. Give each part its own generator (rng.spawn).", "random_state=None gives a different answer on every run.", "Parallel workers with the same seed can produce identical 'random' streams."],
  basics: [
    "Computers use pseudorandom generators: a fixed recipe that turns a starting number (the seed) into a sequence that passes for random. Same seed, same recipe, same sequence.",
    "A test score has several sources of luck: which rows landed in the test set, how the model was initialized, and the order of the batches. If two models differ by less than the spread across seeds and splits, you haven't shown that one is better.",
  ],
  math: [
    "## Spread and standard error",
    R`$$ \bar s = \frac1K\sum s_k, \qquad \text{sd} = \sqrt{\frac{\sum(s_k-\bar s)^2}{K-1}}, \qquad \text{se} = \frac{\text{sd}}{\sqrt K} $$`,
    R`Five seeds score 0.81, 0.84, 0.79, 0.83, 0.83: mean 0.820, sd 0.020, se 0.009. A rival at 0.83 from a single run isn't evidence of anything.`,
    "## How precise is a test score?",
    R`$$ \text{se(accuracy)} \approx \sqrt{\frac{p(1-p)}{n_{\text{test}}}} $$`,
    R`At 90% accuracy on 200 test rows that's 0.021, so the 95% interval is roughly 86% to 94%.`,
    "## Monte Carlo error",
    R`It shrinks as $1/\sqrt N$: one more correct digit costs 100 times as many samples.`,
  ],
  code: R`import numpy as np
from sklearn.datasets import load_breast_cancer
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

X, y = load_breast_cancer(return_X_y=True)

def score(split_seed, model_seed):
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, stratify=y, random_state=split_seed)
    return RandomForestClassifier(50, random_state=model_seed).fit(X_tr, y_tr).score(X_te, y_te)

print("same seeds, twice:   ", score(0, 0) == score(0, 0))
by_model = [score(0, s) for s in range(15)]
by_split = [score(s, 0) for s in range(15)]
for name, v in [("model seed varies", by_model), ("split seed varies", by_split)]:
    print(f"{name}: mean {np.mean(v):.3f}, sd {np.std(v, ddof=1):.3f}, range {min(v):.3f} to {max(v):.3f}")

# Independent streams for the parts of a program
data_rng, init_rng = np.random.default_rng(42).spawn(2)
print("data:", data_rng.integers(0, 100, 4), " init:", init_rng.integers(0, 100, 4))

# Monte Carlo: the error in an estimate of pi falls with the square root of N
rng = np.random.default_rng(0)
for n in (100, 10_000, 1_000_000):
    est = [4 * np.mean((rng.random((n, 2)) ** 2).sum(1) <= 1) for _ in range(20)]
    print(f"N = {n:>9,}: typical error {np.std(est):.4f}")`,
  docs: [["NumPy: random Generator", "https://numpy.org/doc/stable/reference/random/generator.html"], ["scikit-learn: controlling randomness", "https://scikit-learn.org/stable/common_pitfalls.html#controlling-randomness"], ["PyTorch: reproducibility", "https://docs.pytorch.org/docs/stable/notes/randomness.html"]],
},
{
  id: "ablation",
  title: "Ablation Studies",
  category: "Experiments & Reproducibility",
  tags: ["ablation", "experiments", "component analysis", "feature groups", "model development", "research"],
  summary: "Remove one part of your system at a time and measure what you lose. It shows which features, layers or steps do the work and which are just complexity.",
  when: ["You added several things and the score went up: which one did it?", "Before shipping, to drop parts that don't pay for themselves.", "Any paper or report claiming that a component helps."],
  params: [["Leave one out", "Full system minus one part. Measures what's lost in context."], ["Add one in", "Baseline plus one part. Shows what each does alone."], ["Repeats", "Same folds and several seeds for every variant, so differences are paired."], ["Groups", "Remove correlated features together; one at a time they cover for each other."]],
  pros: ["Direct evidence about each part, for any kind of system.", "Often ends in a simpler model with the same score."],
  cons: ["One training run per variant and seed.", "Pairs of parts that only work together need extra runs."],
  gotchas: ["Retune the important settings for each variant. Otherwise the full system wins because it was the one you tuned.", "Remove the part properly: retrain without it. Zeroing it in a trained model answers a different question.", "Run ablations on validation data and leave the test set alone.", "A tiny loss when a part is removed can mean another part duplicates it."],
  basics: [
    "The name comes from neuroscience, where researchers removed tissue to learn what it did. Here you retrain without a component and compare.",
    "Ablation retrains the model; permutation importance doesn't. Ablation asks 'could I have built this without it?', permutation asks 'does this trained model rely on it?'. The answers differ when features overlap.",
  ],
  math: [
    R`$$ \Delta_j = \frac1K\sum_{k=1}^{K}\left(s_k^{\text{full}}-s_k^{\text{without }j}\right) $$`,
    R`$k$ runs over the same folds and seeds for both versions. Pairing removes the luck they share.`,
    "## By hand",
    R`Full: 0.90, 0.86, 0.92. Without part A: 0.88, 0.83, 0.91. Each version varies by several points between folds, but the paired differences are 0.02, 0.03, 0.01: mean 0.02, sd 0.01.`,
    "## Interactions",
    R`$$ \text{interaction} = s_{AB}-s_A-s_B+s_{\varnothing} $$`,
    "Positive means A and B help each other more than the sum of what they do alone.",
  ],
  code: R`import numpy as np
import pandas as pd
from sklearn.compose import make_column_transformer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import RepeatedStratifiedKFold, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

# Simulated churn: usage and plan matter, tickets repeat part of usage, the zodiac sign is noise
rng = np.random.default_rng(0)
n = 1500
usage = rng.normal(0, 1, n)
df = pd.DataFrame({"usage": usage, "tickets": -usage + rng.normal(0, 0.7, n),
                   "plan": rng.choice(["basic", "plus", "pro"], n), "zodiac": rng.integers(0, 12, n).astype(str)})
logit = -1.2 * usage + df["plan"].map({"basic": 1.0, "plus": 0.0, "pro": -1.0})
y = (rng.random(n) < 1 / (1 + np.exp(-logit))).astype(int)

groups = {"usage": ["usage"], "tickets": ["tickets"], "plan": ["plan"], "zodiac": ["zodiac"]}
cv = RepeatedStratifiedKFold(n_splits=5, n_repeats=4, random_state=0)       # identical folds for every variant

def scores(cols):
    num = [c for c in cols if c in ("usage", "tickets")]
    cat = [c for c in cols if c not in num]
    prep = make_column_transformer((StandardScaler(), num), (OneHotEncoder(handle_unknown="ignore"), cat))
    return cross_val_score(make_pipeline(prep, LogisticRegression()), df[cols], y, cv=cv, scoring="roc_auc")

full = scores(list(df.columns))
print(f"{'full model':28s} AUC {full.mean():.3f}")
for drop in [["usage"], ["tickets"], ["usage", "tickets"], ["plan"], ["zodiac"]]:
    s = scores([c for c in df.columns if c not in drop])
    diff = full - s
    print(f"{'without ' + ' + '.join(drop):28s} AUC {s.mean():.3f}   lost {diff.mean():+.3f} (sd over folds {diff.std(ddof=1):.3f})")`,
  docs: [["scikit-learn: cross-validation", "https://scikit-learn.org/stable/modules/cross_validation.html"]],
  run: [["scikit-learn: Statistical comparison of models using grid search", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_grid_search_stats.html"]],
},
{
  id: "model-comparison",
  title: "Is Model B Really Better?",
  category: "Experiments & Reproducibility",
  tags: ["model comparison", "paired test", "bootstrap", "McNemar", "significance", "benchmark"],
  summary: "Two scores always differ a little. A paired comparison on the same test cases tells you whether the gap would survive another sample.",
  when: ["Choosing between two models with similar scores.", "Claiming an improvement in a report.", "Deciding whether a better score is worth a slower or more complex model."],
  params: [["Paired bootstrap", "Resample test rows and recompute the difference. Works for any metric."], ["McNemar's test", "Uses only the cases where exactly one model is right."], ["Corrected resampled t-test", "For cross-validation scores, whose folds share training data."], ["Practical margin", "Decide the smallest gain worth having before you look."]],
  pros: ["Pairing removes the noise that both models share.", "An interval on the difference is easy to explain."],
  cons: ["The bootstrap on one test set ignores variation from retraining. Repeat with several seeds too."],
  gotchas: ["Two overlapping confidence intervals don't mean 'no difference'. Compute the interval of the difference.", "A plain t-test on cross-validation folds is overconfident: folds share training rows.", "Trying 20 models and testing the winner on the same data overstates its lead."],
  basics: [
    "Some test cases are easy and both models get them right. Some are hopeless. Only the cases where they disagree say which is better, and that's what a paired test looks at.",
    "Then ask the second question: is the gain big enough to matter? Half a point of accuracy may not justify ten times the running cost.",
  ],
  math: [
    "## McNemar's test",
    R`$b$ is the number of cases only A gets right, $c$ the number only B gets right. If the models are equally good, each disagreement is a coin flip:`,
    R`$$ \chi^2 = \frac{(|b-c|-1)^2}{b+c} $$`,
    R`With $b = 10$ and $c = 25$: $14^2/35 = 5.6$, $p = 0.018$.`,
    "## Corrected t-test for cross-validation",
    R`$$ t = \frac{\bar d}{\sqrt{\left(\dfrac1K+\dfrac{n_{\text{test}}}{n_{\text{train}}}\right)s_d^2}} $$`,
    R`The extra $n_{\text{test}}/n_{\text{train}}$ makes up for overlapping training sets. For 10 repeats of 10-fold it's $1/100+1/9 = 0.121$ in place of $0.01$, so $t$ shrinks about 3.5 times.`,
  ],
  code: R`import numpy as np
from scipy import stats
from sklearn.datasets import make_classification
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import train_test_split

X, y = make_classification(3000, n_features=20, n_informative=8, flip_y=0.08, class_sep=0.8, random_state=3)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, stratify=y, random_state=0)
pa = LogisticRegression(max_iter=1000).fit(X_tr, y_tr).predict_proba(X_te)[:, 1]
pb = HistGradientBoostingClassifier(random_state=0).fit(X_tr, y_tr).predict_proba(X_te)[:, 1]
print(f"AUC  A (logistic) {roc_auc_score(y_te, pa):.3f}   B (boosting) {roc_auc_score(y_te, pb):.3f}")

# Paired bootstrap: the same resampled rows for both models
rng = np.random.default_rng(0)
diffs = []
for _ in range(1000):
    i = rng.integers(0, len(y_te), len(y_te))
    diffs.append(roc_auc_score(y_te[i], pb[i]) - roc_auc_score(y_te[i], pa[i]))
lo, hi = np.percentile(diffs, [2.5, 97.5])
print(f"B - A = {np.mean(diffs):.3f}, 95% interval {lo:.3f} to {hi:.3f}")

# McNemar on the yes/no decisions
right_a, right_b = (pa > 0.5) == y_te, (pb > 0.5) == y_te
b, c = int((right_a & ~right_b).sum()), int((~right_a & right_b).sum())
print(f"only A right: {b}, only B right: {c}, exact p = {stats.binomtest(b, b + c, 0.5).pvalue:.1e}")`,
  docs: [["SciPy: binomtest", "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.binomtest.html"], ["scikit-learn: statistical comparison of models", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_grid_search_stats.html"]],
  run: [["scikit-learn: Statistical comparison of models using grid search", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_grid_search_stats.html"]],
},

// ───────────────────────── ML workflow ─────────────────────────
{
  id: "bias-variance",
  title: "Bias, Variance & Overfitting",
  category: "ML Workflow",
  tags: ["bias-variance", "overfitting", "underfitting", "learning curve", "model complexity", "generalization"],
  summary: "A model can be too simple to catch the pattern or so flexible that it learns the noise. Comparing training and validation scores tells you which, and that decides what to do next.",
  when: ["The score is disappointing and you need to know what to try.", "Choosing model complexity.", "Deciding whether more data is worth collecting."],
  params: [["High bias (underfitting)", "Training and validation both poor. Richer features, more flexible model, less regularization."], ["High variance (overfitting)", "Training good, validation much worse. More data, simpler model, more regularization, averaging."], ["Learning curve", "Score against training size. Curves that have met and flattened mean more rows won't help."], ["Validation curve", "Score against one complexity setting."]],
  pros: ["Turns 'the model is bad' into a specific next step."],
  cons: ["You can't measure the two parts separately on real data, only see their signs."],
  gotchas: ["A perfect training score isn't a problem in itself: random forests and big neural networks often have one and still generalize. Judge by validation.", "Some error is noise that no model can remove. Estimate it from human agreement or repeated measurements before chasing the last few points."],
  basics: [
    "Imagine retraining on many different samples. Bias is how far the average of those models is from the truth. Variance is how much they differ from each other. Simple models have more of the first, flexible ones more of the second.",
    "The classic picture is a U: error falls as the model gets more flexible, then rises. Very large networks can break this pattern, with error falling again past the point where they fit the training data exactly (double descent).",
  ],
  math: [
    R`$$ \mathbb{E}\left[(y-\hat f(x))^2\right] = \underbrace{\left(\mathbb{E}[\hat f(x)]-f(x)\right)^2}_{\text{bias}^2}+\underbrace{\operatorname{Var}[\hat f(x)]}_{\text{variance}}+\underbrace{\sigma^2}_{\text{noise}} $$`,
    "The average is over training sets.",
    "## By hand",
    R`The truth at some point is 10. Trained on four samples, a model predicts 7, 8, 7, 8: bias $= 7.5-10 = -2.5$, variance $0.25$, error from the model $6.25+0.25 = 6.5$.`,
    R`A more flexible one predicts 7, 13, 9, 11: bias $0$, variance $5$, error $5$. It's better here although any single prediction looks wilder, and averaging its four versions would give 10 exactly.`,
  ],
  run: [["scikit-learn: Underfitting vs. Overfitting", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_underfitting_overfitting.html"], ["scikit-learn: Plotting Learning Curves and Checking Models' Scalability", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_learning_curve.html"], ["scikit-learn: Single estimator versus bagging: bias-variance decomposition", "https://scikit-learn.org/stable/auto_examples/ensemble/plot_bias_variance.html"], ["TensorFlow: Overfit and underfit", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/keras/overfit_and_underfit.ipynb"]],
  code: R`import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import learning_curve
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler

rng = np.random.default_rng(0)
truth = lambda x: np.sin(1.5 * np.pi * x)
grid = np.linspace(0.05, 0.95, 50)
poly = lambda d: make_pipeline(PolynomialFeatures(d), StandardScaler(), LinearRegression())

print("degree   bias^2  variance  + noise = expected error")
for degree in (1, 4, 12):
    preds = []
    for _ in range(300):                                   # 300 different training sets of 30 points
        x = rng.uniform(0, 1, 30)
        preds.append(poly(degree).fit(x[:, None], truth(x) + rng.normal(0, 0.3, 30)).predict(grid[:, None]))
    preds = np.array(preds)
    bias2, var = np.mean((preds.mean(0) - truth(grid)) ** 2), preds.var(0).mean()
    print(f"{degree:4d} {bias2:10.3f} {var:9.3f} {0.09:9.3f} {bias2 + var + 0.09:9.3f}")

# Learning curve: would more data help?
x = rng.uniform(0, 1, 400)
y = truth(x) + rng.normal(0, 0.3, 400)
for degree in (1, 12):
    sizes, tr, va = learning_curve(poly(degree), x[:, None], y, train_sizes=[30, 100, 320], cv=5,
                                   scoring="neg_root_mean_squared_error")
    print(f"degree {degree}: " + ", ".join(f"n={n}: train {-a:.2f} / val {-b:.2f}"
                                           for n, a, b in zip(sizes, tr.mean(1), va.mean(1))))`,
  docs: [["scikit-learn: validation and learning curves", "https://scikit-learn.org/stable/modules/learning_curve.html"]],
},
{
  id: "metric-guide",
  title: "Choosing a Performance Metric",
  category: "Evaluation & Tuning",
  tags: ["metrics", "performance", "log loss", "PR AUC", "MCC", "NDCG", "ranking", "MAPE", "pinball loss", "evaluation"],
  summary: "One page for finding the right metric by task: classification, regression, ranking, forecasting, clustering and text. The metric is the definition of 'better', so choose it before the model.",
  when: ["Balanced classes, equal costs → accuracy.", "Rare positives → precision, recall, PR AUC, recall at a fixed precision.", "Probabilities will be used → log loss, Brier score, calibration curve.", "Numbers → MAE (typical miss), RMSE (big misses hurt), pinball loss (quantiles).", "Search and recommendations → NDCG@k, recall@k, MRR.", "Forecasts across many series → MASE.", "Clusters → silhouette without labels, adjusted Rand index with them."],
  params: [["macro average", "Mean over classes; small classes count as much as big ones."], ["micro average", "Pool all decisions. For single-label problems it equals accuracy."], ["weighted average", "Mean weighted by class size."], ["MCC", "One number from all four confusion-matrix cells, −1 to 1. Holds up under imbalance."], ["Guardrails", "Track latency, cost and subgroup scores next to the main metric."]],
  pros: ["The right metric makes model choice almost automatic."],
  cons: ["Any single number hides something. Look at the errors as well."],
  gotchas: ["ROC AUC can look excellent on rare events while most alerts are false. Check precision.", "MAPE breaks when true values are near zero, and it favors forecasts that are too low.", "Compare with a trivial baseline (majority class, last value). Without one a score has no meaning.", "The metric you optimize will improve, sometimes at the expense of the thing you wanted."],
  basics: [
    "Work backwards from the decision. What happens after a prediction, what does each kind of mistake cost, and does the user see a label, a probability or a ranked list?",
    "Pick one main metric to decide by, a few guardrails that mustn't get worse, and a baseline to beat.",
  ],
  math: [
    R`$$ \text{log loss} = -\frac1n\sum\ln p(\text{true class}) \qquad \text{MCC} = \frac{TP\cdot TN-FP\cdot FN}{\sqrt{(TP{+}FP)(TP{+}FN)(TN{+}FP)(TN{+}FN)}} $$`,
    R`Giving the true class 0.9 costs $0.105$; giving it 0.01 costs $4.6$. One confident mistake outweighs many good answers.`,
    "## Ranking: NDCG",
    R`$$ \text{DCG@}k = \sum_{i=1}^{k}\frac{\text{rel}_i}{\log_2(i+1)}, \qquad \text{NDCG} = \frac{\text{DCG}}{\text{DCG of the ideal order}} $$`,
    R`Relevances in the order shown 3, 0, 2: DCG $= 3+0+2/2 = 4.0$. Ideal order 3, 2, 0: $3+2/1.585 = 4.26$. NDCG $= 0.94$.`,
    "## Quantile forecasts: pinball loss",
    R`$$ L_q(y,\hat y) = \max\left(q(y-\hat y),\ (q-1)(y-\hat y)\right) $$`,
    R`For $q = 0.9$, being 10 too low costs 9 and being 10 too high costs 1, which pushes the forecast up to the 90th percentile.`,
  ],
  run: [["scikit-learn: Demonstration of multi-metric evaluation on cross_val_score and GridSearchCV", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_multi_metric_evaluation.html"], ["scikit-learn: Precision-Recall", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_precision_recall.html"]],
  code: R`import numpy as np
from sklearn import metrics as m
from sklearn.datasets import make_classification
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

# Rare positives (about 3%): the same model looks great or poor depending on the metric
X, y = make_classification(20_000, weights=[0.97], n_informative=5, class_sep=0.8, flip_y=0.01, random_state=0)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, stratify=y, random_state=0)
models = {"always 'no'": DummyClassifier(strategy="prior"), "logistic": LogisticRegression(max_iter=1000)}
print(f"{'':12s} accuracy  ROC AUC  PR AUC  recall    MCC  log loss")
for name, model in models.items():
    p = model.fit(X_tr, y_tr).predict_proba(X_te)[:, 1]
    yes = (p > 0.5).astype(int)
    print(f"{name:12s} {m.accuracy_score(y_te, yes):8.3f} {m.roc_auc_score(y_te, p):8.3f} "
          f"{m.average_precision_score(y_te, p):7.3f} {m.recall_score(y_te, yes):7.3f} "
          f"{m.matthews_corrcoef(y_te, yes):6.3f} {m.log_loss(y_te, p):9.3f}")

# Regression: one big miss
true, pred = np.array([10, 12, 11, 50.0]), np.array([11, 11, 12, 30.0])
print(f"\nMAE {m.mean_absolute_error(true, pred):.2f}  RMSE {m.root_mean_squared_error(true, pred):.2f}  "
      f"pinball(0.9) {m.mean_pinball_loss(true, pred, alpha=0.9):.2f}")

# Ranking: relevances 3, 0, 2 shown in that order
print(f"NDCG {m.ndcg_score([[3, 0, 2]], [[3, 2, 1]]):.3f}")`,
  docs: [["scikit-learn: metrics and scoring", "https://scikit-learn.org/stable/modules/model_evaluation.html"]],
},

// ───────────────────────── Regression & classification ─────────────────────────
{
  id: "gaussian-process",
  title: "Gaussian Process Regression",
  category: "Regression",
  tags: ["Gaussian process", "GP", "kernel", "uncertainty", "Bayesian optimization", "surrogate model"],
  summary: "Fits a smooth curve through the data and says how unsure it is everywhere else. Good for small, expensive datasets, and the engine behind Bayesian optimization.",
  when: ["Up to a few thousand rows.", "You need trustworthy uncertainty, not just a prediction.", "Each data point is expensive: lab experiments, simulations, hyperparameter tuning."],
  params: [["kernel", "What 'similar' means. RBF is very smooth, Matérn rougher, add WhiteKernel for noise."], ["length_scale", "How far apart points can be and still inform each other. Learned from the data."], ["alpha / WhiteKernel", "Noise level. Without it the curve passes through every point."], ["n_restarts_optimizer", "Retries the kernel fit from new starting values."]],
  pros: ["Uncertainty grows where there's no data.", "Works with very little data."],
  cons: ["Training time grows with the cube of the number of rows.", "Struggles with many features."],
  gotchas: ["Scale the inputs, and use normalize_y=True: the model otherwise falls back to 0 far from the data.", "The intervals are only as good as the kernel. Check coverage on held-out points."],
  basics: [
    "Instead of a formula with coefficients, assume nearby inputs have similar outputs and let a kernel say how similar. Any set of points then has a joint normal distribution, and conditioning on the ones you've seen gives a mean and a variance for the ones you haven't.",
    "Close to data the variance is small; far away it returns to the prior. Bayesian optimization uses this to choose where to try next: somewhere promising, or somewhere unknown.",
  ],
  math: [
    R`$$ \mu_* = k_*^\top(K+\sigma_n^2I)^{-1}y \qquad \sigma_*^2 = k_{**}-k_*^\top(K+\sigma_n^2I)^{-1}k_* $$`,
    R`$K$ holds the kernel between training points, $k_*$ between the new point and each training point, and $k_{**}$ is the new point with itself.`,
    "## By hand with one training point",
    R`RBF kernel with length 1, no noise, and one observation $y = 2$ at $x = 0$. At $x_* = 1$, $k_* = e^{-1/2} = 0.607$:`,
    R`$$ \mu_* = 0.607\times2 = 1.21 \qquad \sigma_*^2 = 1-0.607^2 = 0.632 $$`,
    R`At $x_* = 3$, $k_* = 0.011$: the prediction falls back to $0.02$ with variance close to 1.`,
  ],
  run: [["scikit-learn: Gaussian Processes regression: basic introductory example", "https://scikit-learn.org/stable/auto_examples/gaussian_process/plot_gpr_noisy_targets.html"], ["scikit-learn: Forecasting of CO2 level on Mona Loa dataset using Gaussian process regression (GPR)", "https://scikit-learn.org/stable/auto_examples/gaussian_process/plot_gpr_co2.html"]],
  code: R`import warnings
import numpy as np
from sklearn.gaussian_process import GaussianProcessRegressor
from sklearn.gaussian_process.kernels import RBF, ConstantKernel, WhiteKernel

rng = np.random.default_rng(1)
f = lambda x: np.sin(x) + 0.1 * x
X = np.sort(rng.uniform(0, 7, 25))[:, None]
y = f(X.ravel()) + rng.normal(0, 0.15, 25)

kernel = ConstantKernel(1.0) * RBF(1.0) + WhiteKernel(0.05)
gp = GaussianProcessRegressor(kernel, normalize_y=True, n_restarts_optimizer=3, random_state=0).fit(X, y)
print("learned kernel:", gp.kernel_)

for x in (2.0, 5.0, 8.0, 12.0):                      # the last two are outside the data
    mean, sd = gp.predict([[x]], return_std=True)
    print(f"x = {x:4.1f}: predicted {mean[0]:5.2f} ± {1.96 * sd[0]:.2f}   truth {f(x):5.2f}")

# Bayesian optimization: find the maximum of an expensive function in 8 extra tries
expensive = lambda x: np.exp(-(x - 6.2) ** 2) + 0.6 * np.exp(-(x - 2) ** 2 / 2)
grid = np.linspace(0, 10, 400)[:, None]
tried = np.array([[1.0], [4.0], [9.0]])
with warnings.catch_warnings():
    warnings.simplefilter("ignore")                  # the optimizer complains when it has 3 points
    for _ in range(8):
        gp = GaussianProcessRegressor(RBF(1.0, (0.3, 3.0)), alpha=1e-6, normalize_y=True).fit(tried, expensive(tried).ravel())
        mean, sd = gp.predict(grid, return_std=True)
        tried = np.vstack([tried, grid[np.argmax(mean + 2 * sd)]])   # promising or unknown
best = tried[np.argmax(expensive(tried))][0]
print(f"best x found: {best:.2f} (true maximum at 6.20)")`,
  docs: [["scikit-learn: Gaussian processes", "https://scikit-learn.org/stable/modules/gaussian_process.html"], ["Dive into Deep Learning: Gaussian processes", "https://d2l.ai/chapter_gaussian-processes/index.html"]],
},
{
  id: "lda-qda",
  title: "Discriminant Analysis (LDA & QDA)",
  category: "Classification",
  tags: ["LDA", "QDA", "linear discriminant analysis", "Gaussian", "dimensionality reduction", "supervised projection"],
  summary: "Describes each class as a bell-shaped cloud and assigns new points to the likeliest one. LDA also gives a low-dimensional view that separates the classes as well as possible.",
  when: ["Small datasets with roughly bell-shaped features.", "Several classes at once.", "A supervised alternative to PCA for plotting labeled data."],
  params: [["solver / shrinkage", "shrinkage='auto' (solver 'lsqr' or 'eigen') steadies the estimate when features are many and rows few."], ["n_components", "At most number of classes − 1."], ["priors", "Class shares, if the training mix isn't the real one."], ["reg_param (QDA)", "Regularizes each class's covariance."]],
  pros: ["Closed-form, fast, nothing to tune in the basic version.", "Gives probabilities and a projection."],
  cons: ["Assumes normal features; LDA also assumes every class has the same spread.", "Sensitive to outliers."],
  gotchas: ["This LDA isn't the topic model (latent Dirichlet allocation) with the same initials.", "QDA estimates a covariance matrix per class: with 50 features that's 1,275 numbers for each."],
  basics: [
    "Estimate each class's center and spread, then use Bayes' theorem to ask which class most likely produced the point. If all classes share one spread, the boundaries come out straight (LDA). If each has its own, they curve (QDA).",
    "Logistic regression also draws a straight boundary but models it directly. LDA makes stronger assumptions, which helps with little data and hurts when they're wrong.",
  ],
  math: [
    R`$$ \delta_k(x) = x^\top\Sigma^{-1}\mu_k-\tfrac12\mu_k^\top\Sigma^{-1}\mu_k+\ln\pi_k \qquad \hat y = \arg\max_k\delta_k(x) $$`,
    R`$\mu_k$ is a class mean, $\Sigma$ the shared covariance and $\pi_k$ the class share.`,
    "## By hand",
    R`One feature with variance 1, means 0 and 4, equal shares. At $x = 1.5$: $\delta_0 = 0$ and $\delta_1 = 1.5\times4-8 = -2$ (the equal $\ln\pi$ terms cancel), so class 0. The boundary is halfway, at 2.`,
    R`If class 1 made up 90% of cases, the boundary would move to $2-\ln(9)/4 = 1.45$, and the same point would become class 1.`,
    "## As a projection",
    R`$$ w = \arg\max_w\frac{w^\top S_B\,w}{w^\top S_W\,w} $$`,
    R`$S_B$ is the scatter between class means and $S_W$ the scatter within classes: push the means apart while keeping each class tight.`,
  ],
  run: [["scikit-learn: Linear and Quadratic Discriminant Analysis with covariance ellipsoid", "https://scikit-learn.org/stable/auto_examples/classification/plot_lda_qda.html"], ["scikit-learn: Comparison of LDA and PCA 2D projection of Iris dataset", "https://scikit-learn.org/stable/auto_examples/decomposition/plot_pca_vs_lda.html"]],
  code: R`import numpy as np
from sklearn.datasets import load_wine
from sklearn.decomposition import PCA
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis, QuadraticDiscriminantAnalysis
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

X, y = load_wine(return_X_y=True)
for name, model in {"LDA": LinearDiscriminantAnalysis(), "QDA": QuadraticDiscriminantAnalysis(),
                    "logistic": LogisticRegression(max_iter=1000)}.items():
    s = cross_val_score(make_pipeline(StandardScaler(), model), X, y, cv=5)
    print(f"{name:9s} accuracy {s.mean():.3f} ± {s.std():.3f}")

# As a projection to 2D: how well do the classes separate?
for name, proj in {"PCA": PCA(2), "LDA": LinearDiscriminantAnalysis(n_components=2)}.items():
    s = cross_val_score(make_pipeline(StandardScaler(), proj, KNeighborsClassifier(5)), X, y, cv=5)
    print(f"5-NN on 2 {name} components: {s.mean():.3f}")`,
  docs: [["scikit-learn: LDA and QDA", "https://scikit-learn.org/stable/modules/lda_qda.html"]],
},
{
  id: "stacking-voting",
  title: "Voting, Bagging & Stacking",
  category: "Ensembles",
  tags: ["ensemble", "voting", "bagging", "stacking", "blending", "model averaging", "meta-model"],
  summary: "Combine several models so their mistakes partly cancel. Voting averages them, bagging averages copies trained on resamples, and stacking trains a second model to combine them.",
  when: ["You already have several decent models that make different mistakes.", "The last bit of accuracy matters more than simplicity.", "Bagging: a single unstable model such as a deep tree."],
  params: [["voting='soft'", "Averages probabilities; usually better than counting votes."], ["weights", "Trust some models more."], ["final_estimator", "The combining model. Keep it simple: logistic or ridge regression."], ["cv (stacking)", "Folds used to make the first-level predictions, so the second level never sees leaked answers."]],
  pros: ["Often a small gain.", "More stable than any one member."],
  cons: ["Several models to train, ship and explain.", "No gain if they all make the same mistakes."],
  gotchas: ["Diversity matters more than the number of models. Five tuned boosting models are nearly the same model.", "Never train the stacker on in-sample predictions: the most overfitted base model would look best.", "Check whether the gain exceeds run-to-run variation before accepting the cost."],
  basics: [
    "If models make independent mistakes, the majority is right more often than any one of them. Real models share data, so their mistakes overlap, and the benefit depends on how much.",
    "Three ways to combine: bagging reduces variance, boosting reduces bias, and stacking learns which model to trust where.",
  ],
  math: [
    "## Majority vote with independent errors",
    R`$$ P(\text{majority right}) = \sum_{k>n/2}\binom nk p^k(1-p)^{n-k} $$`,
    R`Three models, each 80% accurate: $0.8^3+3\times0.8^2\times0.2 = 0.896$. Eleven: 0.988. If the errors were identical, it would stay at 0.80.`,
    "## Stacking",
    R`$$ \hat y = g\!\left(\hat f_1^{(-i)}(x_i),\ \dots,\ \hat f_M^{(-i)}(x_i)\right) $$`,
    R`$\hat f_m^{(-i)}$ is model $m$ trained on folds that don't contain row $i$.`,
  ],
  run: [["scikit-learn: Combine predictors using stacking", "https://scikit-learn.org/stable/auto_examples/ensemble/plot_stack_predictors.html"], ["scikit-learn: Visualizing the probabilistic predictions of a VotingClassifier", "https://scikit-learn.org/stable/auto_examples/ensemble/plot_voting_decision_regions.html"], ["Ensembles (Géron)", "https://colab.research.google.com/github/ageron/handson-ml3/blob/main/07_ensemble_learning_and_random_forests.ipynb"]],
  code: R`import numpy as np
from sklearn.datasets import make_classification
from sklearn.ensemble import BaggingClassifier, StackingClassifier, VotingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

X, y = make_classification(1500, n_features=15, n_informative=8, n_classes=2, flip_y=0.05, random_state=2)
base = [("logistic", make_pipeline(StandardScaler(), LogisticRegression())),
        ("knn", make_pipeline(StandardScaler(), KNeighborsClassifier(15))),
        ("bayes", GaussianNB()),
        ("tree", DecisionTreeClassifier(max_depth=6, random_state=0))]
models = dict(base) | {
    "bagged trees": BaggingClassifier(DecisionTreeClassifier(random_state=0), 50, random_state=0),
    "soft voting": VotingClassifier(base, voting="soft"),
    "stacking": StackingClassifier(base, final_estimator=LogisticRegression(), cv=5),
}
for name, model in models.items():
    s = cross_val_score(model, X, y, cv=5)
    print(f"{name:13s} {s.mean():.3f} ± {s.std():.3f}")`,
  docs: [["scikit-learn: ensembles", "https://scikit-learn.org/stable/modules/ensemble.html"]],
},

// ───────────────────────── Clustering, text, explainability ─────────────────────────
{
  id: "som",
  title: "Self-Organizing Map (Kohonen Map)",
  category: "Clustering",
  tags: ["SOM", "self-organizing map", "Kohonen", "neural network", "visualization", "unsupervised", "MiniSom", "U-matrix"],
  summary: "A grid of cells that learns to cover your data, with similar records landing in neighboring cells. It gives a 2D map of high-dimensional data that you can color by any variable.",
  when: ["Exploring high-dimensional data as a map (customers, sensors, survey answers).", "Clustering when you want to see how the clusters relate.", "Flagging unusual rows: those far from every cell."],
  params: [["Grid size", "A common starting point is about 5·√n cells in total."], ["sigma", "Neighborhood radius. Start near half the grid's width and shrink it."], ["learning rate", "Step size, starting around 0.5 and shrinking."], ["iterations", "At least several hundred per cell is a usual starting point."]],
  pros: ["Keeps neighborhoods, so the map is readable.", "New data can be placed on the existing map."],
  cons: ["Several settings and no single objective to optimize.", "Not in scikit-learn; use the MiniSom package or the code below."],
  gotchas: ["Scale the features first: it's distance-based.", "Report both the quantization error (fit) and the topographic error (whether neighbors stayed neighbors). A good value of one can hide a bad value of the other.", "The map's orientation is arbitrary and changes with the seed.", "For a plot only, t-SNE or UMAP usually shows finer structure. A SOM's advantage is a fixed grid you can reuse and label."],
  basics: [
    "Each cell of the grid holds a prototype, a made-up record. Show it a real record, find the closest prototype (the best matching unit), and move that cell and its grid neighbors a little toward the record. Repeat thousands of times while the neighborhood shrinks.",
    "Because neighbors move together, nearby cells end up with similar prototypes and the grid unfolds over the data like a net. If only the winner moved, this would be an online version of k-means.",
  ],
  math: [
    R`$$ c = \arg\min_j\lVert x-w_j\rVert \qquad w_j \leftarrow w_j+\eta(t)\,h_{cj}(t)\,(x-w_j) $$`,
    R`$$ h_{cj}(t) = \exp\!\left(-\frac{\lVert r_c-r_j\rVert^2}{2\sigma(t)^2}\right) $$`,
    R`$w_j$ is a cell's prototype and $r_j$ its position on the grid. $\eta$ and $\sigma$ both shrink over time.`,
    "## By hand: one step",
    R`Three cells in a row with prototypes 0, 5 and 9; $\eta = 0.5$, $\sigma = 1$; a record $x = 6$ arrives. The winner is the middle cell (distance 1).`,
    R`Middle: $h = 1$, so $5+0.5\times1\times(6-5) = 5.5$. Its neighbors have $h = e^{-1/2} = 0.607$: $0+0.303\times6 = 1.82$ and $9+0.303\times(6-9) = 8.09$. All three move toward 6, the winner's pull felt by its neighbors.`,
    "## Quality",
    R`$$ \text{quantization error} = \frac1n\sum_i\lVert x_i-w_{c(i)}\rVert $$`,
    "Topographic error is the share of records whose best and second-best cells aren't next to each other.",
  ],
  run: [["MiniSom: basic usage", "https://colab.research.google.com/github/JustGlowing/minisom/blob/master/examples/BasicUsage.ipynb"], ["MiniSom: clustering", "https://colab.research.google.com/github/JustGlowing/minisom/blob/master/examples/Clustering.ipynb"], ["MiniSom: outlier detection", "https://colab.research.google.com/github/JustGlowing/minisom/blob/master/examples/OutliersDetection.ipynb"]],
  code: R`import numpy as np
from sklearn.datasets import load_wine
from sklearn.preprocessing import StandardScaler

def train_som(X, rows=7, cols=7, steps=8000, lr0=0.5, sigma0=3.5, seed=0):
    rng = np.random.default_rng(seed)
    pos = np.array([(r, c) for r in range(rows) for c in range(cols)], float)     # each cell's place on the grid
    W = X[rng.integers(0, len(X), rows * cols)].copy()                            # start from random records
    for t in range(steps):
        x = X[rng.integers(len(X))]
        winner = np.argmin(((W - x) ** 2).sum(1))
        frac = t / steps
        lr, sigma = lr0 * (1 - frac) + 0.01, sigma0 * (0.5 / sigma0) ** frac      # both shrink
        h = np.exp(-((pos - pos[winner]) ** 2).sum(1) / (2 * sigma**2))           # closeness on the grid
        W += lr * h[:, None] * (x - W)
    return W, pos

X, y = load_wine(return_X_y=True)
X = StandardScaler().fit_transform(X)
W, pos = train_som(X)

d = np.sqrt(((X[:, None] - W[None]) ** 2).sum(-1))                                # record-to-cell distances
order = np.argsort(d, axis=1)
bmu, second = order[:, 0], order[:, 1]
print(f"quantization error: {d.min(1).mean():.2f}  (all records to their mean: {np.linalg.norm(X, axis=1).mean():.2f})")
print(f"topographic error:  {np.mean(np.abs(pos[bmu] - pos[second]).max(1) > 1):.3f}")

# The map: the most common wine in each cell. The labels were never used in training.
print("\nmap ('.' = empty cell)")
for r in range(7):
    row = [np.bincount(y[bmu == r * 7 + c]).argmax() if (bmu == r * 7 + c).any() else "." for c in range(7)]
    print("  ", *row)`,
  docs: [["MiniSom", "https://github.com/JustGlowing/minisom"]],
},
{
  id: "topic-models",
  title: "Topic Modeling (NMF & LDA)",
  category: "NLP",
  tags: ["topic model", "NMF", "latent Dirichlet allocation", "LDA", "text mining", "unsupervised", "themes"],
  summary: "Finds recurring themes in a pile of documents without labels. Each topic is a list of words, and each document is a mix of topics.",
  when: ["Getting an overview of thousands of reviews, tickets or papers.", "Turning text into a few readable features."],
  params: [["n_components", "Number of topics. Try several and read the results."], ["TfidfVectorizer → NMF", "Usually crisper topics on short texts."], ["CountVectorizer → LDA", "A probabilistic model; it needs counts, not TF-IDF."], ["min_df / max_df / stop_words", "Vocabulary cleanup matters more than the algorithm."]],
  pros: ["No labels needed.", "Fast and readable."],
  cons: ["You name the topics, and some won't mean anything.", "Results change with settings and seed."],
  gotchas: ["This LDA is latent Dirichlet allocation, not linear discriminant analysis.", "Clustering embeddings (BERTopic) often works better on short modern text; try both.", "Don't report topic trends without reading example documents from each topic."],
  basics: [
    "Write the collection as a table of documents by words, then approximate it with two smaller tables: documents by topics, and topics by words. Words that appear together end up in the same topic.",
    "NMF finds the two tables by minimizing the error with no negative values. LDA tells a story: each document draws a mix of topics, and each word is drawn from one of them. It then works backwards from the words to the topics.",
  ],
  math: [
    R`$$ \text{NMF: } X_{(n\times v)} \approx W_{(n\times k)}\,H_{(k\times v)}, \quad W,H\ge0 \qquad \min\lVert X-WH\rVert_F^2 $$`,
    R`$$ \text{LDA: } p(w\mid d) = \sum_{k}p(w\mid k)\,p(k\mid d) $$`,
    "## By hand",
    R`A document is 70% sport and 30% business. "Team" has probability 0.05 under sport and 0.01 under business, so it has probability $0.7\times0.05+0.3\times0.01 = 0.038$ in this document.`,
    "## Size",
    R`10,000 documents with 5,000 words is a table of 50 million cells. Twenty topics describe it with $200{,}000+100{,}000 = 300{,}000$ numbers.`,
  ],
  run: [["scikit-learn: Topic extraction with Non-negative Matrix Factorization and Latent Dirichlet Allocation", "https://scikit-learn.org/stable/auto_examples/applications/plot_topics_extraction_with_nmf_lda.html"]],
  code: R`import numpy as np
from sklearn.decomposition import NMF, LatentDirichletAllocation
from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer

themes = {
    "delivery": "package late courier delivery box damaged tracking arrived shipping days",
    "app":      "app crash login update screen password slow bug phone loading",
    "billing":  "refund charge invoice card payment twice bank price fee subscription",
}
rng = np.random.default_rng(0)
docs, truth = [], []
for i in range(300):                                   # short simulated tickets, a few words borrowed from other themes
    k = rng.integers(3)
    own, everything = list(themes.values())[k].split(), " ".join(themes.values()).split()
    docs.append(" ".join([*rng.choice(own, 7), *rng.choice(everything, 2)]))
    truth.append(k)

def show(name, model, vec):
    X = vec.fit_transform(docs)
    doc_topics = model.fit_transform(X)
    words = np.array(vec.get_feature_names_out())
    print(name)
    for k, comp in enumerate(model.components_):
        print(f"  topic {k}: {', '.join(words[np.argsort(-comp)[:6]])}")
    top = doc_topics.argmax(1)
    purity = np.mean([np.bincount(np.array(truth)[top == k]).max() / (top == k).sum() for k in range(3)])
    print(f"  share of each topic from one true theme: {purity:.2f}")

show("NMF on TF-IDF", NMF(3, random_state=0, max_iter=500), TfidfVectorizer())
show("LDA on counts", LatentDirichletAllocation(3, random_state=0), CountVectorizer())`,
  docs: [["scikit-learn: NMF and LDA", "https://scikit-learn.org/stable/modules/decomposition.html"]],
},
{
  id: "white-black-box",
  title: "White-Box vs Black-Box Models",
  category: "Explainable AI",
  tags: ["white box", "black box", "glass box", "interpretable", "GAM", "EBM", "transparency", "explainability"],
  summary: "A white-box model can be read directly: its rules or weights are the explanation. A black-box model needs a separate tool that approximates its reasoning. Try the first before accepting the cost of the second.",
  when: ["White box: credit, hiring, medicine, legal or safety decisions; small or medium tables; when someone will challenge the result.", "Black box: images, audio and free text; when a measured accuracy gain matters more than a full explanation.", "In between: GAMs and explainable boosting machines."],
  params: [["White box", "Linear and logistic regression, shallow trees, rule lists, naive Bayes, scorecards."], ["Gray box", "GAMs and EBMs: one curve per feature, added up. k-NN: explains by example."], ["Black box", "Random forests, boosted trees, RBF SVMs, neural networks, LLMs."], ["Post-hoc tools", "SHAP, LIME, PDP/ICE, surrogates and counterfactuals approximate a black box."]],
  pros: ["White box: the explanation is exact, and bugs or leakage are visible.", "Black box: handles interactions and raw data with little feature work."],
  cons: ["White box: may miss complex patterns; a 200-feature regression or a 30-level tree isn't readable either.", "Black box: explanations are approximations and different tools can disagree."],
  gotchas: ["Measure the accuracy gap; don't assume one. On many tables it's small or zero.", "Interpretable means a particular person can follow it. Transparent mathematics isn't enough.", "A SHAP plot doesn't turn a black box into a white one.", "Open weights aren't the same as interpretable. You can read every number in a neural network and still not know why it answered."],
  basics: [
    "Think of a scale with three questions. Can you simulate it by hand? Can you break it into parts that each make sense? Do you at least know how the training works? A small tree passes all three; a large neural network passes only the last.",
    "Additive models are the useful middle. Each feature gets its own curve, the curves are added, and you can plot every one. They catch bends that a straight line misses and still show exactly what the model does.",
  ],
  math: [
    R`$$ \text{linear: } z = \beta_0+\sum_j\beta_jx_j \qquad \text{additive: } z = \beta_0+\sum_jf_j(x_j) \qquad \text{black box: } z = f(x_1,\dots,x_p) $$`,
    "Each step gives up some readability for flexibility.",
    "## An exact explanation, by hand",
    R`A credit score is $z = -1+0.5\,x_1-2\,x_2$. For $x_1 = 4$ and $x_2 = 0.3$ the contributions are $-1$, $+2.0$ and $-0.6$, so $z = 0.4$ and $p = 0.60$. Those three numbers are the whole reason; nothing is approximated.`,
  ],
  run: [["InterpretML: explainable boosting machine", "https://colab.research.google.com/github/interpretml/interpret/blob/main/docs/interpret/ebm.ipynb"], ["scikit-learn: Common pitfalls in the interpretation of coefficients of linear models", "https://scikit-learn.org/stable/auto_examples/inspection/plot_linear_model_coefficient_interpretation.html"]],
  code: R`import numpy as np
from sklearn.datasets import make_hastie_10_2, load_breast_cancer
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import SplineTransformer, StandardScaler
from sklearn.tree import DecisionTreeClassifier, export_text

models = {
    "white: logistic":         make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000)),
    "white: depth-3 tree":     DecisionTreeClassifier(max_depth=3, random_state=0),
    "gray:  additive splines": make_pipeline(StandardScaler(), SplineTransformer(n_knots=6, extrapolation="linear"),
                                             LogisticRegression(alpha=2.0, max_iter=2000)),
    "black: boosted trees":    HistGradientBoostingClassifier(random_state=0),
}
curved = make_hastie_10_2(3000, random_state=0)               # the class depends on a sum of squares
real = load_breast_cancer(return_X_y=True)
print(f"{'accuracy (5-fold)':26s} real table  curved data")
for name, model in models.items():
    a, b = (cross_val_score(model, *d, cv=5).mean() for d in (real, curved))
    print(f"{name:26s} {a:10.3f} {b:12.3f}")

# The whole tree is its own explanation
data = load_breast_cancer()
tree = DecisionTreeClassifier(max_depth=2, random_state=0).fit(data.data, data.target)
print("\n" + export_text(tree, feature_names=list(data.feature_names), class_names=list(data.target_names)))`,
  docs: [["InterpretML: glass-box models", "https://interpret.ml/docs/"], ["Christoph Molnar: Interpretable Machine Learning (free book)", "https://christophm.github.io/interpretable-ml-book/"]],
},

// ───────────────────────── Reinforcement Learning ─────────────────────────
{
  id: "q-learning",
  title: "Reinforcement Learning (Q-Learning)",
  category: "Reinforcement Learning",
  tags: ["reinforcement learning", "RL", "Q-learning", "bandit", "reward", "policy", "exploration", "Gymnasium", "agent"],
  summary: "Learning by trial and error: an agent acts, gets a reward, and works out which actions pay off in the long run. Q-learning is the simplest complete version.",
  when: ["A sequence of decisions where actions change what happens next: games, control, scheduling.", "You have a simulator, or can afford to experiment.", "Choosing between options with immediate feedback (ads, headlines): use a bandit, which is much simpler."],
  params: [["α (learning rate)", "How far each new experience moves the estimate."], ["γ (discount)", "How much future reward counts. 0.9 to 0.99 is typical."], ["ε (exploration)", "Chance of a random action. Start high and lower it."], ["Reward", "Defines the goal. The agent optimizes exactly what you wrote."]],
  pros: ["Needs no labeled examples, only a reward.", "Can discover strategies nobody programmed."],
  cons: ["Needs a lot of trials.", "Unstable and sensitive to settings once neural networks are involved."],
  gotchas: ["If you have labeled examples, supervised learning is easier. RL is rarely the first thing to try.", "Agents exploit loopholes in the reward. Watch what it does, not only the score.", "Results vary a lot between seeds. Report several runs."],
  basics: [
    "At each step the agent sees a state, picks an action, and receives a reward and a new state. Q(s, a) is its estimate of the total future reward from taking action a in state s. Acting well then means picking the action with the highest Q.",
    "It has to explore to learn, but exploring costs reward. Most methods act greedily most of the time and at random now and then. Deep Q-networks replace the table with a neural network when there are too many states to list.",
  ],
  math: [
    R`$$ Q(s,a) \leftarrow Q(s,a)+\alpha\Big[\underbrace{r+\gamma\max_{a'}Q(s',a')}_{\text{new estimate}}-Q(s,a)\Big] $$`,
    "## By hand",
    R`$Q(s,a) = 2$, reward $-1$, best value in the next state 5, $\alpha = 0.5$, $\gamma = 0.9$. The new estimate is $-1+0.9\times5 = 3.5$, so $Q$ becomes $2+0.5\,(3.5-2) = 2.75$.`,
    "## Discounting",
    R`$$ G = r_1+\gamma r_2+\gamma^2r_3+\dots $$`,
    R`With $\gamma = 0.9$, a reward of 10 that arrives after 5 more steps is worth $10\times0.9^5 = 5.9$ now. That's why the agent prefers short routes.`,
  ],
  run: [["Gymnasium: FrozenLake with Q-learning", "https://gymnasium.farama.org/tutorials/training_agents/frozenlake_q_learning/"], ["Gymnasium: Blackjack with Q-learning", "https://gymnasium.farama.org/tutorials/training_agents/blackjack_q_learning/"], ["PyTorch: Reinforcement Learning (DQN) Tutorial", "https://docs.pytorch.org/tutorials/intermediate/reinforcement_q_learning.html"]],
  code: R`import numpy as np

# S = start, G = goal (+10), X = pit (-10), # = wall; every step costs 1
grid = ["S..#.",
        ".#...",
        ".#.X.",
        "....G"]
H, W = len(grid), len(grid[0])
moves = {"↑": (-1, 0), "↓": (1, 0), "←": (0, -1), "→": (0, 1)}
arrows = list(moves)

def step(state, a):
    r, c = state[0] + moves[arrows[a]][0], state[1] + moves[arrows[a]][1]
    if not (0 <= r < H and 0 <= c < W) or grid[r][c] == "#":
        r, c = state                                              # bump into a wall: stay put
    cell = grid[r][c]
    return (r, c), {"G": 10, "X": -10}.get(cell, -1), cell in "GX"

rng = np.random.default_rng(0)
Q = np.zeros((H, W, 4))
alpha, gamma, episodes = 0.3, 0.95, 1500
for ep in range(episodes):
    s, done, eps = (0, 0), False, max(0.05, 1 - ep / 800)         # explore less over time
    while not done:
        a = rng.integers(4) if rng.random() < eps else int(Q[s].argmax())
        s2, reward, done = step(s, a)
        target = reward + (0 if done else gamma * Q[s2].max())
        Q[s][a] += alpha * (target - Q[s][a])
        s = s2

print("learned policy:")
for r in range(H):
    print("  ", *(grid[r][c] if grid[r][c] in "#GX" else arrows[Q[r, c].argmax()] for c in range(W)))

s, done, total, path = (0, 0), False, 0, [(0, 0)]
while not done:
    s, reward, done = step(s, int(Q[s].argmax()))
    total += reward; path.append(s)
print("steps:", len(path) - 1, " total reward:", total)`,
  docs: [["Gymnasium documentation", "https://gymnasium.farama.org/"], ["Sutton & Barto: Reinforcement Learning (free book)", "http://incompleteideas.net/book/the-book-2nd.html"]],
}
);
})();
