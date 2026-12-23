// Explainable AI (XAI): understanding what models learned and why they predict what they do.

ENTRIES.push(
{
  id: "xai-overview",
  title: "Explainable AI: Which Method When",
  category: "Explainable AI",
  tags: ["XAI", "interpretability", "global", "local", "model-agnostic", "glass box", "explainability"],
  summary: "Explanations answer different questions. Global methods describe what the model learned overall; local methods explain one prediction. Before reaching for any of them, check whether an inherently interpretable model is accurate enough.",
  when: [
    "Which features matter overall? → permutation importance, mean |SHAP|.",
    "How does the prediction change with a feature? → partial dependence / ICE.",
    "Why this prediction for this person? → SHAP waterfall, LIME.",
    "What would have to change to flip it? → counterfactuals.",
    "Can I describe the whole model simply? → global surrogate tree.",
    "Neural networks on images or text → Integrated Gradients, SHAP.",
  ],
  params: [
    ["Global vs local", "Whole-model behavior vs one prediction."],
    ["Model-agnostic vs specific", "Works on any model (permutation, LIME, KernelSHAP) vs uses its internals (TreeSHAP, gradients)."],
    ["Glass-box models", "Linear/logistic regression, shallow trees, GAMs/EBMs: the model is the explanation."],
    ["Fidelity", "How faithfully an explanation reflects the real model. Always check it for surrogates and LIME."],
  ],
  pros: ["Builds trust, finds leakage and bugs, supports fairness reviews and regulation (e.g. adverse-action reasons)."],
  cons: ["Post-hoc explanations are approximations. Different methods can disagree."],
  gotchas: [
    "Explanations describe the MODEL, not the world. A feature can matter to the model without causing the outcome.",
    "Correlated features split credit between them in SHAP and permutation importance. Group them or interpret with care.",
  ],
  code: `# Glass box first: is a simple, readable model nearly as good as a black box?
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import HistGradientBoostingClassifier

X, y = load_breast_cancer(return_X_y=True)
candidates = {
    "Shallow tree (depth 3)  [glass box]": DecisionTreeClassifier(max_depth=3, random_state=0),
    "Sparse logistic (L1)    [glass box]": make_pipeline(StandardScaler(), LogisticRegression(l1_ratio=1, alpha=10)),
    "Gradient boosting       [black box]": HistGradientBoostingClassifier(random_state=0),
}
for name, m in candidates.items():
    s = cross_val_score(m, X, y, cv=5, scoring="roc_auc")
    print(f"{name}  ROC-AUC {s.mean():.3f} ± {s.std():.3f}")

# If the glass box is within noise of the black box, ship the glass box.
# Otherwise: black box + SHAP / PDP / counterfactuals (see the other Explainable AI pages).
# Explainable Boosting Machines (pip install interpret) are glass boxes that often match boosting.`,
  docs: [["Interpretable Machine Learning (Christoph Molnar, free book)", "https://christophm.github.io/interpretable-ml-book/"],
         ["InterpretML (Explainable Boosting Machines)", "https://interpret.ml/docs/"]],
},
{
  id: "shap",
  title: "SHAP (Shapley Additive Explanations)",
  category: "Explainable AI",
  tags: ["SHAP", "Shapley values", "TreeExplainer", "beeswarm", "waterfall", "feature attribution", "local", "global"],
  summary: "SHAP splits each prediction into contributions from each feature, based on Shapley values from game theory. Contributions add up exactly to the prediction minus the average prediction, so one method gives both local and global explanations.",
  when: [
    "Explaining tree models (fast, exact with TreeExplainer).",
    "Per-prediction reasons ('why was this loan declined?').",
    "A global importance ranking that also shows direction (beeswarm).",
  ],
  params: [
    ["shap.Explainer(model, X_background)", "Picks the right algorithm: Tree, Linear, Permutation or Kernel."],
    ["shap.plots.beeswarm(sv)", "Global: every row's SHAP value per feature, colored by feature value."],
    ["shap.plots.waterfall(sv[i])", "Local: how each feature pushed one prediction up or down."],
    ["shap.plots.scatter(sv[:, 'feat'])", "Dependence: SHAP value vs feature value (shows non-linearity)."],
    ["Background data", "Optional for trees (TreeExplainer(model, data=sample) switches to 'interventional' mode); required for model-agnostic explainers."],
  ],
  pros: ["Solid theory: contributions are consistent and sum to the prediction.", "Fast and exact for tree models.", "Excellent plots."],
  cons: ["KernelExplainer (any model) is slow.", "Assumes features can vary independently, which can create unrealistic combinations with correlated features."],
  gotchas: [
    "For classifiers, check which output you're explaining: class 1's probability, or log-odds.",
    "SHAP values depend on the background data. Use a representative sample.",
    "If TreeExplainer raises an additivity error with a background sample, drop data= (tree-path mode) or pass check_additivity=False and verify the sums yourself.",
  ],
  images: [["assets/figures/shap-1.webp", "SHAP beeswarm plot for a diabetes progression model: each dot is a patient, positioned by its SHAP value per feature and colored by feature value; BMI and s5 are the most influential."],
           ["assets/figures/shap-2.webp", "SHAP waterfall plot for one patient, showing how each feature moved the prediction from the average to this patient's predicted value."]],
  code: `# pip install shap
import shap
import matplotlib.pyplot as plt
from sklearn.datasets import load_diabetes
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor

X, y = load_diabetes(return_X_y=True, as_frame=True)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, random_state=0)
model = RandomForestRegressor(n_estimators=300, random_state=0).fit(X_tr, y_tr)

explainer = shap.TreeExplainer(model)    # tree-path algorithm: exact, no background sample needed
sv = explainer(X_te)                     # Explanation object: values, base_values, data

# Global: which features matter, and in which direction
shap.plots.beeswarm(sv, max_display=10, show=False)
plt.title("BMI and s5 drive predicted disease progression", loc="left", fontweight="semibold")
plt.tight_layout()
plt.show()

# Local: why did patient 0 get this prediction?
shap.plots.waterfall(sv[0], max_display=8, show=False)
plt.gcf().set_size_inches(10, 5.5)
lo, hi = plt.gcf().axes[0].get_xlim()
for a in plt.gcf().axes:                   # shap stacks twin axes: widen all of them together
    a.set_xlim(lo - 0.2 * (hi - lo), hi)   # room on the left so small values don't hit the labels
plt.title("Why patient 0 is predicted above average", loc="left", fontweight="semibold")
plt.tight_layout()
plt.show()

print("Check additivity:", round(sv.base_values[0] + sv.values[0].sum(), 2), "=", round(model.predict(X_te.iloc[[0]])[0], 2))`,
  docs: [["SHAP documentation", "https://shap.readthedocs.io/en/latest/"],
         ["Interpretable ML book: SHAP", "https://christophm.github.io/interpretable-ml-book/shap.html"]],
},
{
  id: "lime",
  title: "LIME (Local Surrogate Explanations)",
  category: "Explainable AI",
  tags: ["LIME", "local surrogate", "model-agnostic", "text explanations", "tabular"],
  summary: "LIME explains one prediction by perturbing that row, watching how the model's output changes, and fitting a small weighted linear model around it. It works with any model that outputs probabilities, including text and image models.",
  when: [
    "Quick local explanations for any black-box model.",
    "Text classifiers: highlights the words that drove a prediction.",
  ],
  params: [
    ["LimeTabularExplainer(X_train, feature_names, class_names, mode)", "Learns feature distributions for sampling."],
    ["explain_instance(row, predict_proba, num_features)", "Explanation for one row."],
    ["num_samples", "Perturbations per explanation (default 5000). More = more stable."],
    ["kernel_width", "How local 'local' is. Results are sensitive to it."],
    ["LimeTextExplainer", "Same idea for text: removes words and watches the prediction."],
  ],
  pros: ["Model-agnostic.", "Intuitive output: a few weighted conditions."],
  cons: ["Explanations can change between runs. Fix random_state and check stability.", "The local linear fit may not be faithful (check exp.score)."],
  gotchas: ["Prefer SHAP for tree models: it's exact and consistent. Use LIME when SHAP is impractical."],
  images: [["assets/figures/lime-1.webp", "LIME explanation for one tumor classified as benign: horizontal blue bars for the six most influential feature conditions, each pushing the prediction toward benign."]],
  code: `# pip install lime
import numpy as np
import matplotlib.pyplot as plt
from lime.lime_tabular import LimeTabularExplainer
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier

data = load_breast_cancer()
X_tr, X_te, y_tr, y_te = train_test_split(data.data, data.target, stratify=data.target, random_state=0)
model = RandomForestClassifier(n_estimators=300, random_state=0).fit(X_tr, y_tr)

explainer = LimeTabularExplainer(X_tr, feature_names=list(data.feature_names),
                                 class_names=list(data.target_names), mode="classification",
                                 discretize_continuous=True, random_state=0)
i = 3
exp = explainer.explain_instance(X_te[i], model.predict_proba, num_features=6, num_samples=5000)

print("Model P(benign):", model.predict_proba(X_te[[i]])[0, 1].round(3))
print("Local fit R² (fidelity):", round(exp.score, 3))
for condition, weight in exp.as_list():
    print(f"{weight:+.3f}  {condition}")

fig = exp.as_pyplot_figure()
fig.set_size_inches(9, 4.5)
ax = fig.axes[0]
for bar in ax.patches:                                              # gallery palette instead of LIME's green/red
    bar.set_color("#257de0" if bar.get_width() > 0 else "#f47230")
ax.set_title("")                                                    # replace LIME's default title
ax.set_title("Why this tumor is classified benign (LIME)", loc="left", fontweight="semibold")
ax.spines[["top", "right"]].set_visible(False)
plt.tight_layout()
plt.show()`,
  docs: [["LIME on GitHub", "https://github.com/marcotcr/lime"],
         ["Interpretable ML book: LIME", "https://christophm.github.io/interpretable-ml-book/lime.html"]],
},
{
  id: "pdp-ice",
  title: "Partial Dependence & ICE Plots",
  category: "Explainable AI",
  tags: ["partial dependence", "PDP", "ICE", "individual conditional expectation", "feature effect", "interaction"],
  summary: "Partial dependence shows how the average prediction changes as one feature varies. ICE curves show the same for each individual row, revealing when the effect differs between rows (interactions).",
  when: [
    "Understanding the shape of a feature's effect (linear? threshold? saturating?).",
    "Checking that a model's behavior makes domain sense (e.g. price up → demand down).",
  ],
  params: [
    ["PartialDependenceDisplay.from_estimator(model, X, features)", "One call, any scikit-learn model."],
    ["kind='both'", "Average curve (PDP) plus individual ICE lines."],
    ["features=[('a', 'b')]", "2-D partial dependence to see an interaction."],
    ["centered=True", "Start every ICE curve at zero so differences in shape stand out."],
    ["subsample", "Draw only some ICE lines for readability."],
  ],
  pros: ["Model-agnostic, intuitive, built into scikit-learn."],
  cons: ["The PDP averages away heterogeneity (that's what ICE is for).", "With correlated features it evaluates unrealistic combinations. Consider ALE plots (PyALE, alibi)."],
  gotchas: ["Read the rug/ticks: regions with little data give unreliable curves.",
            "Recent scikit-learn refuses integer feature columns here. Cast with X.astype(float) first."],
  images: [["assets/figures/pdp-ice-1.webp", "Partial dependence and ICE plots for three features of a bike-rental-style model: temperature rises then falls, hour shows commute peaks, and humidity has a flat then declining effect; thin ICE lines show individual variation around the bold average."]],
  code: `import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.inspection import PartialDependenceDisplay

rng = np.random.default_rng(0)
n = 3000
X = pd.DataFrame({"temperature": rng.uniform(-5, 38, n), "hour": rng.integers(0, 24, n),
                  "humidity": rng.uniform(20, 100, n), "workday": rng.integers(0, 2, n)})
commute = np.exp(-((X.hour - 8) ** 2) / 4) + np.exp(-((X.hour - 18) ** 2) / 4)
y = (40 + 6 * X.temperature - 0.15 * X.temperature ** 2 + 120 * commute * X.workday
     + 40 * np.exp(-((X.hour - 14) ** 2) / 10) * (1 - X.workday)
     - 0.8 * np.clip(X.humidity - 70, 0, None) + rng.normal(0, 10, n))
X = X.astype(float)            # recent scikit-learn rejects integer columns in partial dependence
model = HistGradientBoostingRegressor(random_state=0).fit(X, y)

fig, ax = plt.subplots(1, 3, figsize=(14, 4.6))
PartialDependenceDisplay.from_estimator(
    model, X, features=["temperature", "hour", "humidity"], kind="both", subsample=80, random_state=0,
    ice_lines_kw={"color": "#9dc8f7", "alpha": 0.35, "linewidth": 0.8},
    pd_line_kw={"color": "#1757ac", "linewidth": 2.5}, ax=ax)
for a in ax:
    a.spines[["top", "right"]].set_visible(False)
    a.legend().remove() if a.get_legend() else None
fig.suptitle("Rentals peak around 25°C; hour effects split by workday (spread of ICE lines)",
             x=0.01, ha="left", fontsize=13, fontweight="semibold")
fig.text(0.995, 0.005, "Simulated data · bold line = average (PDP), thin lines = individual rows (ICE)",
         ha="right", fontsize=8, color="#666666")
fig.tight_layout()
plt.show()`,
  docs: [["scikit-learn: Partial dependence and ICE plots", "https://scikit-learn.org/stable/modules/partial_dependence.html"]],
},
{
  id: "surrogate",
  title: "Global Surrogate Models",
  category: "Explainable AI",
  tags: ["surrogate", "distillation", "decision tree", "rules", "fidelity", "global explanation"],
  summary: "Train a simple, readable model (usually a shallow decision tree) to mimic the black box's predictions. If it's faithful, its rules describe what the complex model is doing.",
  when: ["Giving stakeholders a readable summary of a complex model.", "Auditing what a model learned overall."],
  params: [
    ["Fit on model predictions", "The surrogate's target is model.predict(X), not y."],
    ["Fidelity", "R² or accuracy of the surrogate vs the black box, on held-out data. Report it."],
    ["max_depth", "3–4 keeps it readable; deeper is more faithful but less useful."],
  ],
  pros: ["Model-agnostic.", "Produces human-readable rules."],
  cons: ["Explains the surrogate, which only approximates the model. Low fidelity makes it misleading."],
  gotchas: ["Never present surrogate rules without the fidelity score."],
  code: `from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.tree import DecisionTreeClassifier, export_text
from sklearn.metrics import accuracy_score

data = load_breast_cancer(as_frame=True)
X_tr, X_te, y_tr, y_te = train_test_split(data.data, data.target, stratify=data.target, random_state=0)
black_box = HistGradientBoostingClassifier(random_state=0).fit(X_tr, y_tr)

for depth in [2, 3, 4]:
    surrogate = DecisionTreeClassifier(max_depth=depth, random_state=0).fit(X_tr, black_box.predict(X_tr))
    fidelity = accuracy_score(black_box.predict(X_te), surrogate.predict(X_te))
    print(f"depth {depth}: agrees with the black box on {fidelity:.1%} of test rows")

surrogate = DecisionTreeClassifier(max_depth=3, random_state=0).fit(X_tr, black_box.predict(X_tr))
print(export_text(surrogate, feature_names=list(X_tr.columns), class_names=list(data.target_names)))
print(f"Black box accuracy vs truth: {accuracy_score(y_te, black_box.predict(X_te)):.3f}")`,
  docs: [["Interpretable ML book: Global surrogate", "https://christophm.github.io/interpretable-ml-book/global.html"]],
},
{
  id: "counterfactuals",
  title: "Counterfactual Explanations (DiCE)",
  category: "Explainable AI",
  tags: ["counterfactual", "what-if", "recourse", "DiCE", "actionable", "adverse action"],
  summary: "Find the smallest realistic changes to the inputs that would flip a prediction: 'Your loan would be approved if your debt were $4k lower.' Actionable explanations that people can use.",
  when: [
    "Decisions about people (credit, hiring, eligibility) where recourse matters.",
    "Probing model behavior near the decision boundary.",
  ],
  params: [
    ["features_to_vary", "Only features a person can change. Never age, ethnicity, etc."],
    ["permitted_range", "Keep suggestions realistic (income can't triple)."],
    ["total_CFs", "Several diverse options are more useful than one."],
    ["method", "'random' (fast), 'genetic', or 'kdtree' (picks real data points)."],
  ],
  pros: ["Directly actionable.", "Model-agnostic.", "Easy to understand: no weights or plots."],
  cons: ["Many valid counterfactuals exist; which to show is a design choice.", "Can suggest changes that are infeasible or not causal."],
  gotchas: ["A counterfactual shows what changes the MODEL's output. It doesn't guarantee the real-world outcome would change.",
            "With pandas 3, store numeric features as floats before using DiCE: it writes non-integer values into the data and integer columns now raise an error."],
  code: `# pip install dice-ml
import numpy as np
import pandas as pd
import dice_ml
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression

rng = np.random.default_rng(0)
n = 3000
df = pd.DataFrame({"income_k": rng.uniform(20, 150, n).round(),
                   "debt_k": rng.uniform(0, 60, n).round(),
                   "years_employed": rng.integers(0, 30, n),
                   "age": rng.integers(21, 70, n)}).astype(float)   # floats: DiCE writes non-integer values
score = 0.04 * df.income_k - 0.09 * df.debt_k + 0.08 * df.years_employed - 2
df["approved"] = (rng.random(n) < 1 / (1 + np.exp(-score))).astype(int)   # outcome stays integer

features = ["income_k", "debt_k", "years_employed", "age"]
model = make_pipeline(StandardScaler(), LogisticRegression()).fit(df[features], df["approved"])

d = dice_ml.Data(dataframe=df, continuous_features=features, outcome_name="approved")
m = dice_ml.Model(model=model, backend="sklearn")
dice = dice_ml.Dice(d, m, method="random")

applicant = pd.DataFrame([{"income_k": 45.0, "debt_k": 38.0, "years_employed": 2.0, "age": 29.0}])
print("P(approved) now:", model.predict_proba(applicant)[0, 1].round(3))

cf = dice.generate_counterfactuals(
    applicant, total_CFs=3, desired_class="opposite", random_seed=0,
    features_to_vary=["income_k", "debt_k", "years_employed"],        # never age
    permitted_range={"income_k": [45, 80], "debt_k": [0, 38]})
options = cf.cf_examples_list[0].final_cfs_df
print(options.assign(change_debt=options.debt_k - 38, change_income=options.income_k - 45))`,
  docs: [["DiCE documentation", "https://interpret.ml/DiCE/"],
         ["Interpretable ML book: Counterfactual explanations", "https://christophm.github.io/interpretable-ml-book/counterfactual.html"]],
},
{
  id: "integrated-gradients",
  title: "Explaining Neural Networks (Integrated Gradients)",
  category: "Explainable AI",
  tags: ["Integrated Gradients", "Captum", "saliency", "attribution", "deep learning", "PyTorch"],
  summary: "Integrated Gradients attributes a neural network's output to its inputs by accumulating gradients along a path from a baseline (e.g. all zeros) to the actual input. Captum implements it, and many related methods, for PyTorch.",
  when: ["PyTorch models on tabular, image or text data.", "Saliency maps for images; token attributions for text."],
  params: [
    ["IntegratedGradients(model)", "Captum attribution object."],
    ["baselines", "The 'absence of signal' reference: zeros, a blurred image, the training mean."],
    ["target", "Which output (class index) to explain."],
    ["n_steps", "Integration steps; 50 is usually enough."],
    ["return_convergence_delta=True", "Attributions should sum to output(x) − output(baseline); delta measures the error."],
  ],
  pros: ["Theoretically grounded (completeness).", "Works on any differentiable model."],
  cons: ["The choice of baseline changes the result.", "Raw gradient saliency maps are noisy. Integrated Gradients and SmoothGrad are better."],
  gotchas: ["Explain the model in eval() mode, and use the same preprocessing as in training."],
  images: [["assets/figures/integrated-gradients-1.webp", "Horizontal bar chart of Integrated Gradients attributions for one prediction of a neural network: the eight largest features, blue bars pushing toward benign and orange toward malignant."]],
  code: `# pip install captum torch
import numpy as np
import torch
from torch import nn
import matplotlib.pyplot as plt
from captum.attr import IntegratedGradients
from sklearn.datasets import load_breast_cancer
from sklearn.preprocessing import StandardScaler

torch.manual_seed(0)
data = load_breast_cancer()
X = torch.tensor(StandardScaler().fit_transform(data.data), dtype=torch.float32)
y = torch.tensor(data.target)

model = nn.Sequential(nn.Linear(30, 32), nn.ReLU(), nn.Linear(32, 2))
opt = torch.optim.Adam(model.parameters(), lr=1e-2)
for _ in range(200):
    opt.zero_grad(); nn.functional.cross_entropy(model(X), y).backward(); opt.step()
model.eval()

i = 10
x = X[i:i + 1]
pred = model(x).argmax(1).item()
ig = IntegratedGradients(model)
attr, delta = ig.attribute(x, baselines=torch.zeros_like(x), target=pred, n_steps=50, return_convergence_delta=True)
attr = attr.detach().numpy()[0]
print(f"Predicted: {data.target_names[pred]}  convergence delta: {delta.item():.4f}")

top = np.argsort(np.abs(attr))[-8:]
names = [data.feature_names[j] for j in top]
colors = ["#257de0" if a > 0 else "#f47230" for a in attr[top]]
fig, ax = plt.subplots(figsize=(9, 4.5))
ax.barh(names, attr[top], color=colors, height=0.6)
ax.axvline(0, color="#666666", lw=1)
ax.spines[["top", "right", "left"]].set_visible(False); ax.tick_params(left=False)
ax.set_title(f"Which inputs pushed this prediction toward '{data.target_names[pred]}'", loc="left", fontweight="semibold")
ax.set_xlabel(f"Attribution (blue: toward {data.target_names[pred]}, orange: against)", color="#666666")
fig.tight_layout()
plt.show()`,
  docs: [["Captum documentation", "https://captum.ai/"],
         ["Axiomatic Attribution for Deep Networks (Integrated Gradients paper)", "https://arxiv.org/abs/1703.01365"]],
},
);
