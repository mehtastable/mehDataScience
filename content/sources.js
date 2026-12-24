// Per-claim sources: SOURCES[entryId] = [[claim, source label, url], ...]
// Every URL here was opened and checked against the claim in December 2026.
// Claims with no source the site could find are worded as rules of thumb in the entries instead.
const SOURCES = {
  // ---------- Data ----------
  "pandas-essentials": [
    ["pandas 3 makes Copy-on-Write the only mode, so chained assignment never changes the original; use .loc", "pandas migration guide", "https://pandas.pydata.org/docs/user_guide/migration.html#chained-assignment"],
    ["pandas 3 stores text in a dedicated \"str\" dtype by default", "pandas migration guide", "https://pandas.pydata.org/docs/user_guide/migration.html"],
  ],
  "groupby": [["groupby drops NaN keys by default (dropna=True)", "pandas: groupby user guide", "https://pandas.pydata.org/docs/user_guide/groupby.html"]],
  "merge-join": [["merge() can check key cardinality with validate= and flag row origin with indicator=", "pandas: merge, join, concatenate", "https://pandas.pydata.org/docs/user_guide/merging.html"]],
  "reshape": [["pivot() needs unique index/column pairs; use pivot_table() to aggregate duplicates", "pandas: reshaping", "https://pandas.pydata.org/docs/user_guide/reshaping.html"]],
  "polars": [["Polars' PDS-H benchmark (May 2025): pandas ran only at the 10 GB scale, where Polars was much faster; the post notes results depend on setup", "Polars: Updated PDS-H benchmark results", "https://pola.rs/posts/benchmarks/"]],
  "plotting": [["Bars on a linear scale should start at zero (principle of proportional ink)", "Wilke: Fundamentals of Data Visualization, ch. 17", "https://clauswilke.com/dataviz/proportional-ink.html"]],
  "outliers": [
    ["Modified z-score = 0.6745·(x − median)/MAD, with |M| > 3.5 flagged (Iglewicz & Hoaglin)", "NIST/SEMATECH e-Handbook: Detection of outliers", "https://itl.nist.gov/div898/handbook/eda/section3/eda35h.htm"],
    ["Box-plot fences at Q1 − 1.5·IQR and Q3 + 1.5·IQR mark mild outliers", "NIST/SEMATECH e-Handbook: What are outliers?", "https://itl.nist.gov/div898/handbook/prc/section1/prc16.htm"],
  ],

  // ---------- Visualization & color ----------
  "viz-choosing": [
    ["Bars should start at zero; shaded areas must be proportional to the values", "Wilke: The principle of proportional ink", "https://clauswilke.com/dataviz/proportional-ink.html"],
    ["Pie charts are hard to read because people judge angles poorly", "Data to Viz: the issue with pie charts", "https://www.data-to-viz.com/caveat/pie.html"],
    ["Dual y-axes make it hard to read two series correctly", "Datawrapper: Why not to use two axes", "https://www.datawrapper.de/blog/dualaxis"],
  ],
  "viz-bar": [["Bars on a linear scale should always start at 0", "Wilke: Fundamentals of Data Visualization, ch. 17", "https://clauswilke.com/dataviz/proportional-ink.html"]],
  "viz-model-eval": [["RocCurveDisplay / PrecisionRecallDisplay take curve_kwargs (added in scikit-learn 1.7)", "scikit-learn: RocCurveDisplay", "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.RocCurveDisplay.html"]],
  "colorblind-palettes": [
    ["Okabe–Ito hex values", "Siegal Lab (NYU): color palette", "https://siegal.bio.nyu.edu/color-palette/"],
    ["Paul Tol's bright, vibrant and muted schemes (technical note SRON/EPS/TN/09-002)", "Tol: Colour schemes (PDF)", "https://sronpersonalpages.nl/~pault/data/colourschemes.pdf"],
    ["matplotlib ships a 'tableau-colorblind10' style", "matplotlib: customizing with style sheets", "https://matplotlib.org/stable/users/explain/customizing.html"],
    ["seaborn has a built-in 'colorblind' palette", "seaborn: choosing color palettes", "https://seaborn.pydata.org/tutorial/color_palettes.html"],
    ["CVD simulation uses the Machado et al. (2009) model", "Machado, Oliveira & Fernandes (2009)", "https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html"],
  ],
  "colormaps": [["viridis became matplotlib's default colormap in 2.0, replacing jet", "matplotlib: changes to the default style (2.0)", "https://matplotlib.org/3.4.1/users/dflt_style_changes.html"]],

  // ---------- Statistics & causal ----------
  "confidence-intervals": [
    ["A 95% CI is a property of the procedure, not a 95% probability that this interval holds the true value", "Greenland et al. (2016), Eur J Epidemiol", "https://pmc.ncbi.nlm.nih.gov/articles/PMC4877414/"],
    ["scipy.stats.bootstrap defaults to the BCa method", "SciPy: scipy.stats.bootstrap", "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.bootstrap.html"],
  ],
  "stats-formulas": [
    ["Formula syntax: C() for categoricals, : for interactions, * for main effects plus interaction", "statsmodels: fitting models using R-style formulas", "https://www.statsmodels.org/stable/example_formulas.html"],
    ["GLM supports Poisson and Negative Binomial families", "statsmodels: GLM", "https://www.statsmodels.org/stable/glm.html"],
  ],
  "diff-in-diff": [
    ["With staggered treatment timing, two-way fixed effects is a weighted average of all 2×2 DiDs and is biased when effects change over time", "Goodman-Bacon (2021), NBER WP 25018", "https://www.nber.org/papers/w25018"],
    ["Practitioner summary of the newer staggered-DiD estimators", "Roth, Sant'Anna, Bilinski & Poe (2023), arXiv", "https://arxiv.org/abs/2201.01194"],
  ],
  "propensity-scores": [
    ["Balance diagnostics with standardized differences for propensity-score models", "Austin (2011), Multivariate Behav Res", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3144483/"],
    ["Some authors use |SMD| ≤ 0.25, others 0.1: it is a convention", "SAS PSMATCH: variable balance assessment", "https://go.documentation.sas.com/api/docsets/statug/v_023/content/statug_psmatch_details22.htm"],
    ["EconML provides doubly robust estimators", "EconML documentation", "https://www.pywhy.org/EconML/"],
  ],
  "hypothesis-tests": [["multipletests supports Bonferroni and Benjamini–Hochberg (fdr_bh)", "statsmodels: multipletests", "https://www.statsmodels.org/stable/generated/statsmodels.stats.multitest.multipletests.html"]],
  "ab-testing": [
    ["Peeking at results and stopping early inflates false positives; sequential methods fix this", "Johari (2015): Continuous monitoring of online A/B tests", "https://archives.iw3c2.org/www2015/documents/proceedings/companion/p915.pdf"],
    ["Sample ratio mismatch is a symptom of data-quality bugs; check it before reading results", "Fabijan et al. (2019), Microsoft Research", "https://www.microsoft.com/en-us/research/articles/diagnosing-sample-ratio-mismatch-in-a-b-testing/"],
  ],

  // ---------- ML workflow ----------
  "split-cv": [
    ["Pipelines keep preprocessing inside each CV fold", "scikit-learn: cross-validation", "https://scikit-learn.org/stable/modules/cross_validation.html"],
    ["TimeSeriesSplit for ordered data", "scikit-learn: time series split", "https://scikit-learn.org/stable/modules/cross_validation.html#time-series-split"],
  ],
  "preprocessing-pipeline": [
    ["Pipelines help avoid leaking statistics from test data into the model", "scikit-learn: pipelines and composite estimators", "https://scikit-learn.org/stable/modules/compose.html"],
    ["Data leakage is a common pitfall", "scikit-learn: common pitfalls", "https://scikit-learn.org/stable/common_pitfalls.html"],
  ],
  "missing-values": [["add_indicator=True and KNNImputer", "scikit-learn: imputation", "https://scikit-learn.org/stable/modules/impute.html"]],
  "regularized-regression": [
    ["Lasso tends to pick one of a group of correlated features", "scikit-learn: linear models", "https://scikit-learn.org/stable/modules/linear_model.html"],
  ],
  "logistic-regression": [["scikit-learn 1.10 replaces C with alpha (= 1/C) and penalty= with l1_ratio", "scikit-learn: LogisticRegression", "https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LogisticRegression.html"]],
  "knn": [["Nearest-neighbor methods suffer from the curse of dimensionality", "scikit-learn: nearest neighbors", "https://scikit-learn.org/stable/modules/neighbors.html"]],
  "svm": [
    ["SVC fit time is between O(n_features·n²) and O(n_features·n³); LinearSVC scales almost linearly", "scikit-learn: SVM complexity", "https://scikit-learn.org/stable/modules/svm.html#complexity"],
    ["Scaling the data is highly recommended for SVMs", "scikit-learn: SVM tips on practical use", "https://scikit-learn.org/stable/modules/svm.html#tips-on-practical-use"],
  ],
  "naive-bayes": [
    ["Works well for document classification and spam filtering; predict_proba outputs shouldn't be taken too seriously", "scikit-learn: naive Bayes", "https://scikit-learn.org/stable/modules/naive_bayes.html"],
    ["GaussianNB pushes probabilities toward 0 and 1", "scikit-learn: probability calibration", "https://scikit-learn.org/stable/modules/calibration.html"],
  ],
  "decision-tree": [["Trees overfit and are unstable; min_samples_leaf=5 is a suggested starting value", "scikit-learn: decision trees, tips on practical use", "https://scikit-learn.org/stable/modules/tree.html#tips-on-practical-use"]],
  "random-forest": [["Impurity-based importances are biased toward high-cardinality features", "scikit-learn: ensembles", "https://scikit-learn.org/stable/modules/ensemble.html"]],
  "gradient-boosting": [
    ["Tree-based models remain state-of-the-art on medium-sized (~10k rows) tabular data in a 45-dataset benchmark", "Grinsztajn, Oyallon & Varoquaux (2022), NeurIPS", "https://arxiv.org/abs/2207.08815"],
    ["HistGradientBoosting handles NaN natively, early-stops by default above 10,000 samples, and is orders of magnitude faster than GradientBoosting on large data", "scikit-learn: histogram-based gradient boosting", "https://scikit-learn.org/stable/modules/ensemble.html#histogram-based-gradient-boosting"],
  ],
  "dbscan": [
    ["min_samples ≈ 2 × dimensionality is a heuristic from the DBSCAN authors", "Schubert et al. (2017), ACM TODS: DBSCAN Revisited, Revisited", "https://doi.org/10.1145/3068335"],
    ["HDBSCAN needs no eps and handles varying density; added in scikit-learn 1.3", "scikit-learn 1.3 release highlights", "https://scikit-learn.org/stable/auto_examples/release_highlights/plot_release_highlights_1_3_0.html"],
  ],
  "hierarchical": [["Agglomerative clustering is expensive without a connectivity matrix because it considers every possible merge", "scikit-learn: hierarchical clustering", "https://scikit-learn.org/stable/modules/clustering.html#hierarchical-clustering"]],
  "gmm": [["Use BIC to choose the number of components", "scikit-learn: Gaussian mixtures", "https://scikit-learn.org/stable/modules/mixture.html"]],
  "pca": [["A float n_components (variance fraction) is documented for svd_solver='full'", "scikit-learn: PCA", "https://scikit-learn.org/stable/modules/generated/sklearn.decomposition.PCA.html"]],
  "tsne-umap": [
    ["Perplexity between 5 and 50; reduce to ~50 dims with PCA first", "scikit-learn: TSNE", "https://scikit-learn.org/stable/modules/generated/sklearn.manifold.TSNE.html"],
    ["Cluster sizes and distances between clusters in t-SNE plots may mean nothing", "Wattenberg, Viégas & Johnson (2016), Distill", "https://distill.pub/2016/misread-tsne/"],
  ],
  "classification-metrics": [["TunedThresholdClassifierCV tunes the decision threshold (added in scikit-learn 1.5)", "scikit-learn 1.5 release highlights", "https://scikit-learn.org/stable/auto_examples/release_highlights/plot_release_highlights_1_5_0.html"]],
  "regression-metrics": [["root_mean_squared_error was added in scikit-learn 1.4", "scikit-learn: root_mean_squared_error", "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.root_mean_squared_error.html"]],
  "hyperparameter-tuning": [
    ["Random search is more efficient than grid search when few parameters matter (Bergstra & Bengio, 2012)", "scikit-learn: tuning hyper-parameters", "https://scikit-learn.org/stable/modules/grid_search.html"],
    ["Successive halving (HalvingGridSearchCV) is experimental", "scikit-learn: successive halving", "https://scikit-learn.org/stable/modules/grid_search.html#searching-for-optimal-parameters-with-successive-halving"],
  ],
  "feature-importance": [["Permutation importance can mislead with correlated features", "scikit-learn: permutation importance", "https://scikit-learn.org/stable/modules/permutation_importance.html"]],
  "arima": [
    ["ADF null hypothesis: a unit root (non-stationary); result_object=False keeps the tuple return", "statsmodels: adfuller", "https://www.statsmodels.org/stable/generated/statsmodels.tsa.stattools.adfuller.html"],
    ["order=(p,d,q) and seasonal_order=(P,D,Q,s)", "statsmodels: ARIMA", "https://www.statsmodels.org/stable/generated/statsmodels.tsa.arima.model.ARIMA.html"],
  ],
  "isolation-forest": [["LocalOutlierFactor(novelty=True) for new data; predict returns −1 for outliers", "scikit-learn: novelty and outlier detection", "https://scikit-learn.org/stable/modules/outlier_detection.html"]],

  // ---------- Feature engineering / XAI ----------
  "feature-engineering": [["TargetEncoder cross-fits to avoid target leakage; added in scikit-learn 1.3", "scikit-learn: target encoder", "https://scikit-learn.org/stable/modules/preprocessing.html#target-encoder"]],
  "xai-overview": [["EBMs are glassbox models", "InterpretML documentation", "https://interpret.ml/docs/"]],
  "lime": [["explain_instance defaults to num_samples=5000", "lime API reference", "https://lime-ml.readthedocs.io/en/stable/lime.html"]],
  "integrated-gradients": [["attribute() defaults to n_steps=50; check the convergence delta", "Captum: IntegratedGradients", "https://captum.ai/api/integrated_gradients.html"]],

  // ---------- Deep learning & AI ----------
  "lstm": [["GRU found comparable to LSTM on music and speech tasks", "Chung et al. (2014), arXiv", "https://arxiv.org/abs/1412.3555"]],
  "llm-api": [["temperature, top_p and top_k were removed in API version 2026-10-21 and now return a 400 error", "Claude docs: API parameter deprecations", "https://platform.claude.com/docs/en/about-claude/model-deprecations"]],
  "rag": [["temperature was removed in API version 2026-10-21", "Claude docs: API parameter deprecations", "https://platform.claude.com/docs/en/about-claude/model-deprecations"]],
  "hf-transformers": [["If no model is given, pipeline() uses the task's default, which can change; pin model and revision", "Hugging Face: pipelines", "https://huggingface.co/docs/transformers/main_classes/pipelines"]],
  "save-models": [
    ["pickle/joblib can run arbitrary code on load; skops is a safer format", "scikit-learn: model persistence", "https://scikit-learn.org/stable/model_persistence.html"],
    ["Loading a model trained with a different scikit-learn version is unsupported", "scikit-learn: model persistence", "https://scikit-learn.org/stable/model_persistence.html"],
  ],
  "serve-fastapi": [["FastAPI validates the request body with Pydantic and returns a clear error for invalid data (422 in the example, as shown by running it)", "FastAPI: request body", "https://fastapi.tiangolo.com/tutorial/body/"]],
  "reproducibility": [["Controlling randomness with random_state", "scikit-learn: common pitfalls", "https://scikit-learn.org/stable/common_pitfalls.html#controlling-randomness"]],
  "drift": [["PSI cut-offs 0.10 and 0.25 are an industry rule of thumb with no statistical basis; the right cut-off depends on sample size and bins", "Yurdakul & Naranjo (2020), J. Risk Model Validation", "https://www.risk.net/journal-of-risk-model-validation/7725371/statistical-properties-of-the-population-stability-index"]],
  // ---------- Added December 22, 2026 ----------
  "dates": [["dayfirst=True is not strict: pandas only prefers day-first parsing", "pandas: to_datetime", "https://pandas.pydata.org/docs/reference/api/pandas.to_datetime.html"]],
  "data-cleaning": [["to_numeric(errors='coerce') turns unparseable values into NaN", "pandas: to_numeric", "https://pandas.pydata.org/docs/reference/api/pandas.to_numeric.html"]],
  "sql-duckdb": [
    ["DataFrames in local variables can be queried by name, as if they were tables", "DuckDB: SQL on pandas", "https://duckdb.org/docs/2.0/guides/python/sql_on_pandas.html"],
    ["Query many files at once with a glob such as 'data/*.parquet'", "DuckDB: reading multiple files", "https://duckdb.org/docs/2.0/data/multiple_files/overview.html"],
  ],
  "correlation": [["Anscombe's quartet: datasets with the same means, SDs and regression line look completely different", "matplotlib gallery: Anscombe's quartet", "https://matplotlib.org/stable/gallery/specialty_plots/anscombe.html"]],
  "viz-style": [["jet's lightness varies widely, making it a poor choice; lightness changes are read as data changes better than hue changes", "matplotlib: choosing colormaps", "https://matplotlib.org/stable/users/explain/colors/colormaps.html"]],
  "viz-line": [
    ["Dual y-axes make two series easy to misread", "Datawrapper: Why not to use two axes", "https://www.datawrapper.de/blog/dualaxis"],
    ["The proportional-ink (start at zero) rule applies to bars and shaded areas", "Wilke: The principle of proportional ink", "https://clauswilke.com/dataviz/proportional-ink.html"],
  ],
  "viz-distributions": [
    ["Many different distributions can produce the same bar graph of means; show the data instead", "Weissgerber et al. (2015), PLOS Biology", "https://journals.plos.org/plosbiology/article?id=10.1371/journal.pbio.1002128"],
    ["ECDFs have no bin size or smoothing parameter; KDE assumes a smooth, unbounded distribution", "seaborn: visualizing distributions", "https://seaborn.pydata.org/tutorial/distributions.html"],
  ],
  "viz-scatter": [["Transparency, jitter, 2D histograms, hex bins and contours for overplotting", "Wilke: Handling overlapping points", "https://clauswilke.com/dataviz/overlapping-points.html"]],
  "viz-small-multiples": [["Use the same axis ranges in every panel and order panels meaningfully", "Wilke: Multi-panel figures", "https://clauswilke.com/dataviz/multi-panel-figures.html"]],
  "viz-heatmap": [["jet is a poor choice because its lightness varies unevenly; avoid red-green maps for colorblind readers", "matplotlib: choosing colormaps", "https://matplotlib.org/stable/users/explain/colors/colormaps.html"]],
  "viz-change": [["Slopegraphs for paired data", "Wilke: Paired data", "https://clauswilke.com/dataviz/visualizing-associations.html#associations-paired-data"]],
  "viz-uncertainty": [["Bars with error bars show variation and uncertainty poorly; graded bands convey uncertainty better", "Wilke: Visualizing uncertainty", "https://clauswilke.com/dataviz/visualizing-uncertainty.html"]],
  "viz-regression-diag": [["Formal tests for heteroskedasticity (Breusch-Pagan) and residual normality (Jarque-Bera)", "statsmodels: regression diagnostics", "https://www.statsmodels.org/stable/examples/notebooks/generated/regression_diagnostics.html"]],
  "viz-tables": [["No vertical lines, no lines between data rows; right-align numbers with the same decimals", "Wilke: Tables", "https://clauswilke.com/dataviz/figure-titles-captions.html#tables"]],
  "color-palette-types": [["Three uses of color: distinguish groups, represent values, highlight", "Wilke: Color scales", "https://clauswilke.com/dataviz/color-basics.html"]],
  "color-redundancy": [
    ["Text needs at least 4.5:1 contrast (3:1 for large text)", "W3C: WCAG 2.2 contrast (minimum)", "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html"],
    ["Graphics needed to understand content need at least 3:1 contrast", "W3C: WCAG 2.2 non-text contrast", "https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html"],
  ],
  "distributions": [["scipy's exponential uses scale = 1/λ", "SciPy: scipy.stats.expon", "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.expon.html"]],
  "bayesian-ab": [["Bayesian testing isn't immune to peeking: in simulation, peeking with an expected-loss rule raised wrong switches from 2.5% to 11.8%", "Robinson (2015), Variance Explained", "https://www.r-bloggers.com/2015/08/is-bayesian-ab-testing-immune-to-peeking-not-exactly/"]],
  "causal-basics": [["Confounders must be controlled; conditioning on a collider opens spurious correlations", "Cunningham: Causal Inference: The Mixtape, ch. 4 (Directed Acyclic Graphs)", "https://mixtape.scunning.com/04-directed_acyclical_graphs"]],
  "linear-regression": [
    ["Correlated features make OLS coefficients highly sensitive to small changes in the data", "scikit-learn: ordinary least squares", "https://scikit-learn.org/stable/modules/linear_model.html#ordinary-least-squares"],
    ["statsmodels OLS reports standard errors, p-values and confidence intervals", "statsmodels: linear regression", "https://www.statsmodels.org/stable/regression.html"],
  ],
  "kmeans": [
    ["K-means assumes convex, isotropic clusters; k-means++ initialization", "scikit-learn: k-means", "https://scikit-learn.org/stable/modules/clustering.html#k-means"],
    ["n_init defaults to 'auto' since scikit-learn 1.4", "scikit-learn: KMeans", "https://scikit-learn.org/stable/modules/generated/sklearn.cluster.KMeans.html"],
  ],
  "imbalanced": [
    ["class_weight='balanced' uses n_samples / (n_classes · count per class)", "scikit-learn: compute_class_weight", "https://scikit-learn.org/stable/modules/generated/sklearn.utils.class_weight.compute_class_weight.html"],
    ["Under/oversampling and SMOTE gave worse calibration and no better AUROC than no correction (logistic regression)", "van den Goorbergh et al. (2022), JAMIA", "https://academic.oup.com/jamia/article/29/9/1525/6605096"],
    ["Resampling before the split leaks; a Pipeline avoids it", "imbalanced-learn: common pitfalls", "https://imbalanced-learn.org/stable/common_pitfalls.html"],
  ],
  "ts-ml": [["TimeSeriesSplit never trains on future data; gap= drops samples between train and test", "scikit-learn: TimeSeriesSplit", "https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html"]],
  "tfidf": [["Bag-of-words ignores word order; n-grams keep some local order", "scikit-learn: text feature extraction", "https://scikit-learn.org/stable/modules/feature_extraction.html#text-feature-extraction"]],
  "pytorch-mlp": [
    ["Adam's default learning rate is 1e-3", "PyTorch: torch.optim.Adam", "https://docs.pytorch.org/docs/stable/generated/torch.optim.Adam.html"],
    ["eval() changes the behavior of modules such as Dropout and BatchNorm", "PyTorch: nn.Module.eval", "https://docs.pytorch.org/docs/stable/generated/torch.nn.Module.html"],
    ["Tree-based models beat neural nets on medium-sized tabular data", "Grinsztajn et al. (2022)", "https://arxiv.org/abs/2207.08815"],
  ],
  "shap": [
    ["SHAP values are the unique additive attribution with a set of desirable properties", "Lundberg & Lee (2017), NeurIPS", "https://arxiv.org/abs/1705.07874"],
    ["Fast exact SHAP values for tree ensembles (TreeExplainer)", "Lundberg, Erion & Lee (2018)", "https://arxiv.org/abs/1802.03888"],
    ["KernelSHAP is slow and ignores feature dependence, overweighting unlikely data points", "Molnar: Interpretable ML, SHAP", "https://christophm.github.io/interpretable-ml-book/shap.html"],
  ],
  "pdp-ice": [
    ["PDP and ICE assume the features are independent; PDPs can hide heterogeneity that ICE shows", "scikit-learn: partial dependence and ICE", "https://scikit-learn.org/stable/modules/partial_dependence.html"],
    ["ICE plots", "Goldstein et al. (2015)", "https://arxiv.org/abs/1309.6392"],
    ["ALE plots avoid PD's extrapolation with correlated features", "Apley & Zhu (2020)", "https://arxiv.org/abs/1612.08468"],
  ],
  "surrogate": [["Measure how well the surrogate replicates the black box, e.g. with R²", "Molnar: Global surrogate", "https://christophm.github.io/interpretable-ml-book/global.html"]],
  "counterfactuals": [
    ["Counterfactuals: the smallest change that gives the desired outcome, useful for contesting decisions", "Wachter, Mittelstadt & Russell (2018)", "https://arxiv.org/abs/1711.00399"],
    ["Good counterfactuals need feasibility and diversity (DiCE)", "Mothilal, Sharma & Tan (2020)", "https://arxiv.org/abs/1905.07697"],
  ],
  "feature-selection": [["Selecting features before cross-validation biases the error estimate; selection must happen inside each fold", "Ambroise & McLachlan (2002), PNAS", "https://pmc.ncbi.nlm.nih.gov/articles/PMC124442/"]],
  "recommenders": [["ALS and BPR for implicit-feedback data", "implicit library", "https://benfred.github.io/implicit/"]],
  "survival": [
    ["Dropping censored subjects, or using their durations as if final, underestimates survival", "lifelines: introduction to survival analysis", "https://lifelines.readthedocs.io/en/latest/Survival%20Analysis%20intro.html"],
    ["CoxPHFitter.check_assumptions tests proportional hazards", "lifelines: testing the proportional hazard assumption", "https://lifelines.readthedocs.io/en/latest/jupyter_notebooks/Proportional%20hazard%20assumption.html"],
  ],
  "cnn": [["Pretrained weights need the preprocessing they were trained with; torchvision bundles it as weights.transforms()", "torchvision: models and pre-trained weights", "https://docs.pytorch.org/vision/stable/models.html"]],
  "embeddings": [["With normalized embeddings, dot product can replace cosine similarity", "Sentence Transformers: semantic search", "https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html"]],
  "eda": [["ydata-profiling builds a full HTML profiling report from a DataFrame", "ydata-profiling documentation", "https://docs.profiling.ydata.ai/latest/"]],
  "viz-styler": [["Styler.format, highlight_max, bar and background_gradient", "pandas: table visualization (Styler)", "https://pandas.pydata.org/docs/user_guide/style.html"]],
  "fairness": [
    ["Demographic parity = equal selection rates; equalized odds = equal TPR and FPR; Fairlearn reports differences (0 = parity) and ratios (1 = parity)", "Fairlearn: common fairness metrics", "https://fairlearn.org/main/user_guide/assessment/common_fairness_metrics.html"],
    ["Equalized odds is stricter than demographic parity and assumes the labels measure the outcome well", "Fairlearn: common fairness metrics", "https://fairlearn.org/main/user_guide/assessment/common_fairness_metrics.html"],
    ["Except in highly constrained special cases, no method satisfies their three fairness conditions at once", "Kleinberg, Mullainathan & Raghavan (2016)", "https://arxiv.org/abs/1609.05807"],
  ],
  "calibration-conformal": [
    ["Isotonic calibration does as well as or better than sigmoid with more than ~1,000 samples, but overfits small data", "scikit-learn: probability calibration", "https://scikit-learn.org/stable/modules/calibration.html"],
    ["A lower Brier score doesn't necessarily mean better calibration", "scikit-learn: probability calibration", "https://scikit-learn.org/stable/modules/calibration.html"],
    ["Conformal sets contain the truth with a user-chosen probability, with distribution-free, non-asymptotic guarantees", "Angelopoulos & Bates (2021), arXiv", "https://arxiv.org/abs/2107.07511"],
  ],
  "forecast-baselines": [
    ["Naive and seasonal naive forecasts serve as benchmarks rather than the method of choice", "Hyndman & Athanasopoulos: Forecasting: Principles and Practice, 5.2", "https://otexts.com/fpp3/simple-methods.html"],
    ["Rolling forecasting origin: train only on data before each test point and average the errors", "Forecasting: Principles and Practice, 5.10", "https://otexts.com/fpp3/tscv.html"],
    ["MASE scales errors by the in-sample (seasonal) naive MAE; below 1 beats that benchmark", "Forecasting: Principles and Practice, 5.8", "https://otexts.com/fpp3/accuracy.html"],
    ["ExponentialSmoothing supports trend, damped_trend, seasonal and seasonal_periods; STL has period and robust options", "statsmodels: ExponentialSmoothing", "https://www.statsmodels.org/stable/generated/statsmodels.tsa.holtwinters.ExponentialSmoothing.html"],
  ],
  "data-validation": [
    ["Leakage found in 17 fields, affecting 329 papers; a taxonomy of 8 leakage types", "Kapoor & Narayanan (2023), arXiv", "https://arxiv.org/abs/2207.07048"],
    ["Fitting preprocessing on all data before splitting leaks test information", "scikit-learn: common pitfalls", "https://scikit-learn.org/stable/common_pitfalls.html"],
    ["pandera validates pandas and polars DataFrames against schemas", "pandera documentation", "https://pandera.readthedocs.io/en/stable/"],
  ],
  "mlflow-tracking": [
    ["MLflow Tracking logs parameters, code versions, metrics and output files; autolog() covers scikit-learn, XGBoost, PyTorch and more", "MLflow: tracking", "https://mlflow.org/docs/latest/ml/tracking/"],
    ["The filesystem backend is in maintenance mode; migrate to a database backend (the migration tool targets SQLite)", "MLflow: migrating from the file store", "https://mlflow.org/docs/latest/self-hosting/migrate-from-file-store"],
    ["Outside Databricks, scikit-learn models are saved with skops by default; skops_trusted_types lists types to trust", "MLflow: mlflow.sklearn API", "https://mlflow.org/docs/latest/api_reference/python_api/mlflow.sklearn.html"],
  ],

  // ---------- Added with the fundamentals and deep-learning pages ----------
  "optimizers": [["L2 regularization and weight decay are equivalent for plain SGD (after rescaling by the learning rate) but not for Adam", "Loshchilov & Hutter: Decoupled Weight Decay Regularization", "https://arxiv.org/abs/1711.05101"]],
  "lora": [["LoRA freezes the pretrained weights and trains low-rank matrices added to each transformer layer", "Hu et al.: LoRA", "https://arxiv.org/abs/2106.09685"]],
  "tokenization": [["Byte pair encoding handles rare and unknown words by splitting them into subword units", "Sennrich et al.: Neural Machine Translation of Rare Words with Subword Units", "https://arxiv.org/abs/1508.07909"]],
  "training-debugging": [
    ["A softmax classifier should start at a loss of −log(1/number of classes)", "Karpathy: A Recipe for Training Neural Networks", "https://karpathy.github.io/2019/04/25/recipe/"],
    ["If a model can't drive the loss on a tiny batch to its minimum, there's a bug", "Karpathy: A Recipe for Training Neural Networks", "https://karpathy.github.io/2019/04/25/recipe/"],
  ],
  "activations-losses": [["PyTorch's CrossEntropyLoss expects unnormalized logits, and class indices as targets in the usual case", "PyTorch: CrossEntropyLoss", "https://docs.pytorch.org/docs/stable/generated/torch.nn.CrossEntropyLoss.html"]],
  "regularization-dl": [["Dropout scales the surviving outputs by 1/(1 − p) while training", "PyTorch: Dropout", "https://docs.pytorch.org/docs/stable/generated/torch.nn.Dropout.html"]],
  "keras-workflow": [
    ["validation_split takes the last samples, before shuffling", "Keras: model training APIs", "https://keras.io/api/models/model_training_apis/"],
    ["EarlyStopping keeps the last step's weights unless restore_best_weights=True", "Keras: EarlyStopping", "https://keras.io/api/callbacks/early_stopping/"],
  ],
  "tensorflow-core": [["Python side effects inside tf.function, such as print, happen only while tracing", "TensorFlow: tf.function", "https://www.tensorflow.org/api_docs/python/tf/function"]],
  "sklearn-api": [["An estimator's __init__ should only store its arguments as attributes", "scikit-learn: developing estimators", "https://scikit-learn.org/stable/developers/develop.html"]],
  "model-comparison": [["Scores from cross-validation folds aren't independent; Nadeau and Bengio's corrected t-test adjusts the variance for that", "scikit-learn: statistical comparison of models", "https://scikit-learn.org/stable/auto_examples/model_selection/plot_grid_search_stats.html"]],
  "gaussian-process": [["Gaussian processes lose efficiency in high-dimensional spaces", "scikit-learn: Gaussian processes", "https://scikit-learn.org/stable/modules/gaussian_process.html"]],
  "lda-qda": [["LDA gives at most (classes − 1) components", "scikit-learn: LinearDiscriminantAnalysis", "https://scikit-learn.org/stable/modules/generated/sklearn.discriminant_analysis.LinearDiscriminantAnalysis.html"]],
  "tool-use": [["Workflows follow code paths set in advance; agents direct their own steps. Start with the simplest thing that works", "Anthropic: Building effective agents", "https://www.anthropic.com/engineering/building-effective-agents"]],
  "llm-security": [["Prompt injection is LLM01, first on the OWASP list for LLM applications", "OWASP Top 10 for LLM Applications", "https://genai.owasp.org/llm-top-10/"]],
};
