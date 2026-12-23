// Feature engineering and specialized topics: recommender systems, survival analysis, transformers for NLP.

ENTRIES.push(
// ───────────────────────── Feature Engineering ─────────────────────────
{
  id: "feature-engineering",
  title: "Feature Engineering Recipes",
  category: "Feature Engineering",
  tags: ["dates", "cyclical", "log transform", "ratios", "binning", "target encoding", "interactions"],
  summary: "Turn raw columns into signals a model can use: date parts, cyclical encodings, log transforms, ratios, bins and target encoding. Domain knowledge usually beats fancier models.",
  when: [
    "Linear models and neural nets benefit most. Trees find many interactions themselves.",
    "Any time a feature has an obvious 'better form' (per-capita, per-day, relative to average).",
  ],
  params: [
    ["Cyclical encoding", "sin/cos of hour or month, so 23:00 and 00:00 end up close."],
    ["np.log1p", "Compress right-skewed positives (income, counts)."],
    ["Ratios / differences", "spend per visit, price vs category average."],
    ["KBinsDiscretizer / pd.cut", "Bins for non-linear effects in linear models."],
    ["TargetEncoder", "High-cardinality categories → smoothed target mean; fit_transform cross-fits to avoid leakage. Control shuffling with cv=KFold(...) (random_state= is deprecated since 1.9)."],
  ],
  pros: ["Often the biggest accuracy gain available.", "Makes models more interpretable."],
  cons: ["Easy to leak target or future information."],
  gotchas: [
    "Compute any statistic (means, encodings) on the training fold only. Put the logic in a Pipeline or FunctionTransformer.",
    "Features that use the future (e.g. 'total purchases this year' on a January prediction) are leakage.",
  ],
  code: `import numpy as np
import pandas as pd
from sklearn.preprocessing import TargetEncoder, KBinsDiscretizer
from sklearn.model_selection import KFold

rng = np.random.default_rng(0)
n = 1000
df = pd.DataFrame({
    "ts": pd.Timestamp("2026-01-01") + pd.to_timedelta(rng.integers(0, 365 * 24, n), unit="h"),
    "income": rng.lognormal(10.8, 0.7, n),
    "visits": rng.poisson(6, n) + 1,
    "spend": rng.gamma(2, 30, n),
    "zip": rng.choice([f"Z{i:03d}" for i in range(300)], n),     # high cardinality
})
y = (rng.random(n) < 0.3).astype(int)

feat = pd.DataFrame(index=df.index)
feat["hour_sin"] = np.sin(2 * np.pi * df["ts"].dt.hour / 24)
feat["hour_cos"] = np.cos(2 * np.pi * df["ts"].dt.hour / 24)
feat["is_weekend"] = df["ts"].dt.dayofweek >= 5
feat["log_income"] = np.log1p(df["income"])
feat["spend_per_visit"] = df["spend"] / df["visits"]
feat["spend_vs_avg"] = df["spend"] / df["spend"].mean()   # in a real pipeline: mean from TRAIN only
feat["income_bin"] = KBinsDiscretizer(n_bins=5, encode="ordinal", strategy="quantile").fit_transform(df[["income"]]).ravel()
feat["zip_te"] = TargetEncoder(cv=KFold(5, shuffle=True, random_state=0)).fit_transform(df[["zip"]], y).ravel()  # cross-fitted

print(feat.head())
print(feat.describe().T[["mean", "std", "min", "max"]].round(2))`,
  docs: [["scikit-learn: Preprocessing data", "https://scikit-learn.org/stable/modules/preprocessing.html"],
         ["scikit-learn: TargetEncoder", "https://scikit-learn.org/stable/modules/preprocessing.html#target-encoder"]],
},
{
  id: "feature-selection",
  title: "Feature Selection",
  category: "Feature Engineering",
  tags: ["SelectKBest", "mutual information", "RFE", "L1", "variance threshold", "dimensionality"],
  summary: "Keep the features that carry signal. Filter methods (statistics), wrapper methods (RFE) and embedded methods (L1, tree importance) trade speed against accuracy.",
  when: [
    "Many features relative to rows.",
    "You want a simpler, faster or more explainable model.",
  ],
  params: [
    ["VarianceThreshold", "Drop (near-)constant features."],
    ["SelectKBest(mutual_info_classif, k)", "Filter: rank features by dependence on the target, including non-linear dependence."],
    ["RFECV", "Wrapper: recursively drop the weakest features, choosing how many by CV."],
    ["SelectFromModel(L1 or tree model)", "Embedded: keep features the model relies on."],
  ],
  pros: ["Less overfitting, faster training, easier explanation."],
  cons: ["Wrapper methods are expensive.", "Correlated features can make selection unstable."],
  gotchas: ["Run selection INSIDE cross-validation (in a Pipeline). Selecting on all data, then cross-validating, leaks and inflates scores."],
  code: `from sklearn.datasets import make_classification
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.feature_selection import VarianceThreshold, SelectKBest, mutual_info_classif, RFECV, SelectFromModel
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score

X, y = make_classification(n_samples=600, n_features=40, n_informative=6, n_redundant=4, random_state=0)

base = make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000))
print("All 40 features:", cross_val_score(base, X, y, cv=5).mean().round(3))

kbest = make_pipeline(VarianceThreshold(), SelectKBest(mutual_info_classif, k=10),
                      StandardScaler(), LogisticRegression(max_iter=2000))
print("SelectKBest(10): ", cross_val_score(kbest, X, y, cv=5).mean().round(3))

l1 = make_pipeline(StandardScaler(),
                   SelectFromModel(LogisticRegression(l1_ratio=1, alpha=10)),   # L1 (sklearn ≥ 1.10 API)
                   LogisticRegression(max_iter=2000))
print("L1-selected:     ", cross_val_score(l1, X, y, cv=5).mean().round(3))

rfe = RFECV(LogisticRegression(max_iter=2000), step=2, cv=5).fit(StandardScaler().fit_transform(X), y)
print("RFECV chose", rfe.n_features_, "features")`,
  docs: [["scikit-learn: Feature selection", "https://scikit-learn.org/stable/modules/feature_selection.html"]],
},

// ───────────────────────── Recommender Systems ─────────────────────────
{
  id: "recommenders",
  title: "Recommender Systems (Collaborative Filtering)",
  category: "Recommender Systems",
  tags: ["collaborative filtering", "matrix factorization", "SVD", "item-item", "cosine similarity", "implicit feedback"],
  summary: "Recommend items from the behavior of similar users or items. Item-item similarity is simple and strong; matrix factorization learns hidden 'taste' factors.",
  when: [
    "You have user–item interactions (ratings, purchases, clicks).",
    "Start with popularity and item-item baselines, then try factorization.",
    "Cold start (new users or items): fall back to content features or popularity.",
  ],
  params: [
    ["Item-item cosine", "Items are similar if the same users interact with them."],
    ["TruncatedSVD(n_components)", "Factorizes the user–item matrix into latent factors."],
    ["Implicit feedback", "Clicks and purchases (no explicit ratings): use ALS or BPR (the implicit library)."],
    ["Metrics", "Precision@k, recall@k, NDCG@k on held-out interactions."],
  ],
  pros: ["Needs no item metadata.", "Captures tastes that are hard to describe."],
  cons: ["Cold start.", "Popularity bias.", "Very sparse matrices."],
  gotchas: ["Split by time (train on past, test on later interactions) to mimic real use."],
  code: `import numpy as np
import pandas as pd
from scipy.sparse import csr_matrix
from sklearn.decomposition import TruncatedSVD
from sklearn.metrics.pairwise import cosine_similarity

rng = np.random.default_rng(0)
n_users, n_items = 200, 50
taste = rng.normal(size=(n_users, 3))
item_f = rng.normal(size=(n_items, 3))
scores = taste @ item_f.T
interactions = [(u, i) for u in range(n_users) for i in np.argsort(-scores[u])[:8] if rng.random() < .8]
df = pd.DataFrame(interactions, columns=["user", "item"])
R = csr_matrix((np.ones(len(df)), (df["user"], df["item"])), shape=(n_users, n_items))

# 1) Item-item collaborative filtering
sim = cosine_similarity(R.T)
np.fill_diagonal(sim, 0)
def recommend_itemitem(u, k=5):
    seen = R[u].toarray().ravel()
    s = sim @ seen
    s[seen > 0] = -np.inf
    return np.argsort(-s)[:k]

# 2) Matrix factorization
svd = TruncatedSVD(n_components=8, random_state=0)
U = svd.fit_transform(R)
pred = U @ svd.components_
def recommend_svd(u, k=5):
    p = pred[u].copy()
    p[R[u].toarray().ravel() > 0] = -np.inf
    return np.argsort(-p)[:k]

u = 0
print("User 0 has:", sorted(df.loc[df.user == u, "item"]))
print("Item-item recs:", recommend_itemitem(u))
print("SVD recs:      ", recommend_svd(u))
print("True best unseen:", [i for i in np.argsort(-scores[u]) if R[u, i] == 0][:5])`,
  docs: [["scikit-learn: TruncatedSVD", "https://scikit-learn.org/stable/modules/generated/sklearn.decomposition.TruncatedSVD.html"],
         ["implicit (ALS/BPR for implicit feedback)", "https://benfred.github.io/implicit/"]],
},

// ───────────────────────── Survival Analysis ─────────────────────────
{
  id: "survival",
  title: "Survival Analysis (Kaplan-Meier & Cox)",
  category: "Survival Analysis",
  tags: ["time-to-event", "censoring", "churn", "Kaplan-Meier", "Cox proportional hazards", "lifelines"],
  summary: "Model time until an event (churn, failure, conversion) while correctly handling censored cases: those who haven't had the event yet.",
  when: [
    "'How long until customers churn?', 'When will this machine fail?'",
    "Any time some subjects haven't experienced the event by the end of the data.",
  ],
  params: [
    ["duration, event", "Time observed, and 1 if the event happened (0 = censored)."],
    ["KaplanMeierFitter", "Non-parametric survival curve; compare groups with the log-rank test."],
    ["CoxPHFitter", "Regression on the hazard; exp(coef) is a hazard ratio."],
    ["check_assumptions", "Cox assumes proportional hazards over time. Test it."],
  ],
  pros: ["Uses censored data properly instead of dropping it or treating it as 'no event'."],
  cons: ["Cox assumes proportional hazards.", "Needs a clearly defined start time."],
  gotchas: ["Never just drop censored rows or treat them as non-events. Both bias the results."],
  code: `from lifelines import KaplanMeierFitter, CoxPHFitter
from lifelines.datasets import load_rossi
from lifelines.statistics import logrank_test

df = load_rossi()            # bundled dataset: weeks until re-arrest; arrest=1 means event observed
print(df.head(3))

kmf = KaplanMeierFitter()
for fin, g in df.groupby("fin"):
    kmf.fit(g["week"], g["arrest"], label=f"financial aid={fin}")
    print(f"aid={fin}: P(no re-arrest by week 52) = {kmf.predict(52):.3f}")

aid, no = df[df.fin == 1], df[df.fin == 0]
print("Log-rank p =", round(logrank_test(aid.week, no.week, aid.arrest, no.arrest).p_value, 4))

cph = CoxPHFitter().fit(df, duration_col="week", event_col="arrest")
print(cph.summary[["exp(coef)", "p"]].round(3))     # exp(coef) < 1 lowers the hazard
# cph.check_assumptions(df)   # proportional-hazards diagnostics
# kmf.plot_survival_function() # matplotlib plot`,
  docs: [["lifelines documentation", "https://lifelines.readthedocs.io/en/latest/"]],
},

// ───────────────────────── NLP ─────────────────────────
{
  id: "hf-transformers",
  title: "Transformers with Hugging Face",
  category: "NLP",
  tags: ["transformers", "BERT", "pretrained", "pipeline", "fine-tuning", "zero-shot"],
  summary: "Use pretrained transformer models for sentiment, classification, NER, summarization or zero-shot labeling in a few lines, and fine-tune them on your own labels.",
  when: [
    "Text tasks where TF-IDF isn't accurate enough.",
    "Zero-shot classification when you have no labels yet.",
    "Fine-tune when you have a few thousand labeled examples.",
  ],
  params: [
    ["pipeline(task, model=)", "One-line inference: 'sentiment-analysis', 'zero-shot-classification', 'ner', 'summarization'."],
    ["device", "-1 = CPU, 0 = first GPU ('mps' on Apple silicon)."],
    ["Trainer / AutoModelForSequenceClassification", "Fine-tuning on your labels."],
    ["batch_size", "Pass lists, not one text at a time, for speed."],
  ],
  pros: ["State-of-the-art accuracy.", "Thousands of pretrained models."],
  cons: ["Slow on CPU for big volumes.", "Models are hundreds of MB.", "Less transparent than linear models."],
  gotchas: [
    "Always pin the model name. The default model for a task can change between library versions.",
    "Check the model card's license and training data before using it in production.",
  ],
  runNote: "Downloads models from huggingface.co on first run (~250 MB for these two), so it wasn't run end to end in testing. The pipeline code was checked with a stand-in model.",
  code: `# pip install transformers torch
from transformers import pipeline

sentiment = pipeline("sentiment-analysis",
                     model="distilbert/distilbert-base-uncased-finetuned-sst-2-english")
print(sentiment(["The new dashboard is fantastic!",
                 "Support never answered my ticket."]))

# Zero-shot: label text with categories you choose, no training
zs = pipeline("zero-shot-classification", model="facebook/bart-large-mnli")
result = zs("My card was charged twice for one order",
            candidate_labels=["billing", "shipping", "technical issue", "account"])
print(list(zip(result["labels"], [round(s, 3) for s in result["scores"]])))`,
  docs: [["Hugging Face: Pipelines", "https://huggingface.co/docs/transformers/main_classes/pipelines"],
         ["Hugging Face: Fine-tuning a pretrained model", "https://huggingface.co/docs/transformers/training"]],
},
);
