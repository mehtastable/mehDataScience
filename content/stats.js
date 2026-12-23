// Statistics and causal inference (hypothesis tests and A/B testing live in ml.js).

ENTRIES.push(
{
  id: "distributions",
  title: "Probability Distributions",
  category: "Statistics",
  tags: ["normal", "binomial", "Poisson", "exponential", "pdf", "cdf", "ppf", "scipy.stats"],
  summary: "Every scipy.stats distribution has the same methods: pdf/pmf (density), cdf (P(X ≤ x)), ppf (inverse cdf, for quantiles), rvs (samples) and fit.",
  when: [
    "Normal: measurements, averages (Central Limit Theorem).",
    "Binomial: number of successes in n trials (conversions out of visitors).",
    "Poisson: counts per interval (support tickets per hour).",
    "Exponential: time between events.",
    "Log-normal: positive, right-skewed values (income, order value).",
  ],
  params: [
    ["pdf / pmf", "Density (continuous) or probability (discrete) at a point."],
    ["cdf / sf", "P(X ≤ x) and P(X > x)."],
    ["ppf", "Inverse cdf: the value at a given percentile."],
    ["rvs(size, random_state)", "Draw samples."],
    ["fit(data)", "Maximum-likelihood parameters."],
  ],
  pros: ["One consistent API for 100+ distributions."],
  cons: ["Parameterizations differ from textbooks (scale = 1/rate for the exponential)."],
  gotchas: ["Check a fit visually (histogram plus fitted pdf, or a Q-Q plot), not only with the parameters."],
  code: `import numpy as np
from scipy import stats

# Normal: heights ~ N(170, 8)
h = stats.norm(loc=170, scale=8)
print(f"P(height < 160)        = {h.cdf(160):.3f}")
print(f"95th percentile height = {h.ppf(0.95):.1f}")

# Binomial: 200 visitors, 5% conversion
conv = stats.binom(n=200, p=0.05)
print(f"P(exactly 10 conversions) = {conv.pmf(10):.3f}")
print(f"P(15 or more)             = {conv.sf(14):.4f}")

# Poisson: 4 tickets/hour on average
tickets = stats.poisson(mu=4)
print(f"P(more than 8 tickets in an hour) = {tickets.sf(8):.4f}")

# Exponential: mean 15 minutes between arrivals (scale = mean)
wait = stats.expon(scale=15)
print(f"P(wait > 30 min) = {wait.sf(30):.3f}")

# Fit a distribution to data
data = stats.lognorm(s=0.5, scale=np.exp(3)).rvs(size=2000, random_state=0)
shape, loc, scale = stats.lognorm.fit(data, floc=0)
print(f"Fitted log-normal: sigma={shape:.2f}, median={scale:.1f}")
print("KS goodness-of-fit p =", round(stats.kstest(data, "lognorm", args=(shape, loc, scale)).pvalue, 3))`,
  docs: [["SciPy: Probability distributions", "https://docs.scipy.org/doc/scipy/tutorial/stats/probability_distributions.html"]],
},
{
  id: "confidence-intervals",
  title: "Confidence Intervals & the Bootstrap",
  category: "Statistics",
  tags: ["confidence interval", "bootstrap", "standard error", "uncertainty", "resampling"],
  summary: "Report a range, not just a point estimate. Use the t-interval for means; use the bootstrap for anything else (medians, ratios, model metrics).",
  when: [
    "Any estimate you'll make decisions on: averages, conversion rates, model accuracy.",
    "Bootstrap when there's no simple formula, or the data is skewed.",
  ],
  params: [
    ["t-interval", "mean ± t × (std / √n). Fine for means with moderate n."],
    ["scipy.stats.bootstrap", "Resamples with replacement; BCa method by default."],
    ["n_resamples", "Typically 2,000–10,000."],
  ],
  pros: ["The bootstrap works for almost any statistic and makes few assumptions."],
  cons: ["Bootstrap needs a reasonable sample size and independent observations."],
  gotchas: [
    "A 95% CI does NOT mean a 95% probability that the true value is inside THIS interval. It's a property of the procedure. (For that statement, see Bayesian A/B Testing.)",
    "For time series or clustered data, resample whole blocks or groups, not single rows.",
  ],
  code: `import numpy as np
from scipy import stats

rng = np.random.default_rng(0)
order_values = rng.lognormal(3.5, 0.8, 300)     # skewed data

# t-interval for the mean
m, se = order_values.mean(), stats.sem(order_values)
lo, hi = stats.t.interval(0.95, df=len(order_values) - 1, loc=m, scale=se)
print(f"Mean {m:.1f}, 95% CI [{lo:.1f}, {hi:.1f}]")

# Bootstrap CI for the median
res = stats.bootstrap((order_values,), np.median, n_resamples=5000, random_state=0)
print(f"Median {np.median(order_values):.1f}, 95% CI "
      f"[{res.confidence_interval.low:.1f}, {res.confidence_interval.high:.1f}]")

# Bootstrap CI for a model metric (accuracy from per-row correctness)
correct = rng.random(500) < 0.87
res = stats.bootstrap((correct,), np.mean, n_resamples=5000, random_state=0)
print(f"Accuracy {correct.mean():.3f}, 95% CI "
      f"[{res.confidence_interval.low:.3f}, {res.confidence_interval.high:.3f}]")`,
  docs: [["SciPy: bootstrap", "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.bootstrap.html"]],
},
{
  id: "bayesian-ab",
  title: "Bayesian A/B Testing",
  category: "Statistics",
  tags: ["Bayesian", "beta-binomial", "posterior", "probability to beat", "credible interval"],
  summary: "Model each variant's conversion rate as a Beta distribution and answer the question stakeholders actually ask: 'What's the probability B is better than A, and by how much?'",
  when: [
    "Communicating results to non-statisticians.",
    "Decisions framed as expected gain or loss.",
  ],
  params: [
    ["Beta(α + conversions, β + failures)", "Posterior for a rate with a Beta(α, β) prior. Beta(1, 1) is uniform."],
    ["P(B > A)", "Share of posterior samples where B beats A."],
    ["Expected loss", "Average shortfall if you pick B and it's actually worse."],
  ],
  pros: ["Intuitive outputs.", "Natural handling of small samples via priors."],
  cons: ["Repeatedly peeking is still not free: decide your stopping rule in advance.", "Results depend somewhat on the prior with small data."],
  gotchas: ["For complex models beyond conversion rates, use PyMC or Bambi."],
  code: `import numpy as np

rng = np.random.default_rng(0)
a_conv, a_n = 480, 10_000
b_conv, b_n = 540, 10_000

# Posterior samples with a uniform Beta(1, 1) prior
a = rng.beta(1 + a_conv, 1 + a_n - a_conv, 200_000)
b = rng.beta(1 + b_conv, 1 + b_n - b_conv, 200_000)

lift = (b - a) / a
print(f"P(B > A)            = {(b > a).mean():.3f}")
print(f"Expected lift       = {lift.mean():.1%}")
print(f"95% credible lift   = [{np.percentile(lift, 2.5):.1%}, {np.percentile(lift, 97.5):.1%}]")
print(f"Expected loss if B  = {np.maximum(a - b, 0).mean():.5f} (absolute rate)")`,
  docs: [["PyMC: Bayesian A/B testing example", "https://www.pymc.io/projects/examples/en/latest/causal_inference/bayesian_ab_testing_introduction.html"]],
},
{
  id: "stats-formulas",
  title: "Statistical Models with Formulas (OLS, Logit, GLM)",
  category: "Statistics",
  tags: ["statsmodels", "formula", "R-style", "GLM", "Poisson regression", "logit", "inference"],
  summary: "Fit regression models with R-style formulas and get coefficients, standard errors, p-values and confidence intervals: for explaining effects, not just predicting.",
  when: [
    "You need to explain how much each variable matters, with uncertainty.",
    "OLS for continuous outcomes, Logit for binary, Poisson/Negative Binomial GLM for counts.",
  ],
  params: [
    ["'y ~ x1 + C(cat)'", "C() treats a column as categorical."],
    ["'x1 * x2'", "Main effects plus interaction; 'x1:x2' is the interaction only."],
    ["np.log(x)", "Transforms inline in the formula."],
    ["cov_type='HC3'", "Heteroskedasticity-robust standard errors."],
  ],
  pros: ["Full inference output.", "Formulas handle dummies and interactions for you."],
  cons: ["Assumptions (linearity, independence) matter for valid p-values."],
  gotchas: [
    "Logit coefficients are log-odds: np.exp(coef) gives odds ratios.",
    "If Poisson variance ≫ mean (overdispersion), use NegativeBinomial instead.",
  ],
  code: `import numpy as np
import pandas as pd
import statsmodels.api as sm
import statsmodels.formula.api as smf

rng = np.random.default_rng(0)
n = 800
df = pd.DataFrame({
    "price": rng.uniform(5, 50, n),
    "ad_spend": rng.uniform(0, 10, n),
    "channel": rng.choice(["email", "search", "social"], n),
})
eff = df["channel"].map({"email": 0, "search": 0.4, "social": -0.2})
df["sales"] = 100 - 1.2 * df["price"] + 3 * df["ad_spend"] + 10 * eff + rng.normal(0, 8, n)
df["bought"] = (rng.random(n) < 1 / (1 + np.exp(-(1 - 0.06 * df["price"] + eff)))).astype(int)
df["visits"] = rng.poisson(np.exp(0.5 + 0.1 * df["ad_spend"]))

ols = smf.ols("sales ~ price + ad_spend + C(channel)", data=df).fit(cov_type="HC3")
print(ols.summary().tables[1])

logit = smf.logit("bought ~ price + C(channel)", data=df).fit(disp=0)
print("Odds ratios:\\n", np.exp(logit.params).round(3))

pois = smf.glm("visits ~ ad_spend", data=df, family=sm.families.Poisson()).fit()
print(f"Each $1 of ad spend multiplies visits by {np.exp(pois.params['ad_spend']):.3f}")`,
  docs: [["statsmodels: Fitting models using R-style formulas", "https://www.statsmodels.org/stable/example_formulas.html"],
         ["statsmodels: Generalized linear models", "https://www.statsmodels.org/stable/glm.html"]],
},

// ───────────────────────── Causal Inference ─────────────────────────
{
  id: "causal-basics",
  title: "Causal Inference: Correlation vs Causation",
  category: "Causal Inference",
  tags: ["confounding", "DAG", "randomization", "observational data", "selection bias"],
  summary: "To claim X causes Y you must rule out confounders: variables that drive both. Randomized experiments do this by design; observational methods try to adjust for it.",
  when: [
    "Questions like 'did the campaign increase sales?' or 'does feature X reduce churn?'.",
    "Randomize if you can (A/B test). Otherwise use DiD, matching/IPW, regression discontinuity or instrumental variables.",
  ],
  params: [
    ["Confounder", "Causes both treatment and outcome. Must be adjusted for."],
    ["Mediator", "On the path from treatment to outcome. Don't adjust if you want the total effect."],
    ["Collider", "Caused by both. Adjusting for it CREATES bias."],
    ["ATE / ATT", "Average effect on everyone / on those who were treated."],
  ],
  pros: ["Answers 'what if we change X', which prediction alone can't."],
  cons: ["Observational methods rely on untestable assumptions (no unmeasured confounding)."],
  gotchas: ["Draw the causal diagram (DAG) before choosing what to control for. DoWhy can help encode it."],
  code: `import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

# Simulate: engaged users are more likely to get the feature AND less likely to churn
rng = np.random.default_rng(0)
n = 5000
engagement = rng.normal(0, 1, n)                                   # confounder
got_feature = (rng.random(n) < 1 / (1 + np.exp(-2 * engagement))).astype(int)
true_effect = -0.05                                                # feature lowers churn by 5 points
churn_p = 0.30 - 0.10 * engagement.clip(-2, 2) + true_effect * got_feature
churned = (rng.random(n) < churn_p.clip(0.01, 0.99)).astype(int)
df = pd.DataFrame({"engagement": engagement, "feature": got_feature, "churned": churned})

naive = df.groupby("feature")["churned"].mean()
print(f"Naive difference:    {naive[1] - naive[0]:+.3f}   (badly overstated)")

adjusted = smf.ols("churned ~ feature + engagement", data=df).fit()
print(f"Adjusted for engagement: {adjusted.params['feature']:+.3f}   (true effect {true_effect:+.3f})")`,
  docs: [["Causal Inference: The Mixtape (free book)", "https://mixtape.scunning.com/"],
         ["DoWhy", "https://www.pywhy.org/dowhy/main/index.html"]],
},
{
  id: "diff-in-diff",
  title: "Difference-in-Differences",
  category: "Causal Inference",
  tags: ["DiD", "panel data", "policy evaluation", "parallel trends", "quasi-experiment"],
  summary: "Compare the before/after change in a treated group with the before/after change in a control group. The control's change removes trends that would have happened anyway.",
  when: [
    "A change rolled out to some groups (stores, regions) but not others, and you have data before and after.",
  ],
  params: [
    ["y ~ treated * post", "The treated:post coefficient is the DiD estimate."],
    ["Parallel trends", "Key assumption: without treatment, both groups would have moved in parallel. Check pre-period trends."],
    ["Clustered SEs", "Cluster by unit (store, region), since observations within a unit are correlated."],
  ],
  pros: ["Removes fixed differences between groups and shared time trends."],
  cons: ["Invalid if trends weren't parallel, or if something else changed for one group at the same time."],
  gotchas: ["With staggered rollouts (different start dates), plain two-way fixed effects can be biased. Goodman-Bacon (2021) shows why; look at newer estimators such as Callaway–Sant'Anna (see Roth et al., 2023, for a practitioner summary)."],
  code: `import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

rng = np.random.default_rng(0)
rows = []
for store in range(40):
    treated = int(store < 20)
    base = rng.normal(100, 10) + 8 * treated          # treated stores are bigger anyway
    for week in range(20):
        post = int(week >= 10)
        sales = base + 0.8 * week + 6 * treated * post + rng.normal(0, 4)   # true effect = 6
        rows.append((store, week, treated, post, sales))
df = pd.DataFrame(rows, columns=["store", "week", "treated", "post", "sales"])

did = smf.ols("sales ~ treated * post", data=df).fit(
    cov_type="cluster", cov_kwds={"groups": df["store"]})
est = did.params["treated:post"]
lo, hi = did.conf_int().loc["treated:post"]
print(f"DiD estimate: {est:.2f}  (95% CI {lo:.2f} to {hi:.2f}; true 6)")

# Parallel-trends check: pre-period slopes should be similar
pre = df[df["post"] == 0]
print(pre.groupby("treated").apply(lambda g: np.polyfit(g["week"], g["sales"], 1)[0],
                                   include_groups=False).round(2))`,
  docs: [["The Mixtape: Difference-in-differences", "https://mixtape.scunning.com/09-difference_in_differences"]],
},
{
  id: "propensity-scores",
  title: "Propensity Scores (Matching & IPW)",
  category: "Causal Inference",
  tags: ["propensity score", "IPW", "matching", "observational", "ATE", "confounding"],
  summary: "Model each unit's probability of being treated from its covariates, then reweight (IPW) or match so treated and untreated groups are comparable.",
  when: [
    "Observational data where treatment wasn't random but you measured the confounders.",
  ],
  params: [
    ["Propensity e(x)", "P(treated | x), usually from logistic regression or gradient boosting."],
    ["IPW weights", "1/e for treated, 1/(1−e) for control (for the ATE)."],
    ["Overlap", "Both groups need units at similar propensities. Trim extremes (e.g. outside 0.05–0.95)."],
    ["Balance check", "Standardized mean differences < 0.1 after weighting (a widely used convention, not a formal test)."],
  ],
  pros: ["Reduces many confounders to one score.", "Transparent balance diagnostics."],
  cons: ["Only adjusts for confounders you measured.", "Extreme weights make estimates unstable."],
  gotchas: ["Doubly robust estimators (e.g. in DoWhy, EconML) combine the propensity and outcome models and are safer."],
  code: `import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression

rng = np.random.default_rng(1)
n = 8000
age = rng.normal(40, 12, n)
income = rng.normal(60, 15, n)
p_treat = 1 / (1 + np.exp(-(-4 + 0.05 * age + 0.03 * income)))
treated = (rng.random(n) < p_treat).astype(int)
outcome = 5 + 0.1 * age + 0.2 * income + 3.0 * treated + rng.normal(0, 3, n)   # true effect = 3
X = np.c_[age, income]

e = LogisticRegression().fit(X, treated).predict_proba(X)[:, 1]
keep = (e > 0.05) & (e < 0.95)                                    # trim poor overlap
t, y, e_k = treated[keep], outcome[keep], e[keep]

w = np.where(t == 1, 1 / e_k, 1 / (1 - e_k))
ate_ipw = (np.average(y[t == 1], weights=w[t == 1]) - np.average(y[t == 0], weights=w[t == 0]))
naive = outcome[treated == 1].mean() - outcome[treated == 0].mean()
print(f"Naive: {naive:.2f}   IPW ATE: {ate_ipw:.2f}   (true 3.00)")

def smd(x, t, w):     # standardized mean difference
    m1, m0 = np.average(x[t == 1], weights=w[t == 1]), np.average(x[t == 0], weights=w[t == 0])
    return (m1 - m0) / np.sqrt((x[t == 1].var() + x[t == 0].var()) / 2)
for name, col in [("age", age[keep]), ("income", income[keep])]:
    print(f"{name}: SMD before={smd(col, t, np.ones_like(w)):.2f} after={smd(col, t, w):.2f}")`,
  docs: [["The Mixtape: Unconfoundedness (subclassification, matching, propensity scores)", "https://mixtape.scunning.com/05-causal_cross_sectional_designs"],
         ["EconML", "https://www.pywhy.org/EconML/"]],
},
);
