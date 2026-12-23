// Machine learning, specialized ML topics, deep learning basics, statistics tests.
// Each file pushes entries; see content/sections.js for the category list.

ENTRIES.push(

// ───────────────────────── Workflow & Prep ─────────────────────────
{
  id: "split-cv",
  title: "Train/Test Split & Cross-Validation",
  category: "ML Workflow",
  tags: ["holdout", "k-fold", "stratified", "leakage"],
  summary: "Estimate how a model performs on unseen data. Hold out a test set you touch once; use k-fold cross-validation on the training set for model selection.",
  when: [
    "Always — before fitting anything.",
    "Use StratifiedKFold for classification so each fold keeps the class balance.",
    "Use GroupKFold when rows from the same entity (user, patient) must not be split across folds.",
    "Use TimeSeriesSplit for temporal data (see Time Series section).",
  ],
  params: [
    ["test_size", "Fraction held out, typically 0.2–0.3."],
    ["stratify=y", "Preserve class ratios in the split."],
    ["cv / n_splits", "Number of folds; 5 is a common default."],
    ["random_state", "Fix for reproducibility."],
  ],
  pros: ["Cheap, honest estimate of generalization.", "CV gives variance across folds, not just a point estimate."],
  cons: ["CV multiplies training cost by k.", "Small datasets give noisy estimates either way."],
  gotchas: [
    "Fit scalers/encoders/imputers INSIDE the CV loop (use a Pipeline), or you leak test info into training.",
    "Don't tune hyperparameters on the test set — that's what CV is for.",
  ],
  code: `from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression

X, y = load_breast_cancer(return_X_y=True)

# 1) Hold out a final test set
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=42
)

# 2) Cross-validate on the training set only
model = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
scores = cross_val_score(model, X_train, y_train, cv=cv, scoring="accuracy")
print(f"CV accuracy: {scores.mean():.3f} ± {scores.std():.3f}")

# 3) Final fit + one-time test evaluation
model.fit(X_train, y_train)
print(f"Test accuracy: {model.score(X_test, y_test):.3f}")`,
  docs: [["scikit-learn: Cross-validation", "https://scikit-learn.org/stable/modules/cross_validation.html"]],
},
{
  id: "preprocessing-pipeline",
  title: "Preprocessing Pipeline (ColumnTransformer)",
  category: "ML Workflow",
  tags: ["scaling", "one-hot", "encoding", "pipeline", "pandas"],
  summary: "Apply different transforms to numeric and categorical columns, chained with a model, so the whole thing fits/predicts as one object and can't leak.",
  when: [
    "Any tabular dataset with mixed column types.",
    "Whenever you'll cross-validate or deploy — the pipeline carries the preprocessing with it.",
  ],
  params: [
    ["StandardScaler", "Zero mean, unit variance. Needed for distance/gradient-based models (KNN, SVM, linear, neural nets)."],
    ["OneHotEncoder(handle_unknown='ignore')", "Turns categories into binary columns; ignores unseen categories at predict time."],
    ["OrdinalEncoder", "Integer codes — fine for tree models, wrong for linear models on unordered categories."],
    ["remainder", "'drop' (default) or 'passthrough' for unlisted columns."],
  ],
  pros: ["Prevents leakage.", "One object to pickle and deploy.", "Hyperparameters of every step are tunable via GridSearchCV."],
  cons: ["Feature names after transform need get_feature_names_out() to recover."],
  gotchas: [
    "Tree-based models don't need scaling.",
    "High-cardinality categoricals (thousands of levels) blow up one-hot; consider TargetEncoder (sklearn ≥ 1.3) or grouping rare levels (min_frequency=...).",
  ],
  code: `import pandas as pd
import numpy as np
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score

rng = np.random.default_rng(0)
df = pd.DataFrame({
    "age": rng.integers(18, 70, 300).astype(float),
    "income": rng.normal(50_000, 15_000, 300),
    "city": rng.choice(["NYC", "SF", "LA"], 300),
    "plan": rng.choice(["free", "pro"], 300),
})
df.loc[::17, "age"] = np.nan                     # some missing values
y = (df["income"] > 52_000).astype(int)

numeric = ["age", "income"]
categorical = ["city", "plan"]

preprocess = ColumnTransformer([
    ("num", Pipeline([("impute", SimpleImputer(strategy="median")),
                      ("scale", StandardScaler())]), numeric),
    ("cat", OneHotEncoder(handle_unknown="ignore"), categorical),
])

clf = Pipeline([("prep", preprocess), ("model", LogisticRegression(max_iter=1000))])
print("CV accuracy:", cross_val_score(clf, df, y, cv=5).mean().round(3))

clf.fit(df, y)
print(clf.named_steps["prep"].get_feature_names_out())`,
  docs: [["scikit-learn: Pipelines & composite estimators", "https://scikit-learn.org/stable/modules/compose.html"],
         ["scikit-learn: Preprocessing", "https://scikit-learn.org/stable/modules/preprocessing.html"]],
},
{
  id: "missing-values",
  title: "Handling Missing Values",
  category: "ML Workflow",
  tags: ["imputation", "NaN", "SimpleImputer", "KNNImputer"],
  summary: "Fill or flag missing data. Simple strategies (median/most-frequent) plus a missing-indicator column are a strong, cheap baseline.",
  when: [
    "Most sklearn estimators reject NaN — impute first.",
    "HistGradientBoosting* models handle NaN natively; you can skip imputation there.",
  ],
  params: [
    ["strategy", "'mean', 'median' (robust to outliers), 'most_frequent', 'constant'."],
    ["add_indicator=True", "Adds a binary 'was missing' column — missingness itself is often predictive."],
    ["KNNImputer(n_neighbors)", "Fills from similar rows; better on correlated features, slower."],
  ],
  pros: ["Simple imputers are fast and hard to get wrong inside a Pipeline."],
  cons: ["Mean/median imputation shrinks variance and can distort correlations."],
  gotchas: [
    "Check WHY data is missing. If it's not random (e.g. high earners skip the income question), imputation can bias results.",
    "Dropping rows (df.dropna()) is fine only if few rows are affected and missingness is random.",
  ],
  code: `import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer, KNNImputer

df = pd.DataFrame({
    "height": [170, np.nan, 165, 180, np.nan, 175],
    "weight": [65, 72, np.nan, 85, 60, 78],
})
print("Missing per column:\\n", df.isna().sum())

simple = SimpleImputer(strategy="median", add_indicator=True)
print(simple.fit_transform(df))      # last 2 cols are missing-indicators

knn = KNNImputer(n_neighbors=2)
print(pd.DataFrame(knn.fit_transform(df), columns=df.columns))`,
  docs: [["scikit-learn: Imputation", "https://scikit-learn.org/stable/modules/impute.html"]],
},

// ───────────────────────── Regression ─────────────────────────
{
  id: "linear-regression",
  title: "Linear Regression",
  category: "Regression",
  tags: ["OLS", "least squares", "baseline", "interpretable", "polynomial"],
  summary: "Fits y = β₀ + β₁x₁ + … + βₙxₙ by minimizing squared error. The default first model for a continuous target.",
  when: [
    "Baseline for any regression problem.",
    "When you need interpretable coefficients.",
    "Relationship is roughly linear (or can be made so with transforms / PolynomialFeatures).",
  ],
  params: [
    ["fit_intercept", "Include β₀ (default True)."],
    ["PolynomialFeatures(degree)", "Add x², x·y … terms to capture curvature while staying linear in parameters."],
  ],
  pros: ["Fast, no tuning, interpretable.", "Closed-form solution."],
  cons: ["Underfits non-linear relationships.", "Sensitive to outliers and multicollinearity (unstable coefficients)."],
  gotchas: [
    "Coefficients are only comparable across features if features are on the same scale.",
    "For p-values and confidence intervals, use statsmodels.OLS — sklearn doesn't report them.",
  ],
  code: `from sklearn.datasets import load_diabetes
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.metrics import r2_score, mean_absolute_error

X, y = load_diabetes(return_X_y=True, as_frame=True)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=0)

lr = LinearRegression().fit(X_train, y_train)
pred = lr.predict(X_test)
print(f"R²:  {r2_score(y_test, pred):.3f}")
print(f"MAE: {mean_absolute_error(y_test, pred):.1f}")
print(dict(zip(X.columns, lr.coef_.round(1))))

# Statistical summary (p-values, CIs) with statsmodels
import statsmodels.api as sm
ols = sm.OLS(y_train, sm.add_constant(X_train)).fit()
print(ols.summary().tables[1])`,
  docs: [["scikit-learn: Ordinary Least Squares", "https://scikit-learn.org/stable/modules/linear_model.html#ordinary-least-squares"],
         ["statsmodels: OLS", "https://www.statsmodels.org/stable/regression.html"]],
},
{
  id: "regularized-regression",
  title: "Ridge, Lasso & ElasticNet",
  category: "Regression",
  tags: ["regularization", "L1", "L2", "feature selection", "penalty"],
  summary: "Linear regression with a penalty on coefficient size. Ridge (L2) shrinks; Lasso (L1) shrinks and zeros some out (built-in feature selection); ElasticNet mixes both.",
  when: [
    "Many features, or correlated features.",
    "More features than rows.",
    "Lasso when you suspect only a few features matter.",
  ],
  params: [
    ["alpha", "Penalty strength. Higher = simpler model. Tune on a log scale (1e-3 … 1e3)."],
    ["l1_ratio (ElasticNet)", "0 = Ridge, 1 = Lasso."],
    ["RidgeCV / LassoCV", "Pick alpha by built-in cross-validation."],
  ],
  pros: ["Reduces overfitting and coefficient variance.", "Lasso gives sparse, interpretable models."],
  cons: ["Still linear.", "Lasso picks one feature arbitrarily from a correlated group."],
  gotchas: ["ALWAYS scale features first — the penalty treats all coefficients equally, so scale matters."],
  code: `import numpy as np
from sklearn.datasets import load_diabetes
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import RidgeCV, LassoCV, ElasticNetCV
from sklearn.model_selection import cross_val_score

X, y = load_diabetes(return_X_y=True)
alphas = np.logspace(-3, 3, 50)

models = {
    "Ridge": make_pipeline(StandardScaler(), RidgeCV(alphas=alphas)),
    "Lasso": make_pipeline(StandardScaler(), LassoCV(alphas=alphas, max_iter=10_000)),
    "ElasticNet": make_pipeline(StandardScaler(),
                                ElasticNetCV(alphas=alphas, l1_ratio=[.1, .5, .9], max_iter=10_000)),
}
for name, m in models.items():
    r2 = cross_val_score(m, X, y, cv=5, scoring="r2").mean()
    m.fit(X, y)
    est = m[-1]
    print(f"{name:10s} R²={r2:.3f}  alpha={est.alpha_:.3g}  zero coefs={np.sum(est.coef_ == 0)}")`,
  docs: [["scikit-learn: Linear models (Ridge, Lasso, ElasticNet)", "https://scikit-learn.org/stable/modules/linear_model.html"]],
},

// ───────────────────────── Classification ─────────────────────────
{
  id: "logistic-regression",
  title: "Logistic Regression",
  category: "Classification",
  tags: ["binary", "multiclass", "probabilities", "baseline", "interpretable"],
  summary: "Linear model that outputs class probabilities via the sigmoid (or softmax for multiclass). The go-to classification baseline.",
  when: [
    "Baseline for any classification task.",
    "You need calibrated-ish probabilities or interpretable odds ratios.",
    "High-dimensional sparse data (e.g. text with TF-IDF).",
  ],
  params: [
    ["alpha", "Regularization strength (scikit-learn ≥ 1.10). Larger = stronger. Replaces C: alpha = 1/C."],
    ["l1_ratio", "Penalty type: 0 = L2 (default), 1 = L1 (sparse coefficients), in between = elastic net. Replaces the removed penalty= argument."],
    ["class_weight='balanced'", "Reweights classes for imbalanced data."],
    ["max_iter", "Raise (e.g. 1000) if you see convergence warnings."],
  ],
  pros: ["Fast, robust, interpretable (exp(coef) = odds ratio).", "Probabilistic output."],
  cons: ["Linear decision boundary.", "Needs feature engineering for interactions."],
  gotchas: ["Scale features — affects both convergence and the regularization.",
            "API change: scikit-learn 1.10 removed penalty= and deprecated C in favor of alpha (= 1/C). Older tutorials using penalty='l1' fail on current versions; use l1_ratio=1."],
  code: `import numpy as np
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report

data = load_breast_cancer()
X_train, X_test, y_train, y_test = train_test_split(
    data.data, data.target, stratify=data.target, random_state=0)

clf = make_pipeline(StandardScaler(), LogisticRegression(alpha=1.0, max_iter=1000))
clf.fit(X_train, y_train)

print(classification_report(y_test, clf.predict(X_test), target_names=data.target_names))
proba = clf.predict_proba(X_test)[:, 1]          # P(class = 1)
print("First 5 probabilities:", proba[:5].round(3))

# Top features by |coefficient| (on standardized scale)
coefs = clf[-1].coef_[0]
for i in np.argsort(np.abs(coefs))[::-1][:5]:
    print(f"{data.feature_names[i]:25s} {coefs[i]:+.2f}")`,
  docs: [["scikit-learn: Logistic regression", "https://scikit-learn.org/stable/modules/linear_model.html#logistic-regression"]],
},
{
  id: "knn",
  title: "k-Nearest Neighbors",
  category: "Classification",
  tags: ["KNN", "instance-based", "lazy", "distance", "regression"],
  summary: "Predicts by majority vote (or average, for regression) of the k closest training points. No training phase — it memorizes the data.",
  when: [
    "Small-to-medium datasets with few features.",
    "Quick non-linear baseline.",
    "Decision boundary is irregular.",
  ],
  params: [
    ["n_neighbors", "k. Small = flexible/noisy, large = smooth. Tune with CV (try odd numbers 3–31)."],
    ["weights", "'uniform' or 'distance' (closer neighbors count more)."],
    ["metric", "'minkowski' (p=2 → Euclidean), 'manhattan', 'cosine'…"],
  ],
  pros: ["Simple, no assumptions about data shape.", "Naturally multiclass."],
  cons: ["Slow predictions on large data.", "Curse of dimensionality: distances lose meaning with many features."],
  gotchas: ["Scaling is mandatory — an unscaled 'income' column will dominate 'age'."],
  code: `from sklearn.datasets import load_wine
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.neighbors import KNeighborsClassifier
from sklearn.model_selection import GridSearchCV

X, y = load_wine(return_X_y=True)
pipe = make_pipeline(StandardScaler(), KNeighborsClassifier())
grid = GridSearchCV(pipe, {
    "kneighborsclassifier__n_neighbors": range(1, 31, 2),
    "kneighborsclassifier__weights": ["uniform", "distance"],
}, cv=5)
grid.fit(X, y)
print("Best params:", grid.best_params_)
print(f"CV accuracy: {grid.best_score_:.3f}")`,
  docs: [["scikit-learn: Nearest Neighbors", "https://scikit-learn.org/stable/modules/neighbors.html"]],
},
{
  id: "svm",
  title: "Support Vector Machines",
  category: "Classification",
  tags: ["SVM", "SVC", "kernel", "RBF", "margin", "SVR"],
  summary: "Finds the boundary with the widest margin between classes. Kernels (RBF, polynomial) let it draw non-linear boundaries.",
  when: [
    "Small-to-medium datasets (rough guide: up to tens of thousands of rows) with clear margins.",
    "High-dimensional data (text, genomics) — use LinearSVC.",
  ],
  params: [
    ["C", "Penalty for misclassification. High C = tighter fit (overfit risk)."],
    ["kernel", "'rbf' (default), 'linear', 'poly'."],
    ["gamma", "RBF reach. High gamma = each point influences a small area (wiggly boundary)."],
    ["probability=True", "Enables predict_proba (slower; uses internal CV)."],
  ],
  pros: ["Effective in high dimensions.", "Strong performance on small, clean datasets."],
  cons: ["Kernel SVC fit time grows between O(n²) and O(n³) in the number of rows, so it gets slow fast on large data (use LinearSVC or SGDClassifier there).", "Must tune C and gamma together.", "Less interpretable."],
  gotchas: ["Scale features.", "Tune C and gamma jointly on a log grid."],
  code: `from sklearn.datasets import make_moons
from sklearn.model_selection import train_test_split, GridSearchCV
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

X, y = make_moons(n_samples=500, noise=0.25, random_state=0)
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=0)

pipe = make_pipeline(StandardScaler(), SVC(kernel="rbf"))
grid = GridSearchCV(pipe, {
    "svc__C": [0.1, 1, 10, 100],
    "svc__gamma": [0.01, 0.1, 1, 10],
}, cv=5)
grid.fit(X_train, y_train)
print("Best:", grid.best_params_)
print(f"Test accuracy: {grid.score(X_test, y_test):.3f}")`,
  docs: [["scikit-learn: Support Vector Machines", "https://scikit-learn.org/stable/modules/svm.html"]],
},
{
  id: "naive-bayes",
  title: "Naive Bayes",
  category: "Classification",
  tags: ["Bayes", "probabilistic", "text", "spam", "Gaussian", "Multinomial"],
  summary: "Applies Bayes' theorem assuming features are independent given the class. The assumption is usually wrong, but it works surprisingly well, especially on text.",
  when: [
    "Text classification (spam, sentiment) — MultinomialNB / ComplementNB on word counts.",
    "Very fast baseline; tiny training data.",
  ],
  params: [
    ["GaussianNB", "Continuous features assumed normal."],
    ["MultinomialNB", "Counts (word frequencies)."],
    ["BernoulliNB", "Binary features."],
    ["alpha", "Laplace smoothing so unseen words don't zero out probabilities."],
  ],
  pros: ["Extremely fast to train and predict.", "Works with little data."],
  cons: ["Probabilities are poorly calibrated (often overconfident).", "Independence assumption hurts when features interact."],
  gotchas: ["Don't trust predict_proba values literally; use CalibratedClassifierCV if you need real probabilities."],
  code: `from sklearn.datasets import load_iris
from sklearn.naive_bayes import GaussianNB, MultinomialNB
from sklearn.model_selection import cross_val_score
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.pipeline import make_pipeline

# Continuous features
X, y = load_iris(return_X_y=True)
print("GaussianNB CV acc:", cross_val_score(GaussianNB(), X, y, cv=5).mean().round(3))

# Text (word counts)
texts = ["win cash now", "limited offer win prize", "meeting at noon",
         "lunch tomorrow?", "claim your free prize", "project update attached"]
labels = [1, 1, 0, 0, 1, 0]   # 1 = spam
spam = make_pipeline(CountVectorizer(), MultinomialNB(alpha=1.0)).fit(texts, labels)
print(spam.predict(["free cash prize", "see you at the meeting"]))`,
  docs: [["scikit-learn: Naive Bayes", "https://scikit-learn.org/stable/modules/naive_bayes.html"]],
},
{
  id: "decision-tree",
  title: "Decision Tree",
  category: "Classification",
  tags: ["CART", "tree", "interpretable", "rules", "regression"],
  summary: "Learns a flowchart of if/else splits on features. Easy to read, but a single tree overfits easily — the building block for random forests and boosting.",
  when: [
    "You need human-readable rules.",
    "Mixed feature types, non-linear interactions.",
    "As a teaching/diagnostic tool before moving to ensembles.",
  ],
  params: [
    ["max_depth", "Most important control on overfitting. Try 3–10."],
    ["min_samples_leaf", "Minimum rows per leaf; larger = smoother."],
    ["ccp_alpha", "Cost-complexity pruning strength."],
    ["criterion", "'gini' or 'entropy' (classification); 'squared_error' (regression)."],
  ],
  pros: ["Interpretable, no scaling needed.", "Handles non-linearity and interactions automatically."],
  cons: ["High variance — small data changes produce very different trees.", "Usually beaten by ensembles."],
  gotchas: ["An unconstrained tree will reach ~100% train accuracy. Always limit depth or prune."],
  code: `from sklearn.datasets import load_iris
from sklearn.tree import DecisionTreeClassifier, export_text
from sklearn.model_selection import cross_val_score

data = load_iris()
for depth in [1, 2, 3, 5, None]:
    acc = cross_val_score(DecisionTreeClassifier(max_depth=depth, random_state=0),
                          data.data, data.target, cv=5).mean()
    print(f"max_depth={depth}: CV acc={acc:.3f}")

tree = DecisionTreeClassifier(max_depth=3, random_state=0).fit(data.data, data.target)
print(export_text(tree, feature_names=list(data.feature_names)))
# Visual: from sklearn.tree import plot_tree; plot_tree(tree, filled=True)`,
  docs: [["scikit-learn: Decision Trees", "https://scikit-learn.org/stable/modules/tree.html"]],
},

// ───────────────────────── Ensembles ─────────────────────────
{
  id: "random-forest",
  title: "Random Forest",
  category: "Ensembles",
  tags: ["bagging", "trees", "feature importance", "robust", "regression"],
  summary: "Averages many decision trees, each trained on a bootstrap sample with a random subset of features per split. Strong, low-maintenance default for tabular data.",
  when: [
    "Tabular data where you want good performance with little tuning.",
    "Robust baseline before trying gradient boosting.",
  ],
  params: [
    ["n_estimators", "Number of trees. More is better until it plateaus (200–500)."],
    ["max_features", "Features tried per split. 'sqrt' (classification default) adds diversity."],
    ["max_depth / min_samples_leaf", "Limit tree size to cut memory and overfitting."],
    ["n_jobs=-1", "Use all CPU cores."],
    ["oob_score=True", "Free validation estimate from out-of-bag rows."],
  ],
  pros: ["Hard to badly overfit by adding trees.", "No scaling needed.", "Out-of-bag estimate for free."],
  cons: ["Large models, slower predictions.", "Usually slightly behind well-tuned gradient boosting.", "Can't extrapolate beyond the training target range (regression)."],
  gotchas: ["Built-in feature_importances_ (impurity-based) favor high-cardinality features. Prefer permutation importance."],
  code: `from sklearn.datasets import load_breast_cancer
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

data = load_breast_cancer()
X_train, X_test, y_train, y_test = train_test_split(
    data.data, data.target, stratify=data.target, random_state=0)

rf = RandomForestClassifier(n_estimators=300, oob_score=True, n_jobs=-1, random_state=0)
rf.fit(X_train, y_train)
print(f"OOB score:     {rf.oob_score_:.3f}")
print(f"Test accuracy: {rf.score(X_test, y_test):.3f}")`,
  docs: [["scikit-learn: Random forests", "https://scikit-learn.org/stable/modules/ensemble.html#random-forests-and-other-randomized-tree-ensembles"]],
},
{
  id: "gradient-boosting",
  title: "Gradient Boosting (HistGB, XGBoost, LightGBM)",
  category: "Ensembles",
  tags: ["boosting", "XGBoost", "LightGBM", "CatBoost", "tabular", "kaggle"],
  summary: "Builds shallow trees one at a time, each fitting the errors of the ones before it. Usually the strongest model family for medium-sized tabular data in benchmarks.",
  when: [
    "Tabular data where performance matters most.",
    "Large datasets: HistGradientBoosting / LightGBM handle millions of rows.",
    "Data with missing values: HistGB handles NaN natively.",
  ],
  params: [
    ["learning_rate", "Shrinks each tree's contribution. Lower (0.01–0.1) needs more trees but generalizes better."],
    ["max_iter / n_estimators", "Number of boosting rounds. Use early stopping instead of guessing."],
    ["max_depth / max_leaf_nodes", "Tree complexity."],
    ["early_stopping=True", "Stop when the validation score stops improving."],
    ["categorical_features", "HistGB can split on categoricals natively (pass 'from_dtype' with pandas category columns)."],
  ],
  pros: ["State-of-the-art accuracy on tabular data.", "Handles mixed types, missing values, non-linearity."],
  cons: ["More hyperparameters than random forest.", "Overfits if learning_rate is too high with too many rounds.", "Sequential training is less parallel than RF."],
  gotchas: [
    "XGBoost (xgboost.XGBClassifier) and LightGBM (lightgbm.LGBMClassifier) share the sklearn API — same fit/predict. Install with pip.",
    "Always use early stopping on a validation set.",
  ],
  code: `import numpy as np
from sklearn.datasets import make_friedman1
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error

X, y = make_friedman1(n_samples=20_000, n_features=10, noise=1.0, random_state=0)
X[np.random.default_rng(0).random(X.shape) < 0.05] = np.nan   # 5% missing — no imputation needed
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=0)

gb = HistGradientBoostingRegressor(
    learning_rate=0.1, max_iter=1000, max_leaf_nodes=31,
    early_stopping=True, validation_fraction=0.1, n_iter_no_change=20,
    random_state=0,
)
gb.fit(X_train, y_train)
print(f"Rounds used: {gb.n_iter_}")
print(f"Test MAE: {mean_absolute_error(y_test, gb.predict(X_test)):.3f}")
print(f"Baseline MAE (predict mean): {np.mean(np.abs(y_test - y_train.mean())):.3f}")

# XGBoost equivalent (pip install xgboost):
# from xgboost import XGBRegressor
# m = XGBRegressor(n_estimators=1000, learning_rate=0.05, early_stopping_rounds=20)
# m.fit(X_train, y_train, eval_set=[(X_val, y_val)])`,
  docs: [["scikit-learn: Histogram-based gradient boosting", "https://scikit-learn.org/stable/modules/ensemble.html#histogram-based-gradient-boosting"],
         ["XGBoost docs", "https://xgboost.readthedocs.io/en/stable/"],
         ["LightGBM docs", "https://lightgbm.readthedocs.io/en/stable/"]],
},

// ───────────────────────── Clustering ─────────────────────────
{
  id: "kmeans",
  title: "K-Means",
  category: "Clustering",
  tags: ["unsupervised", "centroids", "segmentation", "elbow", "silhouette"],
  summary: "Partitions data into k clusters by repeatedly assigning points to the nearest centroid and moving centroids to the mean of their points.",
  when: [
    "Customer or product segmentation.",
    "Clusters are roughly spherical and similar in size.",
    "Large datasets (MiniBatchKMeans scales well).",
  ],
  params: [
    ["n_clusters", "k — you must choose it. Use silhouette score or the elbow method."],
    ["n_init", "Random restarts; keeps the best. 'auto' in recent sklearn."],
    ["init='k-means++'", "Smart initialization (default)."],
  ],
  pros: ["Fast, simple, scales to large data."],
  cons: ["Must pick k.", "Assumes convex, equal-size clusters.", "Sensitive to outliers and scale."],
  gotchas: ["Scale features first.", "Results depend on initialization — set random_state."],
  code: `from sklearn.datasets import make_blobs
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

X, _ = make_blobs(n_samples=600, centers=4, cluster_std=1.0, random_state=42)
X = StandardScaler().fit_transform(X)

for k in range(2, 8):
    km = KMeans(n_clusters=k, n_init="auto", random_state=0).fit(X)
    print(f"k={k}  inertia={km.inertia_:8.1f}  silhouette={silhouette_score(X, km.labels_):.3f}")

best = KMeans(n_clusters=4, n_init="auto", random_state=0).fit(X)
print("Cluster sizes:", [int((best.labels_ == c).sum()) for c in range(4)])`,
  docs: [["scikit-learn: K-means", "https://scikit-learn.org/stable/modules/clustering.html#k-means"]],
},
{
  id: "dbscan",
  title: "DBSCAN / HDBSCAN",
  category: "Clustering",
  tags: ["density", "unsupervised", "outliers", "arbitrary shape"],
  summary: "Groups points in dense regions and labels sparse points as noise (-1). Finds arbitrarily shaped clusters and doesn't need k.",
  when: [
    "Clusters have irregular shapes.",
    "Data has noise/outliers you want flagged.",
    "You don't know the number of clusters.",
  ],
  params: [
    ["eps", "Neighborhood radius. Pick from the 'knee' of a sorted k-distance plot."],
    ["min_samples", "Points needed to form a dense region (rule of thumb: 2 × n_features)."],
    ["HDBSCAN(min_cluster_size)", "sklearn ≥ 1.3. Handles varying densities and drops eps."],
  ],
  pros: ["No k needed.", "Built-in outlier detection.", "Arbitrary shapes."],
  cons: ["Struggles when clusters have very different densities (use HDBSCAN).", "eps is sensitive to scaling."],
  gotchas: ["Scale features.", "Label -1 means noise, not a cluster."],
  code: `import numpy as np
from sklearn.datasets import make_moons
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import DBSCAN, HDBSCAN, KMeans
from sklearn.metrics import adjusted_rand_score

X, y_true = make_moons(n_samples=500, noise=0.06, random_state=0)
X = StandardScaler().fit_transform(X)

db = DBSCAN(eps=0.3, min_samples=5).fit(X)
hdb = HDBSCAN(min_cluster_size=15).fit(X)
km = KMeans(n_clusters=2, n_init="auto", random_state=0).fit(X)

for name, labels in [("DBSCAN", db.labels_), ("HDBSCAN", hdb.labels_), ("KMeans", km.labels_)]:
    n_clusters = len(set(labels) - {-1})
    print(f"{name:8s} clusters={n_clusters} noise={np.sum(labels == -1):3d} "
          f"ARI={adjusted_rand_score(y_true, labels):.2f}")`,
  docs: [["scikit-learn: DBSCAN", "https://scikit-learn.org/stable/modules/clustering.html#dbscan"],
         ["scikit-learn: HDBSCAN", "https://scikit-learn.org/stable/modules/clustering.html#hdbscan"]],
},
{
  id: "hierarchical",
  title: "Hierarchical (Agglomerative) Clustering",
  category: "Clustering",
  tags: ["dendrogram", "linkage", "Ward", "unsupervised"],
  summary: "Starts with every point as its own cluster and repeatedly merges the closest pair. Produces a dendrogram you can cut at any level.",
  when: [
    "You want to see the cluster hierarchy (taxonomies, gene expression).",
    "Small-to-medium data (memory grows as O(n²)).",
  ],
  params: [
    ["n_clusters or distance_threshold", "Where to cut the tree."],
    ["linkage", "'ward' (compact, equal-variance clusters), 'complete', 'average', 'single' (chains)."],
  ],
  pros: ["No need to fix k up front; the dendrogram is informative.", "Any distance metric (except Ward, which is Euclidean only)."],
  cons: ["Expensive on large data without a connectivity constraint: each step considers every possible merge.", "Merges are greedy and can't be undone."],
  gotchas: ["Use scipy.cluster.hierarchy for dendrogram plots."],
  code: `from sklearn.datasets import load_iris
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import AgglomerativeClustering
from sklearn.metrics import adjusted_rand_score
from scipy.cluster.hierarchy import linkage, fcluster

X, y = load_iris(return_X_y=True)
X = StandardScaler().fit_transform(X)

for link in ["ward", "complete", "average", "single"]:
    labels = AgglomerativeClustering(n_clusters=3, linkage=link).fit_predict(X)
    print(f"{link:8s} ARI vs true species = {adjusted_rand_score(y, labels):.2f}")

# SciPy for dendrograms:
Z = linkage(X, method="ward")
print(fcluster(Z, t=3, criterion="maxclust")[:10])
# from scipy.cluster.hierarchy import dendrogram; dendrogram(Z)  # plot with matplotlib`,
  docs: [["scikit-learn: Hierarchical clustering", "https://scikit-learn.org/stable/modules/clustering.html#hierarchical-clustering"],
         ["SciPy: cluster.hierarchy", "https://docs.scipy.org/doc/scipy/reference/cluster.hierarchy.html"]],
},
{
  id: "gmm",
  title: "Gaussian Mixture Models",
  category: "Clustering",
  tags: ["GMM", "soft clustering", "EM", "probabilistic", "BIC"],
  summary: "Models data as a mix of Gaussian blobs fit by EM. Like k-means with soft assignments and elliptical clusters.",
  when: [
    "Clusters are elliptical or overlap.",
    "You want each point's probability of belonging to each cluster.",
    "Density estimation.",
  ],
  params: [
    ["n_components", "Number of Gaussians. Choose by BIC (lower is better)."],
    ["covariance_type", "'full' (most flexible), 'tied', 'diag', 'spherical'."],
  ],
  pros: ["Soft assignments.", "Flexible cluster shapes.", "Principled model selection via BIC/AIC."],
  cons: ["Can converge to poor local optima.", "Assumes Gaussian components."],
  gotchas: ["Set n_init > 1 for stability."],
  code: `import numpy as np
from sklearn.datasets import make_blobs
from sklearn.mixture import GaussianMixture

X, _ = make_blobs(n_samples=500, centers=3, cluster_std=[1.0, 2.0, 0.5], random_state=1)

bics = {k: GaussianMixture(k, covariance_type="full", n_init=3, random_state=0).fit(X).bic(X)
        for k in range(1, 7)}
best_k = min(bics, key=bics.get)
print("BIC by k:", {k: round(v) for k, v in bics.items()}, "-> best k =", best_k)

gmm = GaussianMixture(best_k, n_init=3, random_state=0).fit(X)
print("Soft assignment of first point:", gmm.predict_proba(X[:1]).round(3))`,
  docs: [["scikit-learn: Gaussian mixture models", "https://scikit-learn.org/stable/modules/mixture.html"]],
},

// ───────────────────────── Dimensionality Reduction ─────────────────────────
{
  id: "pca",
  title: "PCA (Principal Component Analysis)",
  category: "Dimensionality Reduction",
  tags: ["linear", "variance", "compression", "visualization", "SVD"],
  summary: "Rotates data onto orthogonal axes ordered by variance explained. Keep the top components to compress data, remove noise, or plot in 2D.",
  when: [
    "Many correlated numeric features.",
    "Speeding up downstream models.",
    "Quick 2D/3D visualization.",
  ],
  params: [
    ["n_components", "An integer, or a float like 0.95 to keep 95% of the variance (documented for svd_solver='full', so set it explicitly)."],
    ["whiten", "Scale components to unit variance."],
  ],
  pros: ["Fast, deterministic, invertible (approximately).", "Removes multicollinearity."],
  cons: ["Linear only.", "Components are hard to interpret.", "Max-variance directions aren't necessarily the predictive ones."],
  gotchas: ["Standardize first, or large-scale features dominate the components."],
  code: `import numpy as np
from sklearn.datasets import load_digits
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

X, y = load_digits(return_X_y=True)        # 64 features
X = StandardScaler().fit_transform(X)

pca = PCA(n_components=0.95, svd_solver="full").fit(X)
print(f"Components for 95% variance: {pca.n_components_} (from {X.shape[1]})")
print("First 5 explained-variance ratios:", pca.explained_variance_ratio_[:5].round(3))

X2 = PCA(n_components=2).fit_transform(X)  # for a scatter plot
print("2D shape:", X2.shape)
# import matplotlib.pyplot as plt; plt.scatter(*X2.T, c=y, s=5, cmap="tab10")`,
  docs: [["scikit-learn: PCA", "https://scikit-learn.org/stable/modules/decomposition.html#principal-component-analysis-pca"]],
},
{
  id: "tsne-umap",
  title: "t-SNE & UMAP",
  category: "Dimensionality Reduction",
  tags: ["manifold", "non-linear", "visualization", "embedding"],
  summary: "Non-linear methods that preserve local neighborhoods. Built for 2D visualization of high-dimensional data, not as model features.",
  when: [
    "Visualizing clusters in embeddings, images, single-cell data.",
    "UMAP: larger data, faster, keeps more global structure; can transform new points.",
  ],
  params: [
    ["perplexity (t-SNE)", "Roughly the neighborhood size; 5–50."],
    ["n_neighbors (UMAP)", "Local vs global balance; 5–50."],
    ["min_dist (UMAP)", "How tightly points pack together."],
  ],
  pros: ["Reveals cluster structure PCA misses."],
  cons: ["Distances between clusters and cluster sizes in the plot are NOT meaningful.", "Stochastic: different seeds give different layouts.", "t-SNE can't embed new points."],
  gotchas: ["Run PCA to ~50 dimensions first to speed up and denoise.", "Don't cluster on t-SNE output."],
  code: `from sklearn.datasets import load_digits
from sklearn.decomposition import PCA
from sklearn.manifold import TSNE

X, y = load_digits(return_X_y=True)
X50 = PCA(n_components=30, random_state=0).fit_transform(X)

emb = TSNE(n_components=2, perplexity=30, init="pca", random_state=0).fit_transform(X50)
print("t-SNE embedding:", emb.shape)
# import matplotlib.pyplot as plt; plt.scatter(*emb.T, c=y, s=5, cmap="tab10")

# UMAP (pip install umap-learn):
# import umap
# emb = umap.UMAP(n_neighbors=15, min_dist=0.1, random_state=0).fit_transform(X50)`,
  docs: [["scikit-learn: t-SNE", "https://scikit-learn.org/stable/modules/manifold.html#t-distributed-stochastic-neighbor-embedding-t-sne"],
         ["UMAP docs", "https://umap-learn.readthedocs.io/en/latest/"]],
},

// ───────────────────────── Evaluation & Tuning ─────────────────────────
{
  id: "classification-metrics",
  title: "Classification Metrics",
  category: "Evaluation & Tuning",
  tags: ["precision", "recall", "F1", "ROC AUC", "confusion matrix", "PR curve"],
  summary: "Accuracy hides a lot. Precision, recall, F1, ROC-AUC and PR-AUC each answer a different question about your errors.",
  when: [
    "Precision: when false positives are costly (spam filter flagging real email).",
    "Recall: when false negatives are costly (missing a disease).",
    "ROC-AUC: ranking quality across thresholds, roughly balanced classes.",
    "PR-AUC (average precision): imbalanced classes, where positives matter most.",
  ],
  params: [
    ["Precision", "TP / (TP + FP): of predicted positives, how many are right?"],
    ["Recall", "TP / (TP + FN): of actual positives, how many did we catch?"],
    ["F1", "Harmonic mean of precision and recall."],
    ["average=", "'macro' (classes weighted equally), 'weighted', 'micro' for multiclass."],
  ],
  pros: ["Matching the metric to the business cost leads to better model choices."],
  cons: ["Threshold-based metrics depend on the 0.5 default, which is often not the best threshold."],
  gotchas: ["With 99% negatives, a model that always predicts 'negative' scores 99% accuracy. Look at recall and PR-AUC."],
  code: `import numpy as np
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (confusion_matrix, classification_report,
                             roc_auc_score, average_precision_score, precision_recall_curve)

X, y = make_classification(n_samples=5000, weights=[0.95], random_state=0)  # 5% positives
X_tr, X_te, y_tr, y_te = train_test_split(X, y, stratify=y, random_state=0)
clf = LogisticRegression(max_iter=1000).fit(X_tr, y_tr)
proba = clf.predict_proba(X_te)[:, 1]
pred = clf.predict(X_te)

print(confusion_matrix(y_te, pred))         # [[TN FP] [FN TP]]
print(classification_report(y_te, pred, digits=3))
print(f"ROC-AUC: {roc_auc_score(y_te, proba):.3f}")
print(f"PR-AUC:  {average_precision_score(y_te, proba):.3f}")

# Choose the threshold that maximizes F1 instead of using 0.5
p, r, t = precision_recall_curve(y_te, proba)
f1 = 2 * p * r / (p + r + 1e-12)
print(f"Best threshold: {t[np.argmax(f1[:-1])]:.2f}  F1={f1.max():.3f}")`,
  docs: [["scikit-learn: Classification metrics", "https://scikit-learn.org/stable/modules/model_evaluation.html#classification-metrics"]],
},
{
  id: "regression-metrics",
  title: "Regression Metrics",
  category: "Evaluation & Tuning",
  tags: ["MAE", "RMSE", "R²", "MAPE", "residuals"],
  summary: "MAE, RMSE, R² and MAPE summarize prediction error in different ways. Pick the one that matches how errors cost you.",
  when: [
    "MAE: typical error in the target's units; robust to outliers.",
    "RMSE: penalizes big errors more; same units as the target.",
    "R²: share of variance explained (1 = perfect, 0 = as good as predicting the mean, can be negative).",
    "MAPE: percentage error; breaks when actual values are near zero.",
  ],
  params: [],
  pros: ["Always compare against a dummy baseline (predicting the mean or median)."],
  cons: ["R² can look good while errors are still too large for your use case."],
  gotchas: ["Plot residuals vs predictions. Patterns mean the model is missing structure."],
  code: `import numpy as np
from sklearn.datasets import load_diabetes
from sklearn.model_selection import train_test_split
from sklearn.linear_model import Ridge
from sklearn.dummy import DummyRegressor
from sklearn.metrics import (mean_absolute_error, root_mean_squared_error,
                             r2_score, mean_absolute_percentage_error)

X, y = load_diabetes(return_X_y=True)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, random_state=0)

for name, m in [("Dummy(mean)", DummyRegressor()), ("Ridge", Ridge(alpha=0.1))]:
    pred = m.fit(X_tr, y_tr).predict(X_te)
    print(f"{name:12s} MAE={mean_absolute_error(y_te, pred):6.1f} "
          f"RMSE={root_mean_squared_error(y_te, pred):6.1f} "
          f"R²={r2_score(y_te, pred):6.3f} "
          f"MAPE={mean_absolute_percentage_error(y_te, pred):.1%}")`,
  docs: [["scikit-learn: Regression metrics", "https://scikit-learn.org/stable/modules/model_evaluation.html#regression-metrics"]],
},
{
  id: "hyperparameter-tuning",
  title: "Hyperparameter Tuning",
  category: "Evaluation & Tuning",
  tags: ["GridSearchCV", "RandomizedSearchCV", "Optuna", "HalvingSearch"],
  summary: "Search hyperparameter combinations with cross-validation. Random search beats grid search when there are more than ~3 parameters.",
  when: [
    "Grid: few parameters with known sensible values.",
    "Random: many parameters, continuous ranges.",
    "Optuna/Bayesian: expensive models where every trial counts.",
  ],
  params: [
    ["param_grid / param_distributions", "Use 'stepname__param' to reach into a Pipeline."],
    ["n_iter", "Number of random combinations to try."],
    ["scoring", "Metric to optimize ('roc_auc', 'neg_mean_absolute_error', …)."],
    ["n_jobs=-1", "Run in parallel."],
  ],
  pros: ["Systematic, reproducible model selection."],
  cons: ["Expensive: trials × folds fits.", "Tuning many parameters on small data overfits the CV score."],
  gotchas: ["Report the final score on a held-out test set, not best_score_, which is optimistically biased."],
  code: `from scipy.stats import loguniform, randint
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import RandomizedSearchCV, train_test_split
from sklearn.ensemble import RandomForestClassifier

X, y = load_breast_cancer(return_X_y=True)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, stratify=y, random_state=0)

search = RandomizedSearchCV(
    RandomForestClassifier(random_state=0),
    param_distributions={
        "n_estimators": randint(100, 500),
        "max_depth": [None, 4, 8, 16],
        "min_samples_leaf": randint(1, 10),
        "max_features": ["sqrt", "log2", 0.5],
    },
    n_iter=20, cv=5, scoring="roc_auc", n_jobs=-1, random_state=0,
)
search.fit(X_tr, y_tr)
print("Best params:", search.best_params_)
print(f"CV ROC-AUC: {search.best_score_:.3f}")
print(f"Test acc:   {search.score(X_te, y_te):.3f}  (scored with roc_auc)")

# Optuna (pip install optuna) is the usual next step for expensive searches.`,
  docs: [["scikit-learn: Tuning hyperparameters", "https://scikit-learn.org/stable/modules/grid_search.html"],
         ["Optuna docs", "https://optuna.readthedocs.io/en/stable/"]],
},
{
  id: "imbalanced",
  title: "Imbalanced Classes",
  category: "Evaluation & Tuning",
  tags: ["class_weight", "SMOTE", "oversampling", "fraud", "rare events"],
  summary: "When one class is rare (fraud, churn, disease), reweight classes, tune the decision threshold, and judge by recall / PR-AUC instead of accuracy.",
  when: ["Minority class below ~10–20% of rows."],
  params: [
    ["class_weight='balanced'", "Weights inversely proportional to class frequency. Works for most sklearn classifiers."],
    ["Threshold tuning", "Pick a cutoff from the PR curve, or use TunedThresholdClassifierCV (sklearn ≥ 1.5)."],
    ["SMOTE (imbalanced-learn)", "Synthesizes minority samples. Use imblearn's Pipeline so it runs only on training folds."],
  ],
  pros: ["class_weight plus threshold tuning is usually enough, with no extra dependencies."],
  cons: ["Resampling can add noise or overfit; it's often no better than reweighting."],
  gotchas: ["Never oversample before splitting: copies of test rows leak into training."],
  code: `from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import TunedThresholdClassifierCV
from sklearn.metrics import recall_score, precision_score, f1_score

X, y = make_classification(n_samples=10_000, weights=[0.97], flip_y=0.01, random_state=0)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, stratify=y, random_state=0)

models = {
    "plain": LogisticRegression(max_iter=1000),
    "balanced": LogisticRegression(max_iter=1000, class_weight="balanced"),
    "tuned threshold": TunedThresholdClassifierCV(LogisticRegression(max_iter=1000), scoring="f1"),
}
for name, m in models.items():
    pred = m.fit(X_tr, y_tr).predict(X_te)
    print(f"{name:16s} precision={precision_score(y_te, pred):.2f} "
          f"recall={recall_score(y_te, pred):.2f} F1={f1_score(y_te, pred):.2f}")

# SMOTE (pip install imbalanced-learn):
# from imblearn.pipeline import make_pipeline
# from imblearn.over_sampling import SMOTE
# model = make_pipeline(SMOTE(random_state=0), LogisticRegression(max_iter=1000))`,
  docs: [["scikit-learn: Tuning the decision threshold", "https://scikit-learn.org/stable/modules/classification_threshold.html"],
         ["imbalanced-learn docs", "https://imbalanced-learn.org/stable/"]],
},
{
  id: "feature-importance",
  title: "Feature Importance & Explainability",
  category: "Evaluation & Tuning",
  tags: ["permutation importance", "SHAP", "partial dependence", "interpretability"],
  summary: "Find which features drive predictions. Permutation importance works with any model; SHAP explains individual predictions.",
  when: ["Explaining a model to stakeholders.", "Debugging leakage: a suspiciously dominant feature is a red flag.", "Feature selection."],
  params: [
    ["permutation_importance(n_repeats)", "Shuffle one feature at a time and measure the score drop. Compute it on held-out data."],
    ["PartialDependenceDisplay", "Shows how predictions change as one feature varies."],
    ["SHAP (pip install shap)", "Per-prediction attributions; TreeExplainer is fast for tree models."],
  ],
  pros: ["Model-agnostic (permutation).", "Reveals leakage and spurious features."],
  cons: ["Correlated features split importance between them, so each looks less important than it is.", "Importance is not causation."],
  gotchas: ["Tree models' built-in feature_importances_ are biased toward high-cardinality features."],
  code: `from sklearn.datasets import load_diabetes
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.inspection import permutation_importance

data = load_diabetes()
X_tr, X_te, y_tr, y_te = train_test_split(data.data, data.target, random_state=0)
rf = RandomForestRegressor(n_estimators=200, random_state=0).fit(X_tr, y_tr)

result = permutation_importance(rf, X_te, y_te, n_repeats=10, random_state=0)
order = result.importances_mean.argsort()[::-1]
for i in order:
    print(f"{data.feature_names[i]:5s} {result.importances_mean[i]:.3f} ± {result.importances_std[i]:.3f}")

# Partial dependence plot:
# from sklearn.inspection import PartialDependenceDisplay
# PartialDependenceDisplay.from_estimator(rf, X_te, features=[2, 8])`,
  docs: [["scikit-learn: Permutation importance", "https://scikit-learn.org/stable/modules/permutation_importance.html"],
         ["SHAP docs", "https://shap.readthedocs.io/en/latest/"]],
},

// ───────────────────────── Time Series ─────────────────────────
{
  id: "arima",
  title: "ARIMA / SARIMA",
  category: "Time Series",
  tags: ["forecasting", "statsmodels", "autoregressive", "seasonality", "stationarity"],
  summary: "Classical forecasting: AutoRegressive (past values) + Integrated (differencing) + Moving Average (past errors). SARIMA adds a seasonal component.",
  when: [
    "Univariate series with clear autocorrelation.",
    "Short-to-medium series where you want prediction intervals.",
  ],
  params: [
    ["order=(p, d, q)", "p = AR lags, d = differencing steps, q = MA lags."],
    ["seasonal_order=(P, D, Q, s)", "Same idea at the seasonal period s (12 for monthly data with yearly seasonality)."],
    ["ADF test", "adfuller(): p < 0.05 suggests stationarity. If not, difference (d=1)."],
  ],
  pros: ["Interpretable, with prediction intervals.", "Strong on small, regular series."],
  cons: ["One series at a time.", "Manual order selection (or pmdarima.auto_arima).", "Struggles with multiple seasonalities and regime changes."],
  gotchas: ["Never shuffle time series. Train on the past, test on the future."],
  code: `import numpy as np
import pandas as pd
from statsmodels.tsa.arima.model import ARIMA
from statsmodels.tsa.stattools import adfuller

# Synthetic monthly series: trend + yearly seasonality + noise
rng = np.random.default_rng(0)
idx = pd.date_range("2015-01-01", periods=120, freq="MS")
y = pd.Series(50 + 0.5 * np.arange(120) + 10 * np.sin(2 * np.pi * np.arange(120) / 12)
              + rng.normal(0, 2, 120), index=idx)

print(f"ADF p-value (raw):  {adfuller(y, result_object=False)[1]:.3f}")
print(f"ADF p-value (diff): {adfuller(y.diff().dropna(), result_object=False)[1]:.3f}")

train, test = y[:-12], y[-12:]
model = ARIMA(train, order=(1, 1, 1), seasonal_order=(1, 1, 0, 12)).fit()
fc = model.get_forecast(steps=12)
mae = np.mean(np.abs(fc.predicted_mean - test))
print(f"12-month forecast MAE: {mae:.2f}")
print(fc.conf_int().head(3))`,
  docs: [["statsmodels: ARIMA", "https://www.statsmodels.org/stable/generated/statsmodels.tsa.arima.model.ARIMA.html"],
         ["Forecasting: Principles and Practice (free book)", "https://otexts.com/fpp3/"]],
},
{
  id: "ts-ml",
  title: "Time Series with ML (Lag Features + TimeSeriesSplit)",
  category: "Time Series",
  tags: ["lag features", "rolling", "TimeSeriesSplit", "forecasting", "gradient boosting"],
  summary: "Turn forecasting into supervised learning: build lag and rolling-window features, then fit any regressor, validating with expanding-window splits.",
  when: [
    "Many related series, or lots of external features (weather, promotions).",
    "Non-linear patterns where ARIMA underfits.",
  ],
  params: [
    ["shift(k)", "Lag-k feature: the value k steps ago."],
    ["rolling(w).mean().shift(1)", "Rolling stats. Shift so the window excludes the current value."],
    ["TimeSeriesSplit(n_splits, gap)", "Expanding train window, always testing on later data."],
  ],
  pros: ["Uses any model and arbitrary extra features.", "Scales to many series."],
  cons: ["Multi-step forecasting needs recursive or direct strategies.", "Tree models can't extrapolate trends; consider differencing the target."],
  gotchas: ["Any feature computed with future data is leakage. Always shift."],
  code: `import numpy as np
import pandas as pd
from sklearn.model_selection import TimeSeriesSplit, cross_val_score
from sklearn.ensemble import HistGradientBoostingRegressor

rng = np.random.default_rng(0)
n = 730
t = np.arange(n)
df = pd.DataFrame({"y": 100 + 20 * np.sin(2 * np.pi * t / 7) + rng.normal(0, 5, n)},
                  index=pd.date_range("2023-01-01", periods=n, freq="D"))

for lag in [1, 2, 7, 14]:
    df[f"lag_{lag}"] = df["y"].shift(lag)
df["roll7_mean"] = df["y"].shift(1).rolling(7).mean()
df["dayofweek"] = df.index.dayofweek
df = df.dropna()

X, y = df.drop(columns="y"), df["y"]
tscv = TimeSeriesSplit(n_splits=5)
scores = cross_val_score(HistGradientBoostingRegressor(random_state=0), X, y,
                         cv=tscv, scoring="neg_mean_absolute_error")
print("MAE per fold:", (-scores).round(2))`,
  docs: [["scikit-learn: TimeSeriesSplit", "https://scikit-learn.org/stable/modules/cross_validation.html#time-series-split"],
         ["pandas: Windowing operations", "https://pandas.pydata.org/docs/user_guide/window.html"]],
},

// ───────────────────────── Statistics ─────────────────────────
{
  id: "hypothesis-tests",
  title: "Hypothesis Tests (t-test, χ², Mann-Whitney)",
  category: "Statistics",
  tags: ["p-value", "scipy", "t-test", "chi-square", "ANOVA", "nonparametric"],
  summary: "Check whether an observed difference is likely due to chance. Pick the test by data type and assumptions.",
  when: [
    "Two group means, roughly normal data: Welch's t-test (ttest_ind with equal_var=False).",
    "Same subjects measured twice: paired t-test (ttest_rel).",
    "Non-normal or ordinal data: Mann-Whitney U / Wilcoxon.",
    "Three or more groups: one-way ANOVA (f_oneway) / Kruskal-Wallis.",
    "Two categorical variables: chi-square test of independence.",
  ],
  params: [
    ["p-value", "Probability of data at least this extreme IF the null hypothesis is true. Not the probability the null is true."],
    ["α (alpha)", "Significance threshold chosen in advance, often 0.05."],
    ["Effect size", "Cohen's d, difference in means, odds ratio. Report it alongside p."],
  ],
  pros: ["Standard, well-understood framework."],
  cons: ["With a big enough sample, trivially small differences become 'significant'."],
  gotchas: [
    "Running many tests inflates false positives. Correct with Bonferroni or Benjamini-Hochberg (statsmodels multipletests).",
    "Decide the test and α before looking at the data.",
  ],
  code: `import numpy as np
from scipy import stats

rng = np.random.default_rng(0)
a = rng.normal(100, 15, 50)
b = rng.normal(108, 15, 50)

t, p = stats.ttest_ind(a, b, equal_var=False)          # Welch's t-test
d = (b.mean() - a.mean()) / np.sqrt((a.var(ddof=1) + b.var(ddof=1)) / 2)
print(f"Welch t-test: t={t:.2f}, p={p:.4f}, Cohen's d={d:.2f}")

u, p = stats.mannwhitneyu(a, b)
print(f"Mann-Whitney U: p={p:.4f}")

c = rng.normal(104, 15, 50)
print(f"ANOVA (3 groups): p={stats.f_oneway(a, b, c).pvalue:.4f}")

# Chi-square: does preference depend on group?
table = np.array([[30, 20],    # group A: likes / dislikes
                  [18, 32]])   # group B
chi2, p, dof, expected = stats.chi2_contingency(table)
print(f"Chi-square: chi2={chi2:.2f}, p={p:.4f}")

print(f"Shapiro normality test on a: p={stats.shapiro(a).pvalue:.3f}")`,
  docs: [["SciPy: Statistical functions", "https://docs.scipy.org/doc/scipy/reference/stats.html"],
         ["statsmodels: multipletests", "https://www.statsmodels.org/stable/generated/statsmodels.stats.multitest.multipletests.html"]],
},
{
  id: "ab-testing",
  title: "A/B Testing (Conversion Rates)",
  category: "Statistics",
  tags: ["experiment", "z-test", "proportions", "power analysis", "sample size"],
  summary: "Compare conversion rates between a control and a variant. Size the experiment BEFORE running it with a power analysis.",
  when: ["Product experiments: button color, pricing page, email subject lines."],
  params: [
    ["proportions_ztest", "Two-proportion z-test on counts."],
    ["Power (1 - β)", "Chance of detecting a real effect; 0.8 is a common convention, not a rule."],
    ["MDE", "Minimum detectable effect: the smallest lift worth detecting."],
  ],
  pros: ["Randomization gives causal answers."],
  cons: ["Small lifts need large samples.", "Novelty effects can fade."],
  gotchas: [
    "Peeking (stopping as soon as p < 0.05) inflates false positives. Fix the sample size or use sequential methods.",
    "Check sample ratio mismatch: a 50/50 split that arrives as 52/48 points to a bug.",
  ],
  code: `import numpy as np
from statsmodels.stats.proportion import proportions_ztest, confint_proportions_2indep
from statsmodels.stats.power import NormalIndPower
from statsmodels.stats.proportion import proportion_effectsize

# 1) Plan: users per group to detect 10% -> 11% conversion
effect = proportion_effectsize(0.11, 0.10)
n = NormalIndPower().solve_power(effect_size=effect, alpha=0.05, power=0.8)
print(f"Need ~{int(np.ceil(n)):,} users per group")

# 2) Analyze results
conversions = np.array([1_620, 1_480])   # variant, control
visitors    = np.array([15_000, 15_000])
z, p = proportions_ztest(conversions, visitors)
lo, hi = confint_proportions_2indep(conversions[0], visitors[0], conversions[1], visitors[1])
rates = conversions / visitors
print(f"Rates: variant={rates[0]:.2%}, control={rates[1]:.2%}")
print(f"z={z:.2f}, p={p:.4f}, 95% CI for difference: [{lo:.2%}, {hi:.2%}]")`,
  docs: [["statsmodels: proportions_ztest", "https://www.statsmodels.org/stable/generated/statsmodels.stats.proportion.proportions_ztest.html"],
         ["statsmodels: NormalIndPower", "https://www.statsmodels.org/stable/generated/statsmodels.stats.power.NormalIndPower.html"]],
},

// ───────────────────────── NLP ─────────────────────────
{
  id: "tfidf",
  title: "Text Classification (TF-IDF + Linear Model)",
  category: "NLP",
  tags: ["TF-IDF", "bag of words", "sentiment", "text", "n-grams"],
  summary: "Turn text into weighted word/n-gram counts, then train a linear classifier. A fast, strong baseline that's hard to beat on small labeled datasets.",
  when: [
    "Sentiment, topic, spam or intent classification.",
    "Before reaching for transformers. Also useful as their baseline.",
  ],
  params: [
    ["ngram_range=(1, 2)", "Include word pairs ('not good')."],
    ["min_df / max_df", "Drop very rare or very common terms."],
    ["sublinear_tf=True", "Use log(1 + tf); often helps."],
    ["max_features", "Cap vocabulary size."],
  ],
  pros: ["Trains in seconds, interpretable, no GPU needed."],
  cons: ["Ignores word order beyond n-grams and doesn't know synonyms.", "Usually beaten by fine-tuned transformers when labeled data is plentiful."],
  gotchas: ["Fit the vectorizer on training data only. Keep it in the Pipeline."],
  code: `from sklearn.datasets import fetch_20newsgroups
from sklearn.pipeline import make_pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score

cats = ["sci.space", "rec.autos", "comp.graphics"]
# Downloads ~14 MB on first run, cached in ~/scikit_learn_data
train = fetch_20newsgroups(subset="train", categories=cats, remove=("headers", "footers", "quotes"))
test = fetch_20newsgroups(subset="test", categories=cats, remove=("headers", "footers", "quotes"))

clf = make_pipeline(
    TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True, stop_words="english"),
    LogisticRegression(alpha=0.1, max_iter=1000),       # weak regularization (alpha = 1/C)
)
clf.fit(train.data, train.target)
print(f"Test accuracy: {accuracy_score(test.target, clf.predict(test.data)):.3f}")
print(clf.predict(["The rocket launch to orbit was delayed",
                   "New engine and brakes for my car"]))`,
  docs: [["scikit-learn: Text feature extraction", "https://scikit-learn.org/stable/modules/feature_extraction.html#text-feature-extraction"]],
},

// ───────────────────────── Deep Learning ─────────────────────────
{
  id: "pytorch-mlp",
  title: "Neural Network (PyTorch MLP)",
  category: "Deep Learning",
  tags: ["PyTorch", "MLP", "neural network", "training loop", "backprop"],
  summary: "A feed-forward network trained with backpropagation. This is the basic PyTorch training loop that CNNs, RNNs and transformers build on.",
  when: [
    "Images, audio, text: use specialized architectures (CNN, transformer) built on this loop.",
    "Large tabular datasets. For small or medium tabular data, gradient boosting usually wins.",
  ],
  params: [
    ["lr", "Learning rate. The most important setting; Adam's default of 1e-3 is a good start."],
    ["batch_size", "32–512. Larger batches are faster per epoch but noisier to tune."],
    ["epochs", "Passes over the data. Use early stopping on validation loss."],
    ["dropout / weight_decay", "Regularization."],
  ],
  pros: ["Flexible: learns representations from raw data.", "Scales with data and GPUs."],
  cons: ["Needs more data, tuning and compute.", "Less interpretable."],
  gotchas: [
    "Call model.train() / model.eval(); dropout and batchnorm behave differently in each.",
    "Wrap inference in torch.no_grad().",
    "Scale inputs.",
  ],
  code: `import torch
from torch import nn
from torch.utils.data import TensorDataset, DataLoader
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

torch.manual_seed(0)
X, y = load_breast_cancer(return_X_y=True)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, stratify=y, random_state=0)
scaler = StandardScaler().fit(X_tr)
to_t = lambda a: torch.tensor(a, dtype=torch.float32)
X_tr, X_te = to_t(scaler.transform(X_tr)), to_t(scaler.transform(X_te))
y_tr, y_te = to_t(y_tr).unsqueeze(1), to_t(y_te).unsqueeze(1)

loader = DataLoader(TensorDataset(X_tr, y_tr), batch_size=32, shuffle=True)

model = nn.Sequential(
    nn.Linear(X_tr.shape[1], 64), nn.ReLU(), nn.Dropout(0.2),
    nn.Linear(64, 32), nn.ReLU(),
    nn.Linear(32, 1),               # logits; the sigmoid lives inside the loss
)
loss_fn = nn.BCEWithLogitsLoss()
opt = torch.optim.Adam(model.parameters(), lr=1e-3, weight_decay=1e-4)

for epoch in range(30):
    model.train()
    for xb, yb in loader:
        opt.zero_grad()
        loss = loss_fn(model(xb), yb)
        loss.backward()
        opt.step()
    if epoch % 10 == 9:
        model.eval()
        with torch.no_grad():
            acc = ((model(X_te) > 0).float() == y_te).float().mean()
        print(f"epoch {epoch + 1}: loss={loss.item():.3f}  test acc={acc:.3f}")`,
  docs: [["PyTorch: Learn the Basics", "https://docs.pytorch.org/tutorials/beginner/basics/intro.html"],
         ["PyTorch: torch.nn", "https://docs.pytorch.org/docs/stable/nn.html"]],
},

// ───────────────────────── Anomaly Detection ─────────────────────────
{
  id: "isolation-forest",
  title: "Isolation Forest & Outlier Detection",
  category: "Anomaly Detection",
  tags: ["outliers", "fraud", "unsupervised", "LOF", "novelty"],
  summary: "Isolation Forest flags points that random splits isolate quickly; anomalies are 'few and different'. Local Outlier Factor compares each point's density with its neighbors'.",
  when: [
    "Fraud, intrusion or defect detection with few or no labels.",
    "Cleaning outliers before modeling.",
  ],
  params: [
    ["contamination", "Expected outlier fraction. Sets the decision threshold."],
    ["n_estimators", "Trees in the forest (100 is usually enough)."],
    ["LocalOutlierFactor(n_neighbors, novelty=True)", "novelty=True lets it score new data."],
  ],
  pros: ["Fast, scales well, needs no labels."],
  cons: ["Choosing contamination is guesswork without labels.", "Unsupervised scores may not match what the business calls an anomaly."],
  gotchas: ["predict returns -1 for outliers and 1 for inliers. Use score_samples for a continuous score."],
  code: `import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.neighbors import LocalOutlierFactor

rng = np.random.default_rng(0)
inliers = rng.normal(0, 1, size=(500, 2))
outliers = rng.uniform(-6, 6, size=(20, 2))
X = np.vstack([inliers, outliers])
truth = np.r_[np.ones(500), -np.ones(20)]

iso = IsolationForest(contamination=0.04, random_state=0).fit(X)
pred_iso = iso.predict(X)
lof = LocalOutlierFactor(n_neighbors=20, contamination=0.04)
pred_lof = lof.fit_predict(X)

for name, pred in [("IsolationForest", pred_iso), ("LOF", pred_lof)]:
    caught = np.sum((pred == -1) & (truth == -1))
    flagged = np.sum(pred == -1)
    print(f"{name:16s} flagged={flagged}  true outliers caught={caught}/20")

print("Anomaly scores (lower = more anomalous):", iso.score_samples(X[-3:]).round(3))`,
  docs: [["scikit-learn: Novelty and outlier detection", "https://scikit-learn.org/stable/modules/outlier_detection.html"]],
}
);
