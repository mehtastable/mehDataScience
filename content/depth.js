// Depth for the methods defined in the other content files: the ideas behind each one, the math, and runnable examples.
//
//   basics  how it works, in plain language (paragraphs)
//   math    the collapsed "Show the math" section. Each string is one block:
//             "## Heading"   "$$ display formula $$"   "text with $inline$ formulas"
//           Formulas are LaTeX, drawn by assets/temml/ (no internet needed). Use String.raw so backslashes stay as typed.
//   run     [label, url] pairs: places that run code for this method (Colab, Binder, JupyterLite)
//
// New methods can carry these fields themselves; this file is for the ones that came before.
// tools/check_math.py recomputes the worked examples.
(function () {
  const R = String.raw;
  const byId = Object.fromEntries(window.ENTRIES.map(e => [e.id, e]));
  const D = (id, extra) => { if (!byId[id]) throw new Error("depth.js: no entry called " + id); Object.assign(byId[id], extra); };

  // ───────────────────────── Data ─────────────────────────
  D("pandas-essentials", {
    basics: [
      "A DataFrame is a set of columns that share one index. Each column is a Series with a single dtype, stored together in memory, so an operation on a whole column runs in compiled code. A Python loop over rows gives that up.",
      "The index is more than a row number. Arithmetic and joins between two pandas objects line up on index labels first, which prevents silent misalignment but produces NaN wherever a label is missing on one side.",
      "Selection comes in two forms: .loc uses labels, .iloc uses positions. A boolean mask is just a Series of True and False with the same index.",
    ],
    run: [["Introducing pandas objects", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/03.01-Introducing-Pandas-Objects.ipynb"], ["Data indexing and selection", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/03.02-Data-Indexing-and-Selection.ipynb"]],
  });
  D("groupby", {
    basics: [
      "Every groupby is split, apply, combine: split the rows by key, run a function on each piece, then stack the results.",
      "What you get back depends on the function. agg returns one row per group, transform returns one row per original row (useful for 'share of group total'), and filter keeps or drops whole groups.",
    ],
    run: [["Aggregation and grouping", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/03.08-Aggregation-and-Grouping.ipynb"]],
  });
  D("merge-join", {
    basics: [
      "A join matches rows from two tables on a key. The join type only decides what happens to rows with no match: inner drops them, left keeps the left table's, outer keeps both.",
      "When a key repeats on both sides, every pair matches. That is where surprise row growth comes from.",
    ],
    math: [
      "## How many rows will I get?",
      R`$$ \text{rows}_{\text{inner}} = \sum_{k} n_{\text{left}}(k)\, n_{\text{right}}(k) $$`,
      R`$n(k)$ is how many times key $k$ appears in a table.`,
      "## By hand",
      R`Key A appears 3 times on the left and 2 times on the right; key B appears once on each side. The inner join has $3 \times 2 + 1 \times 1 = 7$ rows, more than either table.`,
    ],
    run: [["Merge and join", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/03.07-Merge-and-Join.ipynb"]],
  });
  D("reshape", {
    basics: [
      "Tidy (long) data has one row per observation and one column per variable. Most plotting and modeling tools want this shape; people usually prefer to read the wide one.",
      "melt goes from wide to long, pivot from long to wide. pivot_table also aggregates, which it must do when several rows land in the same cell.",
    ],
    run: [["Pivot tables", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/03.09-Pivot-Tables.ipynb"]],
  });
  D("dates", {
    basics: [
      "Parsed dates are stored as integer counts from a fixed starting point, so sorting, subtracting and resampling are fast integer work. Strings that look like dates have none of that.",
      "Resampling is a groupby on time bins. Going to a coarser step needs an aggregation (sum, mean, last); going to a finer step needs a fill rule.",
    ],
    run: [["Working with time series", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/03.11-Working-with-Time-Series.ipynb"]],
  });
  D("data-cleaning", {
    basics: [
      "Cleaning turns what was recorded into what was meant. Work in a fixed order: types, then duplicates, then impossible values, then missing values. Each step depends on the one before it.",
      "Do it in code, never by hand in the source file, so the same steps rerun on next month's data and someone else can see every decision.",
    ],
    run: [["Handling missing data", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/03.04-Missing-Values.ipynb"], ["Working with strings", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/03.10-Working-With-Strings.ipynb"]],
  });
  D("sql-duckdb", {
    basics: [
      "SQL describes the result you want, and the engine picks how to compute it. The logical order is FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, which is why WHERE can't see an aggregate but HAVING can.",
      "Window functions compute across related rows without collapsing them: running totals, ranks, and the previous row's value.",
    ],
  });
  D("polars", {
    basics: [
      "Polars separates describing a query from running it. In lazy mode it collects the steps, removes work it doesn't need (unused columns, rows a later filter would drop), then runs on all CPU cores.",
      "Expressions such as pl.col('x').mean() describe a computation on a column. Several in one select can run in parallel.",
    ],
  });
  D("eda", {
    basics: [
      "Exploration answers three questions before modeling: what is one row, what is wrong with the data, and which relationships look worth testing?",
      "Go from one variable (range, shape, missing share) to pairs (against the target first), then to groups. Anything you find this way is a hypothesis: test it on data you didn't use to find it.",
    ],
  });
  D("correlation", {
    basics: [
      "Pearson's r measures how close the points lie to a straight line, from −1 to 1. Spearman applies the same formula to ranks, so it captures any steadily rising or falling relationship and is much less affected by outliers.",
      "A correlation near zero rules out a linear trend, not a relationship. A perfect U shape can have r = 0.",
    ],
    math: [
      R`$$ r = \frac{\sum_i (x_i-\bar x)(y_i-\bar y)}{\sqrt{\sum_i (x_i-\bar x)^2}\,\sqrt{\sum_i (y_i-\bar y)^2}} $$`,
      "The top is how much the two vary together. The bottom rescales it, so units don't matter.",
      "## By hand",
      R`$x = (1,2,3)$ and $y = (2,4,5)$, so $\bar x = 2$ and $\bar y = 3.667$.`,
      R`$$ \sum (x-\bar x)(y-\bar y) = 3, \quad \sum (x-\bar x)^2 = 2, \quad \sum (y-\bar y)^2 = 4.667 $$`,
      R`$$ r = \frac{3}{\sqrt{2 \times 4.667}} = 0.982 $$`,
    ],
  });
  D("outliers", {
    basics: [
      "An outlier rule needs an idea of 'typical' and an idea of 'spread'. The mean and standard deviation are themselves pulled by outliers, so one extreme value can hide itself. The median and MAD barely move.",
      "Flagging isn't deleting. Find out whether the value is an error, a rare but real case, or the thing you were looking for.",
    ],
    math: [
      R`$$ z = \frac{x-\bar x}{s} \qquad M = \frac{0.6745\,(x-\tilde x)}{\operatorname{MAD}} \qquad \operatorname{MAD} = \operatorname{median}\left(|x_i-\tilde x|\right) $$`,
      "## By hand: why the z-score misses it",
      R`Data: 1, 2, 3, 4, 100. The mean is 22 and $s = 43.6$, so the z-score of 100 is $78/43.6 = 1.79$, under the usual cut-off of 3.`,
      R`The median is 3 and the MAD is 1, so $M = 0.6745 \times 97 / 1 = 65.4$, far over the cut-off of 3.5.`,
    ],
    run: [["scikit-learn: Outlier detection on a real data set", "https://scikit-learn.org/stable/auto_examples/applications/plot_outlier_detection_wine.html"], ["scikit-learn: Evaluation of outlier detection estimators", "https://scikit-learn.org/stable/auto_examples/miscellaneous/plot_outlier_detection_bench.html"]],
  });

  // ───────────────────────── Statistics ─────────────────────────
  D("distributions", {
    basics: [
      "A distribution says which values are possible and how likely each is. Choosing one is a statement about how the data arose: counts of rare events (Poisson), successes out of n tries (binomial), sums of many small effects (normal), waiting times (exponential).",
      "The central limit theorem is why the normal turns up everywhere: averages of many independent values become roughly normal even when the values aren't.",
    ],
    math: [
      R`$$ \text{Normal: } f(x) = \frac{1}{\sigma\sqrt{2\pi}}\, e^{-\frac{(x-\mu)^2}{2\sigma^2}} \qquad \text{mean } \mu,\ \text{variance } \sigma^2 $$`,
      R`$$ \text{Binomial: } P(k) = \binom{n}{k} p^k (1-p)^{n-k} \qquad \text{mean } np,\ \text{variance } np(1-p) $$`,
      R`$$ \text{Poisson: } P(k) = \frac{\lambda^k e^{-\lambda}}{k!} \qquad \text{mean } \lambda,\ \text{variance } \lambda $$`,
      "## By hand",
      R`A help desk gets 3 tickets an hour on average. The chance of an hour with none is $e^{-3} = 0.050$, about 1 hour in 20.`,
      "Check whether the variance is close to the mean before using a Poisson. If it's much larger, the counts are overdispersed and a negative binomial usually fits better.",
    ],
  });
  D("confidence-intervals", {
    basics: [
      "An estimate from a sample would come out differently with another sample. The interval shows how much. A 95% method produces intervals that contain the true value 95% of the time over many repeated samples; it isn't a 95% probability for the one interval in front of you.",
      "The bootstrap replaces the formula with simulation: resample your data with replacement thousands of times, recompute the statistic, and read off the middle 95%.",
    ],
    math: [
      R`$$ \bar x \pm t_{n-1,\,0.975}\,\frac{s}{\sqrt n} $$`,
      R`The $\sqrt n$ is why precision gets expensive: halving the width takes four times the data.`,
      "## By hand",
      R`Mean 50, $s = 10$, $n = 25$. The standard error is $10/5 = 2$ and $t_{24} = 2.064$, so the interval is $50 \pm 4.13$, or 45.9 to 54.1.`,
    ],
  });
  D("bayesian-ab", {
    basics: [
      "Start with a prior belief about each conversion rate, add the observed data, and get a posterior distribution for each. Comparing draws from the two posteriors gives the number people want: the probability that B beats A, and by how much.",
      "The Beta distribution makes the update simple arithmetic: successes add to one parameter, failures to the other.",
    ],
    math: [
      R`$$ p \sim \text{Beta}(\alpha,\beta) \;\;\longrightarrow\;\; p \mid \text{data} \sim \text{Beta}(\alpha + \text{conversions},\ \beta + \text{non-conversions}) $$`,
      R`$$ \mathbb{E}[p \mid \text{data}] = \frac{\alpha + \text{conversions}}{\alpha + \beta + n} $$`,
      "## By hand",
      R`Flat prior $\text{Beta}(1,1)$ and 20 conversions from 200 visitors give $\text{Beta}(21, 181)$. Its mean is $21/202 = 0.104$, pulled slightly from the raw 0.100 toward the prior's 0.5.`,
    ],
  });
  D("stats-formulas", {
    basics: [
      "A formula such as y ~ x + C(group) describes the model; the library builds the numeric matrix behind it, including the 0/1 columns for each category.",
      "A generalized linear model has three parts: a distribution for the outcome, a linear combination of features, and a link function connecting them. Linear, logistic and Poisson regression are the same recipe with different parts.",
    ],
    math: [
      R`$$ g\!\left(\mathbb{E}[y]\right) = \beta_0 + \beta_1 x_1 + \dots + \beta_p x_p $$`,
      R`Linear: $g(\mu) = \mu$. Logistic: $g(\mu) = \ln\frac{\mu}{1-\mu}$. Poisson: $g(\mu) = \ln \mu$.`,
      "## Reading a coefficient",
      R`In a Poisson model, $\beta_1 = 0.2$ means one more unit of $x_1$ multiplies the expected count by $e^{0.2} = 1.22$, a 22% increase.`,
    ],
    run: [["statsmodels: Fitting models with R-style formulas", "https://www.statsmodels.org/stable/examples/notebooks/generated/formulas.html"], ["statsmodels: Ordinary least squares", "https://www.statsmodels.org/stable/examples/notebooks/generated/ols.html"], ["statsmodels: Generalized linear models", "https://www.statsmodels.org/stable/examples/notebooks/generated/glm.html"]],
  });
  D("hypothesis-tests", {
    basics: [
      "Assume nothing is going on (the null hypothesis). Then ask how often data at least this extreme would appear by chance. That frequency is the p-value.",
      "A small p-value says the data would be surprising if the null were true. It isn't the probability that the null is true, and it says nothing about whether the effect is big enough to matter. Report the effect size and its interval too.",
    ],
    math: [
      "## Welch's t-test",
      R`$$ t = \frac{\bar x_1 - \bar x_2}{\sqrt{\dfrac{s_1^2}{n_1} + \dfrac{s_2^2}{n_2}}} $$`,
      "The difference in means, measured in standard errors.",
      "## By hand",
      R`Means 5.6 and 5.0, both $s = 1$, both $n = 20$. The standard error is $\sqrt{0.05 + 0.05} = 0.316$, so $t = 0.6/0.316 = 1.90$ and $p \approx 0.065$.`,
      "## Chi-squared",
      R`$$ \chi^2 = \sum \frac{(\text{observed}-\text{expected})^2}{\text{expected}}, \qquad \text{expected} = \frac{\text{row total} \times \text{column total}}{n} $$`,
      "## Running many tests",
      R`Twenty independent tests at 0.05 with nothing going on give at least one false positive with probability $1 - 0.95^{20} = 0.64$.`,
    ],
  });
  D("ab-testing", {
    basics: [
      "Random assignment is what makes this work: on average the groups differ only in the change you made, so a difference in outcome can be credited to it.",
      "Decide the sample size before you start, from the smallest difference worth acting on. Checking daily and stopping at the first p < 0.05 inflates false positives well past 5%.",
    ],
    math: [
      "## Two-proportion z-test",
      R`$$ z = \frac{\hat p_B - \hat p_A}{\sqrt{\hat p(1-\hat p)\left(\frac{1}{n_A}+\frac{1}{n_B}\right)}}, \qquad \hat p = \frac{\text{all conversions}}{\text{all visitors}} $$`,
      "## By hand",
      R`A: 100 of 1,000. B: 130 of 1,000. Pooled $\hat p = 0.115$, standard error $= 0.01427$, so $z = 0.03/0.01427 = 2.10$ and $p \approx 0.035$.`,
      "## Sample size per group (80% power, 5% level)",
      R`$$ n \approx \frac{16\,p(1-p)}{\delta^2} $$`,
      R`To detect a move from 10% to 12%: $16 \times 0.09 / 0.02^2 = 3{,}600$ visitors in each group.`,
    ],
  });
  D("causal-basics", {
    basics: [
      "A causal effect compares two worlds: the same person with and without the treatment. You only ever see one, so every method is a way of building a credible stand-in for the other.",
      "A confounder affects both treatment and outcome, so adjust for it. A mediator sits on the path between them, and a collider is caused by both; adjusting for either can create bias.",
    ],
    math: [
      R`$$ \text{ATE} = \mathbb{E}[Y(1) - Y(0)] $$`,
      R`$Y(1)$ and $Y(0)$ are the outcomes with and without treatment. Comparing group averages mixes the effect with a bias:`,
      R`$$ \underbrace{\mathbb{E}[Y\mid T{=}1]-\mathbb{E}[Y\mid T{=}0]}_{\text{what you see}} = \underbrace{\mathbb{E}[Y(1)-Y(0)\mid T{=}1]}_{\text{effect on the treated}} + \underbrace{\mathbb{E}[Y(0)\mid T{=}1]-\mathbb{E}[Y(0)\mid T{=}0]}_{\text{selection bias}} $$`,
      "Randomizing makes the last term zero on average. Without it, you have to argue that it's zero after adjustment.",
    ],
    run: [["scikit-learn: Failure of Machine Learning to infer causal effects", "https://scikit-learn.org/stable/auto_examples/inspection/plot_causal_interpretation.html"], ["statsmodels: Treatment effects under conditional independence", "https://www.statsmodels.org/stable/examples/notebooks/generated/treatment_effect.html"]],
  });
  D("diff-in-diff", {
    basics: [
      "Compare the change in the treated group with the change in a group that wasn't treated. Subtracting the control group's change removes whatever would have happened to everyone anyway.",
      "It rests on one assumption you can't fully test: without the treatment, both groups would have moved in parallel. Plot several earlier periods to see whether they did.",
    ],
    math: [
      R`$$ \hat\delta = (\bar y_{T,\text{after}} - \bar y_{T,\text{before}}) - (\bar y_{C,\text{after}} - \bar y_{C,\text{before}}) $$`,
      "The same number is the interaction coefficient in a regression, which also gives you a standard error:",
      R`$$ y = \beta_0 + \beta_1\,\text{treated} + \beta_2\,\text{after} + \delta\,(\text{treated}\times\text{after}) + \varepsilon $$`,
      "## By hand",
      R`Treated stores went from 60 to 80, control stores from 50 to 58. The estimate is $(80-60) - (58-50) = 12$, not the 20 a before/after comparison suggests.`,
    ],
  });
  D("propensity-scores", {
    basics: [
      "The propensity score is the probability of being treated given the features you measured. People with the same score are comparable on those features, treated or not.",
      "You can match on it, or weight by it so the two groups look alike. Neither helps with confounders you didn't measure.",
    ],
    math: [
      R`$$ e(x) = P(T=1 \mid X=x) \qquad w_i = \frac{T_i}{e(x_i)} + \frac{1-T_i}{1-e(x_i)} $$`,
      R`$$ \widehat{\text{ATE}} = \frac1n\sum_i \frac{T_i\,y_i}{e(x_i)} - \frac1n\sum_i \frac{(1-T_i)\,y_i}{1-e(x_i)} $$`,
      "## By hand",
      R`With $e(x) = 0.2$, a treated person is unusual and gets weight $1/0.2 = 5$; an untreated one gets $1/0.8 = 1.25$. Scores near 0 or 1 produce huge weights, so check that the groups overlap.`,
    ],
    run: [["statsmodels: Treatment effects under conditional independence", "https://www.statsmodels.org/stable/examples/notebooks/generated/treatment_effect.html"]],
  });

  // ───────────────────────── ML workflow & features ─────────────────────────
  D("split-cv", {
    basics: [
      "A model can score perfectly on data it has seen by memorizing it. Held-out data is the only honest measure of how it will do on new cases.",
      "Cross-validation splits the training data into k parts, trains k times, and tests on a different part each time. You get an average and a sense of how much it varies. Keep a final test set out of all of it and use it once.",
    ],
    math: [
      R`$$ \text{CV} = \frac1k\sum_{j=1}^{k} L\!\left(\hat f^{(-j)},\ \text{fold}_j\right) $$`,
      R`$\hat f^{(-j)}$ is the model trained on everything except fold $j$.`,
      "## Cost and data use",
      R`With $k = 5$ and 1,000 rows, each model trains on 800 and tests on 200. A grid of 12 settings means $12 \times 5 = 60$ fits, plus one final refit.`,
    ],
    run: [["scikit-learn: Visualizing cross-validation behavior in scikit-learn", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_cv_indices.html"], ["scikit-learn: Nested versus non-nested cross-validation", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_nested_cross_validation_iris.html"]],
  });
  D("preprocessing-pipeline", {
    basics: [
      "Preprocessing steps learn things too: a scaler learns a mean, an encoder learns the categories. If they learn from the test rows, information leaks and the score is too good.",
      "A Pipeline ties the steps to the model, so in cross-validation everything is refitted on the training part of each fold. It also gives you one object to save and deploy.",
    ],
    math: [
      R`$$ \text{standardize: } z = \frac{x-\mu}{\sigma} \qquad \text{min-max: } x' = \frac{x - x_{\min}}{x_{\max}-x_{\min}} $$`,
      "## By hand",
      R`Training values 10, 20, 30 have mean 20 and standard deviation 8.165. A new value of 40 becomes $(40-20)/8.165 = 2.45$, using the training numbers and not its own. Min-max gives $1.5$: outside 0 to 1, as it should be for a value beyond the training range.`,
    ],
    run: [["scikit-learn: Column Transformer with Mixed Types", "https://scikit-learn.org/stable/auto_examples/compose/plot_column_transformer_mixed_types.html"], ["scikit-learn: Compare the effect of different scalers on data with outliers", "https://scikit-learn.org/stable/auto_examples/preprocessing/plot_all_scaling.html"]],
  });
  D("missing-values", {
    basics: [
      "Why a value is missing matters more than how you fill it. Missing completely at random is harmless apart from lost rows. Missing depending on other columns can be modeled. Missing because of the value itself (high earners skipping the income question) can't be fixed by imputation alone.",
      "A was-missing indicator column lets the model use the fact that a value is absent.",
    ],
    math: [
      "## Mean imputation shrinks the spread",
      R`Values 2, 4, 6 have mean 4 and variance $8/3 = 2.67$. Add one missing value filled with the mean and the variance drops to $8/4 = 2.0$, although you learned nothing new.`,
      R`In general, filling a share $m$ of the column with the mean multiplies the variance by $1 - m$ and weakens correlations with other columns.`,
    ],
    run: [["scikit-learn: Imputing missing values before building an estimator", "https://scikit-learn.org/stable/auto_examples/impute/plot_missing_values.html"], ["scikit-learn: Imputing missing values with variants of IterativeImputer", "https://scikit-learn.org/stable/auto_examples/impute/plot_iterative_imputer_variants_comparison.html"]],
  });
  D("data-validation", {
    basics: [
      "Validation writes down what you assume about the data (types, ranges, allowed categories, unique keys) and fails loudly when it stops being true.",
      "Leakage is a feature that wouldn't exist at prediction time, or that encodes the answer. Suspect it whenever one feature dominates or a score looks too good. Ask of each column: would I know this value at the moment I predict?",
    ],
  });
  D("feature-engineering", {
    basics: [
      "A feature is a number that makes the pattern easier to see. Trees find thresholds and interactions themselves but can't invent ratios or dates parts; linear models need help with every curve and interaction.",
      "The most useful features usually come from knowing the problem: price per square foot, days since last purchase, this value compared with the group's average.",
    ],
    math: [
      "## Cyclical features",
      R`$$ x_{\sin} = \sin\!\left(\frac{2\pi h}{24}\right), \quad x_{\cos} = \cos\!\left(\frac{2\pi h}{24}\right) $$`,
      R`As plain numbers, hour 23 and hour 0 are 23 apart. On the circle they are $2\sin(\pi/24) = 0.261$ apart, the same as any other neighboring hours.`,
      "## Smoothed target encoding",
      R`$$ \text{enc}(c) = \frac{n_c\,\bar y_c + m\,\bar y}{n_c + m} $$`,
      R`A category seen twice with average 1.0, an overall average of 0.3 and $m = 10$ becomes $(2 + 3)/12 = 0.417$: small groups are pulled toward the overall average.`,
    ],
    run: [["scikit-learn: Time-related feature engineering", "https://scikit-learn.org/stable/auto_examples/applications/plot_cyclical_feature_engineering.html"], ["scikit-learn: Comparing Target Encoder with Other Encoders", "https://scikit-learn.org/stable/auto_examples/preprocessing/plot_target_encoder.html"]],
  });
  D("feature-selection", {
    basics: [
      "Fewer features can mean less noise, faster models and easier explanations. Filters score each feature alone (fast, blind to interactions), wrappers try subsets with a real model (slow, thorough), and embedded methods such as lasso select while fitting.",
      "Selection is part of the model. Do it inside cross-validation, or the held-out rows have already influenced the choice.",
    ],
    math: [
      R`$$ I(X;Y) = \sum_{x,y} p(x,y)\,\log_2\frac{p(x,y)}{p(x)\,p(y)} $$`,
      "Mutual information is how much knowing X reduces uncertainty about Y. Unlike correlation, it picks up any kind of dependence.",
      R`If two 50/50 yes/no columns always agree, two cells hold 0.5 each, so $I = 2 \times 0.5\log_2\frac{0.5}{0.25} = 1$ bit. If they're independent, every ratio is 1 and $I = 0$.`,
    ],
    run: [["scikit-learn: Comparison of F-test and mutual information", "https://scikit-learn.org/stable/auto_examples/feature_selection/plot_f_test_vs_mi.html"], ["scikit-learn: Recursive feature elimination with cross-validation", "https://scikit-learn.org/stable/auto_examples/feature_selection/plot_rfe_with_cross_validation.html"]],
  });

  // ───────────────────────── Regression & classification ─────────────────────────
  D("linear-regression", {
    basics: [
      "Draw the line (or plane) that makes the squared vertical distances to the points as small as possible. Each coefficient is the change in the prediction for one more unit of that feature with the others held fixed.",
      "It's linear in the coefficients, not necessarily in the features: x², log(x) and x₁·x₂ are all allowed as inputs.",
    ],
    math: [
      R`$$ \hat y = X\beta, \qquad \min_\beta \lVert y - X\beta \rVert^2 \;\;\Rightarrow\;\; \hat\beta = (X^\top X)^{-1}X^\top y $$`,
      "Setting the gradient of the squared error to zero gives that solution. With one feature it becomes:",
      R`$$ \hat\beta_1 = \frac{\sum(x-\bar x)(y-\bar y)}{\sum(x-\bar x)^2}, \qquad \hat\beta_0 = \bar y - \hat\beta_1\bar x $$`,
      "## By hand",
      R`$x = (1,2,3)$, $y = (2,4,5)$. Slope $= 3/2 = 1.5$; intercept $= 3.667 - 1.5\times 2 = 0.667$.`,
      R`Predictions are 2.167, 3.667 and 5.167. The squared errors sum to 0.167, so $R^2 = 1 - 0.167/4.667 = 0.964$.`,
    ],
    run: [["scikit-learn: Ordinary Least Squares and Ridge Regression", "https://scikit-learn.org/stable/auto_examples/linear_model/plot_ols_ridge.html"], ["In depth: linear regression", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/05.06-Linear-Regression.ipynb"], ["Training linear models (Géron)", "https://colab.research.google.com/github/ageron/handson-ml3/blob/main/04_training_linear_models.ipynb"]],
  });
  D("regularized-regression", {
    basics: [
      "With many or correlated features, plain least squares fits noise with large, unstable coefficients. Regularization adds a price for size, accepting a little bias for much less variance.",
      "Ridge shrinks everything smoothly and shares weight between correlated features. Lasso can push coefficients to exactly zero, so it selects features. ElasticNet mixes the two.",
    ],
    math: [
      R`$$ \text{ridge: } \min_\beta \lVert y-X\beta\rVert^2 + \lambda\sum_j\beta_j^2 \qquad \text{lasso: } \min_\beta \tfrac12\lVert y-X\beta\rVert^2 + \lambda\sum_j|\beta_j| $$`,
      "With a single centered feature both have short solutions:",
      R`$$ \hat\beta_{\text{ridge}} = \frac{S_{xy}}{S_{xx}+\lambda} \qquad \hat\beta_{\text{lasso}} = \frac{\operatorname{sign}(S_{xy})\max(|S_{xy}|-\lambda,\,0)}{S_{xx}} $$`,
      "## By hand",
      R`Take $S_{xy} = 3$ and $S_{xx} = 2$ (the linear regression example, slope 1.5). At $\lambda = 3$, ridge gives $3/5 = 0.6$ and lasso gives $0/2 = 0$. Ridge divides, so it never quite reaches zero; lasso subtracts, so it does.`,
      "scikit-learn's Lasso divides the squared error by n, so its alpha isn't on the same scale as this λ.",
    ],
    run: [["scikit-learn: Plot Ridge coefficients as a function of the regularization", "https://scikit-learn.org/stable/auto_examples/linear_model/plot_ridge_path.html"], ["scikit-learn: Lasso model selection: AIC-BIC / cross-validation", "https://scikit-learn.org/stable/auto_examples/linear_model/plot_lasso_model_selection.html"], ["scikit-learn: L1-based models for Sparse Signals", "https://scikit-learn.org/stable/auto_examples/linear_model/plot_lasso_and_elasticnet.html"]],
  });
  D("logistic-regression", {
    basics: [
      "Compute a weighted sum of the features, then squash it to between 0 and 1 with the sigmoid. The result is a probability; you choose the threshold that turns it into a decision.",
      "The boundary between the classes is a straight line (or plane). Each coefficient adds to the log-odds, so exponentiating it gives an odds ratio.",
    ],
    math: [
      R`$$ p = \sigma(z) = \frac{1}{1+e^{-z}}, \quad z = \beta_0 + \beta^\top x \qquad\Longleftrightarrow\qquad \ln\frac{p}{1-p} = z $$`,
      "The coefficients minimize log loss, which punishes confident mistakes hardest:",
      R`$$ L = -\frac1n\sum_i\left[y_i\ln p_i + (1-y_i)\ln(1-p_i)\right], \qquad \nabla_\beta L = \frac1n X^\top(p-y) $$`,
      "## By hand",
      R`Intercept $-3$, coefficient $0.5$ per hour studied, 8 hours: $z = 1$ and $p = 1/(1+e^{-1}) = 0.731$.`,
      R`If the student passes, the loss is $-\ln 0.731 = 0.313$; if not, $-\ln 0.269 = 1.313$. Each extra hour multiplies the odds of passing by $e^{0.5} = 1.65$.`,
    ],
    run: [["scikit-learn: Decision Boundaries of Multinomial and One-vs-Rest Logistic Regression", "https://scikit-learn.org/stable/auto_examples/linear_model/plot_logistic_multinomial.html"], ["scikit-learn: L1 Penalty and Sparsity in Logistic Regression", "https://scikit-learn.org/stable/auto_examples/linear_model/plot_logistic_l1_l2_sparsity.html"], ["TensorFlow: Logistic regression for binary classification with Core APIs", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/guide/core/logistic_regression_core.ipynb"]],
  });
  D("knn", {
    basics: [
      "There's no training: keep the data, find the k closest points to a new case, and take their vote or average.",
      "k sets the smoothness. k = 1 follows every point, noise included; a large k blurs real detail. Because everything depends on distance, unscaled features with big numbers take over.",
    ],
    math: [
      R`$$ d_2(a,b) = \sqrt{\sum_j (a_j-b_j)^2} \qquad d_1(a,b) = \sum_j |a_j-b_j| $$`,
      R`From $(0,0)$ to $(3,4)$: Euclidean 5, Manhattan 7.`,
      "## Why many features hurt",
      R`To capture 1% of points spread evenly in a cube with $d$ features, the neighborhood needs edges of length $0.01^{1/d}$. For $d = 2$ that's 0.10 of the range. For $d = 50$ it's 0.91, so the "nearest" neighbors aren't near.`,
    ],
    run: [["scikit-learn: Nearest Neighbors Classification", "https://scikit-learn.org/stable/auto_examples/neighbors/plot_classification.html"]],
  });
  D("svm", {
    basics: [
      "Of all the lines that separate two classes, pick the one with the widest empty strip around it. Only the points on the edge of the strip, the support vectors, decide where it goes.",
      "Real classes overlap, so C sets the price of points on the wrong side. Kernels measure similarity as if the data had been mapped into a higher-dimensional space, which gives curved boundaries without computing the mapping.",
    ],
    math: [
      R`$$ \min_{w,b}\ \tfrac12\lVert w\rVert^2 + C\sum_i \max\!\left(0,\ 1 - y_i(w^\top x_i + b)\right), \qquad y_i\in\{-1,+1\} $$`,
      R`The margin is $2/\lVert w\rVert$ wide, so a small $w$ means a wide margin. The second term is the hinge loss.`,
      R`$$ \text{RBF kernel: } K(a,b) = e^{-\gamma\lVert a-b\rVert^2} $$`,
      "## By hand",
      R`For $w = (3,4)$, $\lVert w\rVert = 5$ and the margin is $0.4$. A positive point scoring $0.3$ is on the right side but inside the margin: its hinge loss is $0.7$.`,
      R`With $\gamma = 0.5$, two points at distance 2 have similarity $e^{-2} = 0.135$. A larger $\gamma$ makes similarity fall off faster and the boundary more wiggly.`,
    ],
    run: [["scikit-learn: RBF SVM parameters", "https://scikit-learn.org/stable/auto_examples/svm/plot_rbf_parameters.html"], ["scikit-learn: SVM: Maximum margin separating hyperplane", "https://scikit-learn.org/stable/auto_examples/svm/plot_separating_hyperplane.html"], ["In depth: support vector machines", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/05.07-Support-Vector-Machines.ipynb"]],
  });
  D("naive-bayes", {
    basics: [
      "Use Bayes' theorem to turn 'how often does this word appear in spam?' into 'how likely is this message to be spam?'. The naive part is assuming the features are independent within each class.",
      "That is almost never true, yet the ranking of classes is often still right. The probabilities themselves tend to be pushed toward 0 and 1, so calibrate them before you use them.",
    ],
    math: [
      R`$$ P(c\mid x) \propto P(c)\prod_j P(x_j\mid c) \qquad \hat c = \arg\max_c\left[\ln P(c) + \sum_j \ln P(x_j\mid c)\right] $$`,
      "Libraries add logs because multiplying many small numbers underflows to zero.",
      "## By hand",
      "40% of messages are spam. 'free' is in 50% of spam and 10% of the rest; 'meeting' is in 10% of spam and 40% of the rest. A message contains both:",
      R`$$ \text{spam: } 0.4\times0.5\times0.1 = 0.020 \qquad \text{not spam: } 0.6\times0.1\times0.4 = 0.024 $$`,
      R`$$ P(\text{spam}) = \frac{0.020}{0.020+0.024} = 0.455 $$`,
      "## Smoothing",
      R`$$ P(x_j\mid c) = \frac{\text{count}(x_j,c)+\alpha}{\text{count}(c)+\alpha\,|V|} $$`,
      R`Without $\alpha$, one word never seen in a class would force that class's probability to zero. $|V|$ is the vocabulary size.`,
    ],
    run: [["In depth: naive Bayes classification", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/05.05-Naive-Bayes.ipynb"]],
  });
  D("decision-tree", {
    basics: [
      "Ask a series of yes/no questions about single features. At each step the tree tries every feature and threshold and keeps the split that leaves the two sides purest.",
      "It's greedy: it takes the best split now and never looks ahead. Left alone it grows until every leaf is pure and memorizes the training data, so limit depth or leaf size, or prune.",
    ],
    math: [
      R`$$ \text{Gini} = 1-\sum_k p_k^2 \qquad \text{Entropy} = -\sum_k p_k\log_2 p_k $$`,
      R`$$ \text{gain} = I(\text{parent}) - \frac{n_L}{n}I(\text{left}) - \frac{n_R}{n}I(\text{right}) $$`,
      R`$p_k$ is the share of class $k$ in the node, and $I$ is whichever impurity you use.`,
      "## By hand",
      "A node has 6 yes and 4 no. A split sends 5 yes to the left, and 1 yes with 4 no to the right.",
      R`Gini: parent $1-0.6^2-0.4^2 = 0.48$; left $0$; right $1-0.2^2-0.8^2 = 0.32$. Gain $= 0.48 - 0.5\times0 - 0.5\times0.32 = 0.32$.`,
      R`Entropy: parent $0.971$; left $0$; right $0.722$. Gain $= 0.971 - 0.361 = 0.610$ bits.`,
      "The tree computes this for every candidate split and keeps the largest. For regression, the variance of the target replaces the impurity.",
    ],
    run: [["scikit-learn: Plot the decision surface of decision trees trained on the iris dataset", "https://scikit-learn.org/stable/auto_examples/tree/plot_iris_dtc.html"], ["scikit-learn: Post pruning decision trees with cost complexity pruning", "https://scikit-learn.org/stable/auto_examples/tree/plot_cost_complexity_pruning.html"], ["scikit-learn: Understanding the decision tree structure", "https://scikit-learn.org/stable/auto_examples/tree/plot_unveil_tree_structure.html"], ["Decision trees (Géron)", "https://colab.research.google.com/github/ageron/handson-ml3/blob/main/06_decision_trees.ipynb"]],
  });

  // ───────────────────────── Ensembles ─────────────────────────
  D("random-forest", {
    basics: [
      "One deep tree is accurate on average but changes a lot with the training sample. Grow hundreds, each on a random resample of the rows and considering a random subset of features at each split, then average them.",
      "Averaging cancels errors only when the trees disagree. The random feature subsets are there to stop every tree from starting with the same strong feature.",
    ],
    math: [
      R`$$ \operatorname{Var}(\text{average of } B \text{ trees}) = \rho\,\sigma^2 + \frac{1-\rho}{B}\,\sigma^2 $$`,
      R`$\sigma^2$ is one tree's variance and $\rho$ the correlation between trees. More trees shrink only the second term; lower correlation shrinks the first.`,
      R`With $\rho = 0.3$ and $B = 100$, the variance is $0.3 + 0.7/100 = 0.307$ of a single tree's.`,
      "## Free validation from out-of-bag rows",
      R`$$ P(\text{row not drawn}) = \left(1-\tfrac1n\right)^n \to e^{-1} = 0.368 $$`,
      "Each tree never sees about 37% of the rows, so those rows can test it.",
    ],
    run: [["scikit-learn: Feature importances with a forest of trees", "https://scikit-learn.org/stable/auto_examples/ensemble/plot_forest_importances.html"], ["scikit-learn: OOB Errors for Random Forests", "https://scikit-learn.org/stable/auto_examples/ensemble/plot_ensemble_oob.html"], ["Ensembles and random forests (Géron)", "https://colab.research.google.com/github/ageron/handson-ml3/blob/main/07_ensemble_learning_and_random_forests.ipynb"]],
  });
  D("gradient-boosting", {
    basics: [
      "Build small trees one after another, each trained on what the model so far still gets wrong. Add each one at a small step size.",
      "A forest reduces variance by averaging independent trees. Boosting reduces bias by correcting itself, so it can overfit if you keep going. Use early stopping.",
    ],
    math: [
      R`$$ F_m(x) = F_{m-1}(x) + \eta\,h_m(x), \qquad h_m \text{ fitted to } -\frac{\partial L(y,F)}{\partial F}\Big|_{F=F_{m-1}} $$`,
      R`For squared error the negative gradient is the residual $y - F_{m-1}(x)$. For log loss it's $y - p$. $\eta$ is the learning rate.`,
      "## By hand",
      R`Targets 10, 20, 30. Start from the mean, $F_0 = 20$: residuals $-10, 0, 10$.`,
      R`Suppose the first tree fits those exactly. With $\eta = 0.1$ the predictions become 19, 20, 21 and the residuals $-9, 0, 9$. After $m$ rounds $0.9^m$ of the error is left: 35% after 10 rounds.`,
      "XGBoost and LightGBM also use the second derivative of the loss and add penalties on leaf values.",
    ],
    run: [["scikit-learn: Gradient Boosting regression", "https://scikit-learn.org/stable/auto_examples/ensemble/plot_gradient_boosting_regression.html"], ["scikit-learn: Early stopping in Gradient Boosting", "https://scikit-learn.org/stable/auto_examples/ensemble/plot_gradient_boosting_early_stopping.html"], ["scikit-learn: Comparing Random Forests and Histogram Gradient Boosting models", "https://scikit-learn.org/stable/auto_examples/ensemble/plot_forest_hist_grad_boosting_comparison.html"]],
  });

  // ───────────────────────── Clustering & dimensionality ─────────────────────────
  D("kmeans", {
    basics: [
      "Pick k starting centers. Assign each point to its nearest center, move each center to the average of its points, and repeat until nothing changes.",
      "It always converges, but to a result that depends on the starting centers, so it's run several times. It assumes round clusters of similar size, because distance to a center is all it knows.",
    ],
    math: [
      R`$$ \min_{\mu,\,c}\ \sum_i \lVert x_i-\mu_{c(i)}\rVert^2 $$`,
      "## By hand",
      "Points 1, 2, 9, 10 with starting centers 1 and 2.",
      R`Round 1: groups $\{1\}$ and $\{2,9,10\}$, so the centers move to 1 and 7. Round 2: 2 is now closer to 1, giving $\{1,2\}$ and $\{9,10\}$ with centers 1.5 and 9.5. Round 3: nothing changes. The total squared distance is $4\times0.5^2 = 1.0$.`,
      "## Silhouette",
      R`$$ s = \frac{b-a}{\max(a,b)} $$`,
      R`$a$ is a point's average distance to its own cluster and $b$ to the nearest other one. For point 1: $a = 1$, $b = 8.5$, $s = 0.88$. Near 1 is good; below 0 means it probably belongs elsewhere.`,
    ],
    run: [["scikit-learn: Selecting the number of clusters with silhouette analysis on KMeans clustering", "https://scikit-learn.org/stable/auto_examples/cluster/plot_kmeans_silhouette_analysis.html"], ["scikit-learn: Demonstration of k-means assumptions", "https://scikit-learn.org/stable/auto_examples/cluster/plot_kmeans_assumptions.html"], ["In depth: k-means", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/05.11-K-Means.ipynb"]],
  });
  D("dbscan", {
    basics: [
      "A cluster is a dense region. A point with enough neighbors within eps is a core point; core points within reach of each other join up, and anything not reachable from one is noise.",
      "You don't choose the number of clusters, and shapes can be anything. HDBSCAN looks at all distances at once, which handles clusters of different densities.",
    ],
    math: [
      R`$$ N_\varepsilon(p) = \{q : d(p,q)\le\varepsilon\} \qquad p \text{ is a core point if } |N_\varepsilon(p)| \ge \text{min\_samples} $$`,
      "The count includes the point itself.",
      "## By hand",
      R`Points 1, 2, 3, 10 with $\varepsilon = 1$ and min_samples = 3. Point 2 has neighbors $\{1,2,3\}$, so it's a core point. Points 1 and 3 have only two each, but they're reachable from 2, so they join as border points. Point 10 is noise.`,
    ],
    run: [["scikit-learn: Demo of DBSCAN clustering algorithm", "https://scikit-learn.org/stable/auto_examples/cluster/plot_dbscan.html"], ["scikit-learn: Demo of HDBSCAN clustering algorithm", "https://scikit-learn.org/stable/auto_examples/cluster/plot_hdbscan.html"], ["scikit-learn: Comparing different clustering algorithms on toy datasets", "https://scikit-learn.org/stable/auto_examples/cluster/plot_cluster_comparison.html"]],
  });
  D("hierarchical", {
    basics: [
      "Start with every point as its own cluster and keep merging the closest two until one remains. The dendrogram records every merge, and cutting it at a height gives you the clusters.",
      "Linkage defines 'closest'. Single uses the nearest pair and tends to make chains; complete uses the farthest pair; Ward picks the merge that adds the least spread, giving compact clusters.",
    ],
    math: [
      R`$$ \Delta_{\text{Ward}}(A,B) = \frac{|A|\,|B|}{|A|+|B|}\,\lVert\mu_A-\mu_B\rVert^2 $$`,
      "That is how much the total within-cluster squared distance rises if A and B merge.",
      R`Two single points 2 apart: $\frac{1\cdot1}{2}\times4 = 2$. Two clusters of 10 with the same gap between centers: $\frac{100}{20}\times4 = 20$. Ward puts off merging big clusters.`,
    ],
    run: [["scikit-learn: Plot Hierarchical Clustering Dendrogram", "https://scikit-learn.org/stable/auto_examples/cluster/plot_agglomerative_dendrogram.html"], ["scikit-learn: Comparing different hierarchical linkage methods on toy datasets", "https://scikit-learn.org/stable/auto_examples/cluster/plot_linkage_comparison.html"]],
  });
  D("gmm", {
    basics: [
      "Assume the data came from several bell-shaped clouds and work out their centers, shapes and sizes. Each point gets a probability of belonging to each one instead of a hard label.",
      "Fitting alternates two steps (expectation-maximization): given the clouds, compute the membership probabilities; given the memberships, update the clouds. K-means is roughly the special case with equal round clouds and hard memberships.",
    ],
    math: [
      R`$$ p(x) = \sum_k \pi_k\,\mathcal N(x\mid\mu_k,\Sigma_k) \qquad r_{ik} = \frac{\pi_k\,\mathcal N(x_i\mid\mu_k,\Sigma_k)}{\sum_j\pi_j\,\mathcal N(x_i\mid\mu_j,\Sigma_j)} $$`,
      R`Then update: $\mu_k = \sum_i r_{ik}x_i / \sum_i r_{ik}$, and the same weighted averages give $\Sigma_k$ and $\pi_k$.`,
      "## By hand",
      R`Two equal components, $\mathcal N(0,1)$ and $\mathcal N(4,1)$. At $x = 1$ the densities are 0.2420 and 0.0044, so the membership in the first is $0.2420/0.2464 = 0.982$.`,
      "## Choosing the number of components",
      R`$$ \text{BIC} = p\ln n - 2\ln\hat L \qquad (p = \text{number of parameters; lower is better}) $$`,
    ],
    run: [["scikit-learn: Gaussian Mixture Model Selection", "https://scikit-learn.org/stable/auto_examples/mixture/plot_gmm_selection.html"], ["scikit-learn: GMM covariances", "https://scikit-learn.org/stable/auto_examples/mixture/plot_gmm_covariances.html"], ["In depth: Gaussian mixture models", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/05.12-Gaussian-Mixtures.ipynb"]],
  });
  D("pca", {
    basics: [
      "Rotate the axes so the first points along the direction where the data varies most, the second along the most of what's left, and so on. Keep the first few and drop the rest.",
      "Directions are chosen for variance, not usefulness: a low-variance direction can still be the one that predicts your target. Scale the features first, or the one with the largest units becomes component 1.",
    ],
    math: [
      R`$$ C = \frac{1}{n-1}X_c^\top X_c, \qquad C v_j = \lambda_j v_j, \qquad \text{scores} = X_c V $$`,
      R`$X_c$ is the centered data. The eigenvectors $v_j$ are the new axes and $\lambda_j$ is the variance along each.`,
      "## By hand",
      R`$$ C = \begin{pmatrix}2&1\\1&2\end{pmatrix} \;\Rightarrow\; \det\begin{pmatrix}2-\lambda&1\\1&2-\lambda\end{pmatrix} = (2-\lambda)^2-1 = 0 \;\Rightarrow\; \lambda = 3,\ 1 $$`,
      R`The first axis is $(1,1)/\sqrt2$ and explains $3/(3+1) = 75\%$ of the variance.`,
      "In practice libraries use the singular value decomposition of the centered data, which gives the same axes more accurately.",
    ],
    run: [["scikit-learn: Principal Component Analysis (PCA) on Iris Dataset", "https://scikit-learn.org/stable/auto_examples/decomposition/plot_pca_iris.html"], ["In depth: principal component analysis", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/05.09-Principal-Component-Analysis.ipynb"]],
  });
  D("tsne-umap", {
    basics: [
      "Both make a 2D map that keeps neighbors together. t-SNE turns distances into neighbor probabilities and moves the points until the map's probabilities match. UMAP does something similar on a graph of nearest neighbors and is usually faster.",
      "Local neighborhoods are meaningful. Distances between clusters, cluster sizes and empty space mostly aren't. Run several settings before believing a pattern.",
    ],
    math: [
      "t-SNE minimizes the mismatch between the neighbor probabilities in the data, P, and in the map, Q:",
      R`$$ \text{KL}(P\Vert Q) = \sum_{i\ne j}p_{ij}\ln\frac{p_{ij}}{q_{ij}}, \qquad q_{ij}\propto\left(1+\lVert y_i-y_j\rVert^2\right)^{-1} $$`,
      R`The heavy tail of $q$ lets moderately distant points sit far apart on the map, which prevents crowding.`,
      R`$$ \text{perplexity} = 2^{H(P_i)} $$`,
      R`It's a smooth count of effective neighbors. If a point spreads its probability evenly over 30 others, the entropy is $\log_2 30$ and the perplexity is 30.`,
    ],
    run: [["scikit-learn: t-SNE: The effect of various perplexity values on the shape", "https://scikit-learn.org/stable/auto_examples/manifold/plot_t_sne_perplexity.html"], ["scikit-learn: Comparison of Manifold Learning methods", "https://scikit-learn.org/stable/auto_examples/manifold/plot_compare_methods.html"]],
  });

  // ───────────────────────── Evaluation ─────────────────────────
  D("classification-metrics", {
    basics: [
      "Every metric comes from four counts: true and false positives, true and false negatives. Precision asks 'of those I flagged, how many were right?'; recall asks 'of the real ones, how many did I catch?'.",
      "Moving the threshold trades one for the other. ROC and precision-recall curves show every threshold at once; pick your working point from what each kind of mistake costs.",
    ],
    math: [
      R`$$ \text{precision} = \frac{TP}{TP+FP} \quad \text{recall} = \frac{TP}{TP+FN} \quad F_1 = \frac{2\,P R}{P+R} $$`,
      "## By hand",
      "1,000 transactions, 60 fraudulent. The model flags 50, and 40 of those are fraud: TP 40, FP 10, FN 20, TN 930.",
      R`Precision $40/50 = 0.80$; recall $40/60 = 0.667$; $F_1 = 0.727$. Accuracy is $970/1000 = 0.97$, but flagging nothing at all would score 0.94.`,
      "## What ROC AUC means",
      R`$$ \text{AUC} = P(\text{score of a random positive} > \text{score of a random negative}) $$`,
    ],
    run: [["scikit-learn: Precision-Recall", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_precision_recall.html"], ["scikit-learn: Multiclass Receiver Operating Characteristic (ROC)", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_roc.html"], ["scikit-learn: Evaluate the performance of a classifier with Confusion Matrix", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_confusion_matrix.html"]],
  });
  D("regression-metrics", {
    basics: [
      "MAE is the typical miss in the target's own units. RMSE is too, but squaring first makes large misses count for more. R² compares you with always predicting the average.",
      "Pick the metric that matches the cost. If being off by 10 is exactly twice as bad as being off by 5, use MAE; if it's much worse, use RMSE.",
    ],
    math: [
      R`$$ \text{MAE} = \frac1n\sum|y_i-\hat y_i| \quad \text{RMSE} = \sqrt{\frac1n\sum(y_i-\hat y_i)^2} \quad R^2 = 1-\frac{\sum(y_i-\hat y_i)^2}{\sum(y_i-\bar y)^2} $$`,
      "## By hand",
      R`True 3, 5, 8; predicted 2, 5, 10. The errors are 1, 0 and −2. MAE $= 3/3 = 1.0$, RMSE $= \sqrt{5/3} = 1.29$, $R^2 = 1 - 5/12.67 = 0.605$.`,
      "R² can be negative on test data: that means worse than predicting the average.",
    ],
  });
  D("hyperparameter-tuning", {
    basics: [
      "Parameters are learned from data; hyperparameters are set beforehand (tree depth, learning rate). Tuning trains with many settings and compares validation scores.",
      "Random search usually beats a grid for the same budget, because only a few settings matter and a grid keeps retrying the same values of those. The best score you find is optimistic, since you picked it; confirm it on untouched data.",
    ],
    math: [
      "## Why 60 random trials go a long way",
      R`$$ P(\text{at least one trial in the best } 5\%) = 1-0.95^{n} $$`,
      R`For $n = 60$ that's $0.954$, however many hyperparameters there are.`,
      R`A grid with 5 values for each of 4 settings needs $5^4 = 625$ fits, times the number of folds.`,
    ],
    run: [["scikit-learn: Comparing randomized search and grid search for hyperparameter estimation", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_randomized_search.html"], ["scikit-learn: Successive Halving Iterations", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_successive_halving_iterations.html"], ["TensorFlow: Introduction to the Keras Tuner", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/keras/keras_tuner.ipynb"]],
  });
  D("imbalanced", {
    basics: [
      "When positives are rare, a model can look accurate by ignoring them. Start with the right metric (precision-recall, not accuracy), then the right threshold, and only then think about resampling.",
      "Class weights make a mistake on the rare class cost more in training. Resampling has a similar effect by changing how often the rows appear. Both distort the predicted probabilities.",
    ],
    math: [
      "## Balanced class weights",
      R`$$ w_c = \frac{n}{K\,n_c} $$`,
      R`With 950 negatives and 50 positives ($K = 2$): $w_{+} = 1000/(2\times50) = 10$ and $w_{-} = 0.526$. Each class now carries the same total weight.`,
      "## The threshold that minimizes cost",
      R`$$ t^* = \frac{C_{FP}}{C_{FP}+C_{FN}} $$`,
      R`If missing a fraud costs 9 times as much as a false alarm, flag anything above $1/(1+9) = 0.10$. This needs calibrated probabilities.`,
    ],
    run: [["scikit-learn: Post-tuning the decision threshold for cost-sensitive learning", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_cost_sensitive_learning.html"], ["scikit-learn: Post-hoc tuning the cut-off point of decision function", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_tuned_decision_threshold.html"], ["TensorFlow: Classification on imbalanced data", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/structured_data/imbalanced_data.ipynb"]],
  });
  D("feature-importance", {
    basics: [
      "Permutation importance shuffles one column and measures how much the score drops. If nothing changes, the model wasn't relying on it.",
      "Impurity importance comes free with tree models but favors features with many distinct values and is computed on training data. Prefer permutation on held-out rows.",
    ],
    math: [
      R`$$ \text{importance}_j = s - \frac1K\sum_{k=1}^{K}s_{k,j} $$`,
      R`$s$ is the held-out score and $s_{k,j}$ the score after the $k$-th shuffle of column $j$.`,
      R`Accuracy 0.90, and after three shuffles 0.80, 0.78 and 0.82: importance $= 0.90 - 0.80 = 0.10$.`,
      "Two copies of the same feature cover for each other, so both can look unimportant.",
    ],
    run: [["scikit-learn: Permutation Importance vs Random Forest Feature Importance (MDI)", "https://scikit-learn.org/stable/auto_examples/inspection/plot_permutation_importance.html"], ["scikit-learn: Permutation Importance with Multicollinear or Correlated Features", "https://scikit-learn.org/stable/auto_examples/inspection/plot_permutation_importance_multicollinear.html"]],
  });
  D("calibration-conformal", {
    basics: [
      "A calibrated model means what it says: of the cases given 70%, about 70% happen. Ranking well and being calibrated are separate skills, and calibration can be fixed afterwards.",
      "Conformal prediction wraps any model to give ranges with a coverage guarantee. It looks at how wrong the model was on held-out data and makes the interval that wide. The guarantee holds on average over cases, provided new data behaves like the calibration data.",
    ],
    math: [
      R`$$ \text{Brier} = \frac1n\sum(p_i-y_i)^2 $$`,
      "## Split conformal",
      R`Compute $s_i = |y_i-\hat y_i|$ on $n$ calibration rows and take the`,
      R`$$ \lceil (n+1)(1-\alpha)\rceil \text{-th smallest score, } \hat q \qquad \text{interval: } \hat y \pm \hat q $$`,
      R`With $n = 99$ and $\alpha = 0.1$ that's the 90th smallest error. If it's 4.2, every prediction becomes $\hat y \pm 4.2$ and at least 90% of new cases fall inside, on average.`,
    ],
    run: [["scikit-learn: Probability Calibration curves", "https://scikit-learn.org/stable/auto_examples/calibration/plot_calibration_curve.html"], ["scikit-learn: Comparison of Calibration of Classifiers", "https://scikit-learn.org/stable/auto_examples/calibration/plot_compare_calibration.html"]],
  });

  // ───────────────────────── Explainable & responsible AI ─────────────────────────
  D("shap", {
    basics: [
      "Treat the prediction as a payout and the features as players. A feature's SHAP value is its average contribution over every order in which the features could have been added.",
      "The values add up exactly: average prediction plus all contributions equals this prediction. Doing it exactly takes exponential time, so TreeSHAP uses the tree structure and other versions sample.",
    ],
    math: [
      R`$$ \phi_i = \sum_{S\subseteq F\setminus\{i\}}\frac{|S|!\,(|F|-|S|-1)!}{|F|!}\left[v(S\cup\{i\})-v(S)\right] $$`,
      R`$v(S)$ is the expected prediction when only the features in $S$ are known.`,
      "## By hand with two features",
      R`$v(\varnothing)=10$, $v(A)=14$, $v(B)=12$, $v(A,B)=20$.`,
      R`$$ \phi_A = \tfrac12(14-10)+\tfrac12(20-12) = 6 \qquad \phi_B = \tfrac12(12-10)+\tfrac12(20-14) = 4 $$`,
      R`Check: $10+6+4 = 20$. The two interact (together they add 10, separately 4 and 2), and the extra 4 is shared equally.`,
    ],
    run: [["An introduction to explainable AI with Shapley values", "https://colab.research.google.com/github/shap/shap/blob/main/notebooks/overviews/An%20introduction%20to%20explainable%20AI%20with%20Shapley%20values.ipynb"], ["SHAP: diabetes regression", "https://colab.research.google.com/github/shap/shap/blob/main/notebooks/tabular_examples/model_agnostic/Diabetes%20regression.ipynb"]],
  });
  D("lime", {
    basics: [
      "Zoom in on one prediction. Make many slightly changed copies of the case, ask the model about each, weight them by closeness to the original, and fit a small linear model to the answers.",
      "It explains that neighborhood only. The result depends on how the copies are made and on what counts as close, so rerun it with another seed to see whether the story holds.",
    ],
    math: [
      R`$$ \xi(x) = \arg\min_{g\in G}\ \sum_{z}\pi_x(z)\left(f(z)-g(z)\right)^2 + \Omega(g), \qquad \pi_x(z) = e^{-d(x,z)^2/\sigma^2} $$`,
      R`$f$ is the black box, $g$ the simple model, $\pi_x$ the closeness weight and $\Omega(g)$ a penalty that keeps $g$ short.`,
      R`A copy at distance $\sigma$ gets weight $e^{-1} = 0.37$; one at $2\sigma$ gets $0.018$ and hardly counts.`,
    ],
    run: [["LIME: continuous and categorical features", "https://colab.research.google.com/github/marcotcr/lime/blob/master/doc/notebooks/Tutorial%20-%20continuous%20and%20categorical%20features.ipynb"], ["LIME: text, two classes", "https://colab.research.google.com/github/marcotcr/lime/blob/master/doc/notebooks/Lime%20-%20basic%20usage,%20two%20class%20case.ipynb"]],
  });
  D("pdp-ice", {
    basics: [
      "Set one feature to a value for every row, average the predictions, and repeat across a range of values. The curve is the model's average response to that feature.",
      "ICE draws one line per row. If the lines have different shapes, the average is hiding an interaction.",
    ],
    math: [
      R`$$ \widehat{PD}_j(v) = \frac1n\sum_{i=1}^n \hat f\!\left(v,\ x_{i,-j}\right) $$`,
      R`$x_{i,-j}$ is row $i$ with every feature except $j$ left as it was.`,
      "## When the average misleads",
      R`Suppose $\hat f = x_1x_2$ and $x_2$ is $-1$ for half the rows and $+1$ for the rest. The partial dependence on $x_1$ is flat at 0, while every ICE line has slope $\pm1$.`,
      "If features are correlated, setting one alone creates impossible rows (a 200 cm tall, 40 kg person), and the curve includes the model's guesses about them.",
    ],
    run: [["scikit-learn: Partial Dependence and Individual Conditional Expectation Plots", "https://scikit-learn.org/stable/auto_examples/inspection/plot_partial_dependence.html"]],
  });
  D("surrogate", {
    basics: [
      "Train a simple model, such as a shallow tree, to predict what the complex model predicts (not the true labels). Then read the simple one.",
      "It's only as good as its fidelity. If the copy agrees with the original 80% of the time, the explanation is wrong about the other 20%, and you don't know which.",
    ],
    math: [
      R`$$ R^2_{\text{fidelity}} = 1-\frac{\sum\left(\hat f(x_i)-g(x_i)\right)^2}{\sum\left(\hat f(x_i)-\overline{\hat f}\right)^2} $$`,
      R`This is ordinary $R^2$ with the black box's output $\hat f(x_i)$ in place of the truth, and the surrogate $g(x_i)$ in place of the prediction. Measure it on held-out rows.`,
    ],
  });
  D("counterfactuals", {
    basics: [
      "Look for the smallest realistic change that would flip the decision: 'approved if income were 4,000 higher'. People find this easier to act on than a list of feature weights.",
      "Constraints make it useful. Age can't go down, some changes need others, and several different routes are better than one.",
    ],
    math: [
      R`$$ x' = \arg\min_{x'}\ \underbrace{\lambda\left(f(x')-y'\right)^2}_{\text{reach the target}} + \underbrace{d(x,x')}_{\text{change little}} $$`,
      "## By hand, for a linear score",
      R`A loan needs a score of at least 0. This applicant scores $-0.6$ and the weight on income (in thousands) is $0.15$. Changing income alone takes $0.6/0.15 = 4$ thousand more.`,
    ],
    run: [["DiCE: getting started", "https://colab.research.google.com/github/interpretml/DiCE/blob/main/docs/source/notebooks/DiCE_getting_started.ipynb"]],
  });
  D("integrated-gradients", {
    basics: [
      "A gradient tells you what matters right at this input, but where the output has leveled off it's near zero even for the features that caused it. Integrated gradients averages the gradient along a path from a blank baseline to the input.",
      "The attributions add up to the change in output from baseline to input. The baseline is a real choice (black image, padding token, average row) and changes the answer.",
    ],
    math: [
      R`$$ \text{IG}_i(x) = (x_i-x'_i)\int_0^1\frac{\partial F\!\left(x'+\alpha(x-x')\right)}{\partial x_i}\,d\alpha \qquad \sum_i\text{IG}_i = F(x)-F(x') $$`,
      "## By hand",
      R`$F(x) = x^2$, input 3, baseline 0. The gradient along the path is $2\cdot3\alpha$, so $\text{IG} = 3\int_0^1 6\alpha\,d\alpha = 9 = F(3)-F(0)$.`,
      R`In code the integral becomes an average over 50 or so steps. The gap between the sum of attributions and $F(x)-F(x')$ tells you whether you used enough.`,
    ],
    run: [["TensorFlow: Integrated gradients", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/interpretability/integrated_gradients.ipynb"], ["Captum: Titanic interpretation", "https://colab.research.google.com/github/meta-pytorch/captum/blob/master/tutorials/Titanic_Basic_Interpret.ipynb"]],
  });
  D("fairness", {
    basics: [
      "Fairness metrics compare error or selection rates between groups. They encode different ideas of fair, and when base rates differ they generally can't all hold at once, so choosing one is a policy decision and not a modeling one.",
      "Dropping the sensitive column doesn't make a model fair: other columns can stand in for it. You need the column to measure the problem.",
    ],
    math: [
      R`$$ \text{demographic parity difference} = P(\hat y=1\mid A=a)-P(\hat y=1\mid A=b) $$`,
      R`$$ \text{equal opportunity: } P(\hat y=1\mid y=1,A=a) = P(\hat y=1\mid y=1,A=b) $$`,
      "## By hand",
      R`45 of 100 selected in one group, 30 of 100 in the other. The difference is 0.15 and the ratio is $0.30/0.45 = 0.67$, under the 0.8 used in the US four-fifths guideline.`,
    ],
  });

  // ───────────────────────── Specialized topics ─────────────────────────
  D("arima", {
    basics: [
      "Three ideas in one model. AR: today depends on recent values. I: difference the series to remove a trend. MA: today depends on recent forecast errors. SARIMA repeats all three at the seasonal lag.",
      "It needs a series whose behavior doesn't drift (stationary) after differencing. Prediction intervals widen with the horizon because uncertainty accumulates.",
    ],
    math: [
      R`$$ y'_t = c + \sum_{i=1}^{p}\phi_i\,y'_{t-i} + \sum_{j=1}^{q}\theta_j\,\varepsilon_{t-j} + \varepsilon_t \qquad y' = \text{series differenced } d \text{ times} $$`,
      "## By hand: AR(1)",
      R`$y_t = 0.8\,y_{t-1}+\varepsilon_t$ and the last value is 10. The forecasts are 8, 6.4, 5.12, …, decaying to the mean of 0.`,
      R`The forecast variance grows: $\sigma^2$, then $\sigma^2(1+0.8^2) = 1.64\,\sigma^2$, up to a ceiling of $\sigma^2/(1-0.8^2) = 2.78\,\sigma^2$.`,
    ],
    run: [["statsmodels: SARIMAX introduction", "https://www.statsmodels.org/stable/examples/notebooks/generated/statespace_sarimax_stata.html"], ["statsmodels: ARMA: sunspots data", "https://www.statsmodels.org/stable/examples/notebooks/generated/tsa_arma_0.html"], ["statsmodels: Forecasting in statsmodels", "https://www.statsmodels.org/stable/examples/notebooks/generated/statespace_forecasting.html"]],
  });
  D("ts-ml", {
    basics: [
      "Turn forecasting into ordinary regression: the target is a future value and the features are what you knew by then (lags, rolling averages, calendar, holidays).",
      "Split by time, always. A random split lets the model learn from the future. Tree models can't predict beyond the range they were trained on, so difference or detrend a growing series first.",
    ],
    math: [
      R`$$ \hat y_{t+h} = f\!\left(y_t,\ y_{t-1},\ \dots,\ y_{t-k},\ \text{calendar}_{t+h}\right) $$`,
      "## Recursive or direct",
      R`Recursive: one model for $h = 1$, feeding its own forecasts back in (errors compound). Direct: a separate model for each $h$ (more training, no compounding).`,
      R`A feature for horizon $h$ may only use data up to $t$. For a 7-day forecast, the most recent usable lag is 7.`,
    ],
    run: [["scikit-learn: Lagged features for time series forecasting", "https://scikit-learn.org/stable/auto_examples/applications/plot_time_series_lagged_features.html"], ["TensorFlow: Time series forecasting", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/structured_data/time_series.ipynb"], ["Keras: Timeseries forecasting for weather prediction", "https://keras.io/examples/timeseries/timeseries_weather_forecasting/"]],
  });
  D("forecast-baselines", {
    basics: [
      "A forecast is only useful if it beats something free. Naive repeats the last value, seasonal naive repeats last season, and both are surprisingly hard to beat.",
      "Exponential smoothing (ETS) keeps running estimates of level, trend and season and updates each a little with every new value. Backtesting replays history: train up to a date, forecast, move the date forward, repeat.",
    ],
    math: [
      R`$$ \ell_t = \alpha\,y_t + (1-\alpha)\,\ell_{t-1} $$`,
      R`The level was 100, today's value is 120 and $\alpha = 0.3$: the new level, and the forecast, is $0.3\times120+0.7\times100 = 106$.`,
      R`$$ \text{MASE} = \frac{\text{MAE of your forecast}}{\text{MAE of the one-step naive forecast on the training data}} $$`,
      "Below 1, your errors are smaller than the naive method's were. It has no units, so you can average it across series.",
    ],
    run: [["statsmodels: Exponential smoothing", "https://www.statsmodels.org/stable/examples/notebooks/generated/exponential_smoothing.html"], ["statsmodels: ETS models", "https://www.statsmodels.org/stable/examples/notebooks/generated/ets.html"]],
  });
  D("tfidf", {
    basics: [
      "Represent each document as word counts, then weight words that are frequent here but rare elsewhere. Word order is lost ('dog bites man' equals 'man bites dog'), though pairs of words recover a little.",
      "With a linear classifier on top this is fast, readable and a hard baseline to beat for topic classification.",
    ],
    math: [
      R`$$ \text{tfidf}(t,d) = \text{tf}(t,d)\times\left(\ln\frac{1+n}{1+\text{df}(t)}+1\right) $$`,
      R`This is scikit-learn's default. $n$ is the number of documents and $\text{df}(t)$ how many contain the term. Each row is then scaled to length 1.`,
      "## By hand",
      R`Four documents. A word in one of them has idf $\ln(5/2)+1 = 1.92$; a word in all four has $\ln(5/5)+1 = 1$.`,
    ],
    run: [["scikit-learn: Classification of text documents using sparse features", "https://scikit-learn.org/stable/auto_examples/text/plot_document_classification_20newsgroups.html"], ["scikit-learn: Sample pipeline for text feature extraction and evaluation", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_grid_search_text_feature_extraction.html"]],
  });
  D("hf-transformers", {
    basics: [
      "A pretrained transformer has already learned a language from a huge amount of text. You reuse it as it is, or fine-tune it on your labels for a few passes.",
      "Encoders (BERT) read the whole text at once: classification, tagging, embeddings. Decoders (GPT) see only what came before and generate. Encoder-decoders (T5) map one sequence to another. The pages under Transformers explain the inside.",
    ],
    math: [
      "The last layer produces one raw score (logit) per class, and softmax turns the scores into probabilities:",
      R`$$ p_k = \frac{e^{z_k}}{\sum_j e^{z_j}} $$`,
      R`Logits $(2.0,\ 0.5)$ give $e^{2} = 7.39$ and $e^{0.5} = 1.65$, so $p = (0.818,\ 0.182)$.`,
    ],
    run: [["Fine-tune a model on text classification", "https://colab.research.google.com/github/huggingface/notebooks/blob/main/examples/text_classification.ipynb"], ["LLM course: fine-tuning with the Trainer", "https://colab.research.google.com/github/huggingface/notebooks/blob/main/course/en/chapter3/section3.ipynb"], ["Hugging Face LLM course: Behind the pipeline", "https://huggingface.co/learn/llm-course/chapter2/2"]],
  });
  D("isolation-forest", {
    basics: [
      "Cut the data at random: pick a feature, pick a split value, repeat. Unusual points end up alone after a few cuts, while points in a crowd take many. The average number of cuts is the score.",
      "It never models what normal looks like, so it's fast and copes with many features. Local outlier factor instead asks whether a point is sparse compared with its own neighbors, which catches outliers near dense clusters.",
    ],
    math: [
      R`$$ s(x,n) = 2^{-\mathbb{E}[h(x)]/c(n)}, \qquad c(n) = 2H(n-1)-\frac{2(n-1)}{n} $$`,
      R`$h(x)$ is the number of cuts needed to isolate $x$, $c(n)$ the average for $n$ points, and $H$ the harmonic number.`,
      "## By hand",
      R`For the usual subsample of 256, $c = 10.25$. A point isolated after 5 cuts on average scores $2^{-5/10.25} = 0.71$; one that takes the average 10.25 scores 0.5.`,
      "scikit-learn's score_samples returns the negative of this, so lower means stranger there.",
    ],
    run: [["scikit-learn: IsolationForest example", "https://scikit-learn.org/stable/auto_examples/ensemble/plot_isolation_forest.html"], ["scikit-learn: Outlier detection with Local Outlier Factor (LOF)", "https://scikit-learn.org/stable/auto_examples/neighbors/plot_lof_outlier_detection.html"]],
  });
  D("recommenders", {
    basics: [
      "Collaborative filtering uses only who liked what: people who agreed before will probably agree again. Matrix factorization learns a short list of hidden tastes for each user and each item, and matches them.",
      "It can't say anything about a new user or item with no history (the cold start). Fall back on popularity or on item descriptions there.",
    ],
    math: [
      R`$$ \hat r_{ui} = \mu + b_u + b_i + p_u^\top q_i \qquad \min\sum_{(u,i)\ \text{seen}}(r_{ui}-\hat r_{ui})^2 + \lambda\left(\lVert p_u\rVert^2+\lVert q_i\rVert^2+b_u^2+b_i^2\right) $$`,
      "## By hand",
      R`Average rating 3.5. This user rates 0.2 above average, this film gets 0.4 below. Tastes $p = (1,\ 0.5)$ and $q = (0.5,\ 0.6)$ match with $0.5+0.3 = 0.8$. The prediction is $3.5+0.2-0.4+0.8 = 4.1$.`,
    ],
  });
  D("survival", {
    basics: [
      "You want time until an event, but for some people it hasn't happened yet. They're censored: you know only that it's longer than what you've seen. Dropping them, or treating today as the event, biases the answer.",
      "Kaplan-Meier estimates the share still going at each time. Cox regression adds features and reports hazard ratios, assuming each feature multiplies the risk by the same factor at all times.",
    ],
    math: [
      R`$$ \hat S(t) = \prod_{t_i\le t}\left(1-\frac{d_i}{n_i}\right) \qquad h(t\mid x) = h_0(t)\,e^{\beta^\top x} $$`,
      R`$d_i$ is the number of events at time $t_i$ and $n_i$ how many were still at risk just before.`,
      "## By hand",
      R`10 customers. Month 1: 2 leave, $S = 8/10 = 0.80$. One then drops out of the study (censored). Month 3: 1 of the remaining 7 leaves, $S = 0.80\times6/7 = 0.686$.`,
      R`In a Cox model, $\beta = 0.7$ gives a hazard ratio of $e^{0.7} = 2.01$: about twice the risk at any moment.`,
    ],
  });

  // ───────────────────────── Deep learning & AI ─────────────────────────
  D("pytorch-mlp", {
    basics: [
      "Each layer computes weighted sums and applies a simple nonlinearity. Without the nonlinearity, any stack of layers would collapse into one linear model.",
      "Training repeats four steps for each batch: predict, measure the loss, compute gradients, step the weights. The code below spells them out, and every PyTorch project has this loop somewhere.",
    ],
    math: [
      R`$$ h^{(1)} = \text{ReLU}(W^{(1)}x+b^{(1)}), \quad h^{(2)} = \text{ReLU}(W^{(2)}h^{(1)}+b^{(2)}), \quad z = W^{(3)}h^{(2)}+b^{(3)} $$`,
      "## How many parameters?",
      R`A layer from $m$ to $n$ units has $n(m+1)$. For the 30 → 64 → 32 → 1 network below: $1{,}984+2{,}080+33 = 4{,}097$. The training set has 426 rows, which is why it uses dropout and weight decay.`,
      "The gradients are worked through under Backpropagation from Scratch.",
    ],
    alt: [["Keras", R`# The same network in Keras: fit() replaces the hand-written loop
import keras
from keras import layers
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

keras.utils.set_random_seed(0)
X, y = load_breast_cancer(return_X_y=True)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, stratify=y, random_state=0)
scaler = StandardScaler().fit(X_tr)
X_tr, X_te = scaler.transform(X_tr), scaler.transform(X_te)

model = keras.Sequential([
    keras.Input(shape=(X_tr.shape[1],)),
    layers.Dense(64, activation="relu"), layers.Dropout(0.2),
    layers.Dense(32, activation="relu"),
    layers.Dense(1),                                   # logits, as in the PyTorch version
])
model.compile(optimizer=keras.optimizers.AdamW(1e-3, weight_decay=1e-4),
              loss=keras.losses.BinaryCrossentropy(from_logits=True),
              metrics=[keras.metrics.BinaryAccuracy(threshold=0.0)])
model.fit(X_tr, y_tr, epochs=30, batch_size=32, verbose=0)
print("test accuracy:", round(model.evaluate(X_te, y_te, verbose=0)[1], 3))`],
    ["scikit-learn", R`# The same idea in scikit-learn: shortest code, CPU only, few options
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

X, y = load_breast_cancer(return_X_y=True)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, stratify=y, random_state=0)
model = make_pipeline(StandardScaler(),
                      MLPClassifier(hidden_layer_sizes=(64, 32), alpha=1e-4, max_iter=300, random_state=0))
print("test accuracy:", round(model.fit(X_tr, y_tr).score(X_te, y_te), 3))`]],
    run: [["PyTorch: Quickstart", "https://docs.pytorch.org/tutorials/beginner/basics/quickstart_tutorial.html"], ["PyTorch: What is torch.nn really?", "https://docs.pytorch.org/tutorials/beginner/nn_tutorial.html"], ["TensorFlow: Basic classification: Classify images of clothing", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/keras/classification.ipynb"], ["scikit-learn: Varying regularization in Multi-layer Perceptron", "https://scikit-learn.org/stable/auto_examples/neural_networks/plot_mlp_alpha.html"]],
  });
  D("cnn", {
    basics: [
      "A small filter slides over the image and responds wherever its pattern appears. The same weights are used everywhere, so a cat in the corner and a cat in the middle look alike, and far fewer weights are needed than with a dense layer.",
      "Early layers learn edges, later ones textures and parts. Pooling shrinks the map, so each later unit sees more of the image.",
    ],
    math: [
      R`$$ (I * K)[i,j] = \sum_{m,n}I[i+m,\ j+n]\,K[m,n] \qquad \text{output size} = \left\lfloor\frac{W-K+2P}{S}\right\rfloor+1 $$`,
      R`$W$ input width, $K$ kernel size, $P$ padding, $S$ stride.`,
      "## Sizes in the code below",
      R`Conv, 8 pixels, kernel 3, padding 1: $(8-3+2)/1+1 = 8$. After pooling, 4. After the second round, 2, so 32 channels of $2\times2$ give the 128 inputs to the linear layer.`,
      R`The first convolution has $16\,(3\cdot3\cdot1+1) = 160$ weights. A dense layer from the 64 pixels to an output of the same size (1,024) would need 66,560.`,
      "## One filter response",
      R`$$ \begin{pmatrix}0&0&1\\0&0&1\\0&0&1\end{pmatrix}\odot\begin{pmatrix}-1&0&1\\-1&0&1\\-1&0&1\end{pmatrix}\ \text{sums to } 3 $$`,
      "A strong response: the patch goes from dark to bright, and the filter detects vertical edges. A patch of all ones would give 0.",
    ],
    alt: [["Keras", R`import keras
from keras import layers
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split

keras.utils.set_random_seed(0)
X, y = load_digits(return_X_y=True)
X = (X / 16.0).reshape(-1, 8, 8, 1).astype("float32")      # Keras puts channels last by default
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=0)

model = keras.Sequential([
    keras.Input(shape=(8, 8, 1)),
    layers.Conv2D(16, 3, padding="same", activation="relu"), layers.MaxPooling2D(2),
    layers.Conv2D(32, 3, padding="same", activation="relu"), layers.MaxPooling2D(2),
    layers.Flatten(), layers.Dense(64, activation="relu"), layers.Dense(10),
])
model.compile(optimizer=keras.optimizers.Adam(3e-3),
              loss=keras.losses.SparseCategoricalCrossentropy(from_logits=True), metrics=["accuracy"])
model.fit(X_tr, y_tr, epochs=15, batch_size=64, verbose=0)
print("test accuracy:", round(model.evaluate(X_te, y_te, verbose=0)[1], 3))`]],
    run: [["PyTorch: Training a Classifier", "https://docs.pytorch.org/tutorials/beginner/blitz/cifar10_tutorial.html"], ["TensorFlow: Convolutional Neural Network (CNN)", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/images/cnn.ipynb"], ["Keras: Simple MNIST convnet", "https://keras.io/examples/vision/mnist_convnet/"]],
  });
  D("lstm", {
    basics: [
      "A recurrent network reads one step at a time and carries a summary forward. In a plain one, the training signal shrinks at every step back, so it forgets quickly. The LSTM adds a separate memory with gates that decide what to erase, store and reveal.",
      "Steps must run in order, which is slow on a GPU. Transformers process the whole sequence at once and have replaced LSTMs for most language work; small sensor and time-series problems are still a fair fit.",
    ],
    math: [
      R`$$ f_t = \sigma(W_f[h_{t-1},x_t]+b_f) \quad i_t = \sigma(W_i[h_{t-1},x_t]+b_i) \quad o_t = \sigma(W_o[h_{t-1},x_t]+b_o) $$`,
      R`$$ c_t = f_t\odot c_{t-1}+i_t\odot\tanh(W_c[h_{t-1},x_t]+b_c) \qquad h_t = o_t\odot\tanh(c_t) $$`,
      R`$f$, $i$ and $o$ are the forget, input and output gates, each between 0 and 1. The memory $c_t$ is updated by adding, not by repeated multiplication.`,
      "## Why that matters",
      R`If each step scales the signal by 0.9, after 50 steps $0.9^{50} = 0.005$ is left. A forget gate held near 1 (say 0.99) keeps $0.99^{50} = 0.61$.`,
    ],
    alt: [["Keras", R`# Same idea in Keras: classify noisy sine waves as slow or fast
import keras
import numpy as np
from keras import layers

keras.utils.set_random_seed(0)
rng = np.random.default_rng(0)
n, steps = 1200, 40
y = rng.integers(0, 2, n)
freq = np.where(y == 1, 2.0, 1.0) + rng.normal(0, 0.15, n)
t = np.linspace(0, 2 * np.pi, steps)
X = np.sin(freq[:, None] * t + rng.uniform(0, 6.28, (n, 1))) + rng.normal(0, 0.3, (n, steps))
X = X[..., None].astype("float32")                         # (samples, time steps, features)

model = keras.Sequential([keras.Input(shape=(steps, 1)), layers.LSTM(32), layers.Dense(1)])
model.compile(optimizer=keras.optimizers.Adam(5e-3), loss=keras.losses.BinaryCrossentropy(from_logits=True),
              metrics=[keras.metrics.BinaryAccuracy(threshold=0.0)])
model.fit(X[:1000], y[:1000], epochs=15, batch_size=32, verbose=0)
print("test accuracy:", round(model.evaluate(X[1000:], y[1000:], verbose=0)[1], 3))`]],
    run: [["PyTorch: NLP From Scratch: Classifying Names with a Character-Level RNN", "https://docs.pytorch.org/tutorials/intermediate/char_rnn_classification_tutorial.html"], ["TensorFlow: Time series forecasting", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/structured_data/time_series.ipynb"], ["Keras: Bidirectional LSTM on IMDB", "https://keras.io/examples/nlp/bidirectional_lstm_imdb/"]],
  });
  D("llm-api", {
    basics: [
      "A language model predicts the next token over and over. The API is stateless: you send the whole conversation every time, and you pay for what goes in and what comes out.",
      "For anything a program will read, ask for JSON that matches a schema and still validate it. The format can be guaranteed; whether the content is right can't.",
    ],
    math: [
      R`$$ \text{cost} = \frac{\text{input tokens}\times p_{\text{in}}+\text{output tokens}\times p_{\text{out}}}{10^6} $$`,
      R`With example prices of 3 (in) and 15 (out) dollars per million tokens, a call with 2,000 in and 300 out costs $0.0060+0.0045 = 0.0105$ dollars, or about 105 dollars for 10,000 calls. Check your provider's current prices.`,
    ],
    run: [["Claude cookbook: classification (needs an API key)", "https://colab.research.google.com/github/anthropics/claude-cookbooks/blob/main/capabilities/classification/guide.ipynb"], ["Claude cookbook: JSON output (needs an API key)", "https://colab.research.google.com/github/anthropics/claude-cookbooks/blob/main/misc/how_to_enable_json_mode.ipynb"]],
  });
  D("embeddings", {
    basics: [
      "An embedding is a list of numbers placed so that texts with similar meaning end up close together. The model learned this from pairs that belong together and pairs that don't.",
      "Closeness means whatever the model was trained on. A question and its answer may or may not be neighbors, so choose a model built for search if you're searching.",
    ],
    math: [
      R`$$ \cos(a,b) = \frac{a\cdot b}{\lVert a\rVert\,\lVert b\rVert} $$`,
      R`$a = (1,2)$, $b = (2,1)$: the dot product is 4 and both lengths are $\sqrt5$, so the similarity is $4/5 = 0.8$. If vectors are already scaled to length 1, the dot product alone is enough.`,
      "## Memory",
      R`One million vectors of 384 numbers at 4 bytes each take $1.54$ GB.`,
    ],
    run: [["LLM course: semantic search with FAISS", "https://colab.research.google.com/github/huggingface/notebooks/blob/main/course/en/chapter5/section6_pt.ipynb"]],
  });
  D("rag", {
    basics: [
      "Two systems in a row: a search engine that finds passages, and a language model that answers from them. Build and measure them separately, because a good writer can't rescue the wrong passages.",
      "Chunking matters more than it looks. Too small and the answer is cut in half; too large and it's buried. Splitting on headings beats splitting on length. There's a complete build with evaluation under Projects.",
    ],
    math: [
      "## Measuring the search half",
      R`$$ \text{recall@}k = \frac{\text{questions with the right passage in the top }k}{\text{all questions}} \qquad \text{MRR} = \frac1Q\sum_{q}\frac{1}{\text{rank}_q} $$`,
      R`The right passage was found at ranks 1, 3, not at all, and 2. Recall@3 is $3/4 = 0.75$ and MRR is $(1+\tfrac13+0+\tfrac12)/4 = 0.458$.`,
      R`Recall is a ceiling: if the answer is only in that passage, the system can't be right more than 75% of the time except by luck or memory.`,
    ],
    run: [["Claude cookbook: RAG with evaluation (needs an API key)", "https://colab.research.google.com/github/anthropics/claude-cookbooks/blob/main/capabilities/retrieval_augmented_generation/guide.ipynb"]],
  });

  // ───────────────────────── MLOps ─────────────────────────
  D("save-models", {
    basics: [
      "A fitted model is a Python object. Saving it freezes its numbers but not the code that reads them, so a different library version may fail to load it or quietly behave differently. Store the versions beside it.",
      "Pickle and joblib files can run code when opened. Only load ones you trust; formats such as ONNX, skops and safetensors avoid that.",
    ],
  });
  D("serve-fastapi", {
    basics: [
      "Serving puts the model behind a URL: JSON in, prediction out. Load the model once at startup, not on every request.",
      "Most production bugs are about input. A schema that rejects bad types and impossible values gives the caller a clear error in place of a confident wrong answer.",
    ],
    math: [
      R`$$ \text{requests in progress} = \text{arrival rate}\times\text{time per request} $$`,
      R`Little's law: 50 requests a second at 40 ms each means 2 in progress on average, so you need more than 2 workers, plus room for peaks.`,
    ],
  });
  D("reproducibility", {
    basics: [
      "Same code, same data, same versions, same seed: change any one and the result can move. Record all four with every result you might have to defend.",
      "A seed gives you the same run again, not a trustworthy one. If changing the seed changes your conclusion, the conclusion is noise. Report the spread over several seeds.",
    ],
  });
  D("drift", {
    basics: [
      "Data drift: the inputs changed (new customers, a new sensor). Concept drift: the relationship changed (the same behavior now means something else). Only true labels can confirm the second.",
      "Drift isn't automatically damage. Use input checks as an early warning and watch the real error once labels arrive.",
    ],
    math: [
      "## Population stability index",
      R`$$ \text{PSI} = \sum_{b}(a_b-e_b)\ln\frac{a_b}{e_b} $$`,
      R`$e_b$ and $a_b$ are the shares in bin $b$ at training time and now.`,
      R`A 50/50 split that becomes 60/40: $0.1\ln1.2+(-0.1)\ln0.8 = 0.0182+0.0223 = 0.041$, below the 0.1 often used as "no real change".`,
    ],
  });
  D("mlflow-tracking", {
    basics: [
      "Each training run records its settings, scores and files, so 'which version was that?' has an answer months later.",
      "Log what you'd need to repeat or explain the run: parameters, metrics, the data version, the code commit and the model itself.",
    ],
  });
  D("xai-overview", {
    basics: [
      "Decide what you need to know, then choose the tool: overall behavior (global) or one decision (local), and whether a simpler model would remove the need. White-Box vs Black-Box Models compares the options directly.",
    ],
    run: [["SHAP: be careful with causal readings", "https://colab.research.google.com/github/shap/shap/blob/main/notebooks/overviews/Be%20careful%20when%20interpreting%20predictive%20models%20in%20search%20of%20causal%20insights.ipynb"]],
  });
})();
