// Deep learning, AI & LLMs, and MLOps.

ENTRIES.push(
// ───────────────────────── Deep Learning ─────────────────────────
{
  id: "cnn",
  title: "Convolutional Neural Network (Images)",
  category: "Deep Learning",
  tags: ["CNN", "PyTorch", "images", "convolution", "pooling", "computer vision"],
  summary: "Convolutions learn local patterns (edges, textures, shapes) that are shared across an image. They're the standard architecture for image data.",
  when: [
    "Image classification, detection, segmentation.",
    "Also 1D signals (audio, sensors) with Conv1d.",
    "Real projects: start from a pretrained model (torchvision, timm) and fine-tune.",
  ],
  params: [
    ["Conv2d(in, out, kernel_size, padding)", "Learns 'out' filters; padding=1 with kernel 3 keeps the size."],
    ["MaxPool2d(2)", "Halves width and height."],
    ["Data augmentation", "Random flips, crops and color jitter reduce overfitting (torchvision.transforms)."],
    ["Transfer learning", "Load pretrained weights, replace the last layer, fine-tune."],
  ],
  pros: ["Far better than flat MLPs on images.", "Pretrained models make small datasets workable."],
  cons: ["Needs a GPU for real image sizes.", "Data-hungry when trained from scratch."],
  gotchas: ["Normalize inputs with the same mean/std the pretrained model was trained with."],
  code: `import torch
from torch import nn
from torch.utils.data import TensorDataset, DataLoader
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split

torch.manual_seed(0)
X, y = load_digits(return_X_y=True)                  # 8x8 grayscale digits, offline
X = torch.tensor(X / 16.0, dtype=torch.float32).reshape(-1, 1, 8, 8)
y = torch.tensor(y)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=0)
loader = DataLoader(TensorDataset(X_tr, y_tr), batch_size=64, shuffle=True)

model = nn.Sequential(
    nn.Conv2d(1, 16, kernel_size=3, padding=1), nn.ReLU(), nn.MaxPool2d(2),   # -> 16x4x4
    nn.Conv2d(16, 32, kernel_size=3, padding=1), nn.ReLU(), nn.MaxPool2d(2),  # -> 32x2x2
    nn.Flatten(), nn.Linear(32 * 2 * 2, 64), nn.ReLU(), nn.Linear(64, 10),
)
opt = torch.optim.Adam(model.parameters(), lr=3e-3)
loss_fn = nn.CrossEntropyLoss()

for epoch in range(15):
    model.train()
    for xb, yb in loader:
        opt.zero_grad()
        loss_fn(model(xb), yb).backward()
        opt.step()

model.eval()
with torch.no_grad():
    acc = (model(X_te).argmax(1) == y_te).float().mean()
print(f"Test accuracy: {acc:.3f}")

# Transfer learning on real images (downloads weights):
# from torchvision.models import resnet18, ResNet18_Weights
# m = resnet18(weights=ResNet18_Weights.DEFAULT); m.fc = nn.Linear(m.fc.in_features, n_classes)`,
  docs: [["PyTorch: Training a classifier", "https://docs.pytorch.org/tutorials/beginner/blitz/cifar10_tutorial.html"],
         ["PyTorch: Transfer learning tutorial", "https://docs.pytorch.org/tutorials/beginner/transfer_learning_tutorial.html"]],
},
{
  id: "lstm",
  title: "Recurrent Networks / LSTM (Sequences)",
  category: "Deep Learning",
  tags: ["RNN", "LSTM", "GRU", "sequence", "PyTorch", "forecasting"],
  summary: "LSTMs carry a memory along a sequence, making them suited to ordered data like sensor streams and event logs. For text, transformers have largely replaced them.",
  when: [
    "Sequential data with long-range dependencies and lots of training data.",
    "Simple tabular forecasting: try lag features + gradient boosting first. It's often as good and much simpler.",
  ],
  params: [
    ["nn.LSTM(input_size, hidden_size, num_layers, batch_first=True)", "Input shape (batch, time, features)."],
    ["Window length", "How many past steps the model sees."],
    ["GRU", "Simpler LSTM variant with fewer parameters; found comparable to LSTM in benchmarks (Chung et al., 2014)."],
    ["Gradient clipping", "clip_grad_norm_ prevents exploding gradients."],
  ],
  pros: ["Handles variable-length sequences.", "Learns temporal patterns without hand-made lag features."],
  cons: ["Slow to train, sequential by nature.", "Often beaten by simpler baselines on small datasets."],
  gotchas: ["Scale inputs, and split train/test by time, never randomly."],
  code: `import numpy as np
import torch
from torch import nn

torch.manual_seed(0)
t = np.arange(0, 400, 0.1)
series = np.sin(t) + 0.5 * np.sin(t / 3) + np.random.default_rng(0).normal(0, 0.05, len(t))

window = 40
X = np.stack([series[i:i + window] for i in range(len(series) - window)])
y = series[window:]
split = int(0.8 * len(X))                                   # time-ordered split
to_t = lambda a: torch.tensor(a, dtype=torch.float32)
X_tr, y_tr = to_t(X[:split]).unsqueeze(-1), to_t(y[:split]).unsqueeze(-1)
X_te, y_te = to_t(X[split:]).unsqueeze(-1), to_t(y[split:]).unsqueeze(-1)

class Forecaster(nn.Module):
    def __init__(self):
        super().__init__()
        self.lstm = nn.LSTM(input_size=1, hidden_size=32, batch_first=True)
        self.head = nn.Linear(32, 1)
    def forward(self, x):
        out, _ = self.lstm(x)
        return self.head(out[:, -1])          # use the last time step

model = Forecaster()
opt = torch.optim.Adam(model.parameters(), lr=5e-3)
for epoch in range(8):
    perm = torch.randperm(len(X_tr))
    for i in range(0, len(perm), 128):
        idx = perm[i:i + 128]
        opt.zero_grad()
        loss = nn.functional.mse_loss(model(X_tr[idx]), y_tr[idx])
        loss.backward()
        nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()

model.eval()
with torch.no_grad():
    mae = (model(X_te) - y_te).abs().mean()
naive = (to_t(X[split:, -1]).unsqueeze(-1) - y_te).abs().mean()   # predict "same as last"
print(f"LSTM MAE: {mae:.4f}   naive last-value MAE: {naive:.4f}")`,
  docs: [["PyTorch: nn.LSTM", "https://docs.pytorch.org/docs/stable/generated/torch.nn.LSTM.html"]],
},

// ───────────────────────── AI & LLMs ─────────────────────────
{
  id: "llm-api",
  title: "Calling an LLM API (Claude)",
  category: "AI & LLMs",
  tags: ["LLM", "Claude", "Anthropic", "API", "structured output", "extraction", "tool use"],
  summary: "Use a large language model for text tasks that would otherwise need a custom model: classification, extraction into structured fields, summarization and data cleaning.",
  when: [
    "Unstructured text → structured columns (extract fields from reviews, emails, PDFs).",
    "Labeling data with no training set.",
    "Prototyping before you train a cheaper dedicated model.",
  ],
  params: [
    ["model", "Bigger models are more accurate; smaller ones are cheaper and faster for bulk work."],
    ["max_tokens", "Upper bound on output length."],
    ["system", "Instructions that apply to the whole conversation."],
    ["tools + tool_choice", "Forces the reply into a JSON schema you define: reliable structured output."],
    ["output_config={'format': {'type': 'json_schema', 'schema': {...}}}", "Newer alternative to a tool: the reply is JSON matching your schema."],
  ],
  pros: ["Zero-shot on many tasks.", "Handles messy, varied text."],
  cons: ["Per-call cost and latency.", "Can be wrong in confident-sounding ways."],
  gotchas: [
    "Evaluate on a labeled sample before trusting LLM outputs at scale, as you would any model.",
    "Keep API keys in environment variables, never in code or notebooks.",
    "API version 2026-10-21 (sent by default from Python SDK 2.0) removed temperature, top_p and top_k: sending any of them returns a 400 error. For consistent labels, use a fixed schema and clear instructions instead.",
    "Don't send personal or confidential data without checking your organization's policy.",
  ],
  runNote: "Needs an ANTHROPIC_API_KEY, so it wasn't run against the live API in testing. It was run against a stand-in server that returns the same response shape.",
  code: `# pip install anthropic ; export ANTHROPIC_API_KEY=...
import anthropic

client = anthropic.Anthropic()          # reads ANTHROPIC_API_KEY from the environment
MODEL = "claude-sonnet-5-5"

# 1) Plain text in, text out
msg = client.messages.create(
    model=MODEL, max_tokens=300,
    messages=[{"role": "user", "content": "In two sentences, when should I use median instead of mean?"}],
)
print(msg.content[0].text)

# 2) Structured extraction with a tool schema
reviews = ["Arrived late and the box was crushed, but support refunded me fast. 3/5",
           "Love it! Battery lasts all week."]
tool = {
    "name": "record_review",
    "description": "Record structured fields extracted from a product review.",
    "input_schema": {
        "type": "object",
        "properties": {
            "sentiment": {"type": "string", "enum": ["positive", "neutral", "negative"]},
            "topics": {"type": "array", "items": {"type": "string"}},
            "rating": {"type": ["integer", "null"], "description": "Star rating if stated"},
        },
        "required": ["sentiment", "topics", "rating"],
    },
}
rows = []
for text in reviews:
    resp = client.messages.create(
        model=MODEL, max_tokens=300,
        tools=[tool], tool_choice={"type": "tool", "name": "record_review"},
        messages=[{"role": "user", "content": f"Extract fields from this review:\\n\\n{text}"}],
    )
    rows.append(next(b.input for b in resp.content if b.type == "tool_use"))
print(rows)`,
  docs: [["Claude API documentation", "https://platform.claude.com/docs/en/home"],
         ["Anthropic Python SDK", "https://github.com/anthropics/anthropic-sdk-python"]],
},
{
  id: "embeddings",
  title: "Embeddings & Semantic Search",
  category: "AI & LLMs",
  tags: ["embeddings", "vectors", "semantic search", "sentence-transformers", "cosine similarity", "vector database"],
  summary: "An embedding model maps text to a vector so that similar meanings end up close together. Use embeddings for search, deduplication, clustering, or as features for any ML model.",
  when: [
    "Search by meaning, not keywords ('refund' should match 'money back').",
    "Clustering or deduplicating text.",
    "Features for classifiers when you have few labels.",
  ],
  params: [
    ["model", "all-MiniLM-L6-v2 is small and fast; larger models are more accurate."],
    ["normalize_embeddings=True", "Then a dot product equals cosine similarity."],
    ["Vector index", "Thousands of docs: a numpy dot product is fine. Millions: FAISS, pgvector, Chroma, LanceDB."],
  ],
  pros: ["Captures synonyms and paraphrases.", "Reusable across tasks."],
  cons: ["Exact matches (IDs, codes) can rank worse than with keyword search."],
  gotchas: [
    "Hybrid search (BM25 keyword + embeddings) is worth testing, especially when queries contain exact terms like IDs or product names that embeddings blur.",
    "Use the same model for documents and queries; re-embed everything if you switch models.",
  ],
  runNote: "Downloads a ~90 MB model from huggingface.co on first run, so it wasn't run end to end in testing. The search logic was run with a stand-in encoder.",
  code: `# pip install sentence-transformers
import numpy as np
from sentence_transformers import SentenceTransformer

docs = [
    "How do I get my money back for a cancelled order?",
    "Shipping usually takes 3-5 business days.",
    "Reset your password from the login page.",
    "We accept Visa, Mastercard and PayPal.",
    "Refunds are processed within 7 days of approval.",
]
model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
doc_emb = model.encode(docs, normalize_embeddings=True)          # shape (n_docs, 384)

def search(query, k=3):
    q = model.encode([query], normalize_embeddings=True)[0]
    scores = doc_emb @ q                                          # cosine similarity
    top = np.argsort(-scores)[:k]
    return [(round(float(scores[i]), 3), docs[i]) for i in top]

for hit in search("refund policy"):
    print(hit)`,
  docs: [["Sentence Transformers documentation", "https://sbert.net/"],
         ["FAISS", "https://github.com/facebookresearch/faiss"]],
},
{
  id: "rag",
  title: "Retrieval-Augmented Generation (RAG)",
  category: "AI & LLMs",
  tags: ["RAG", "retrieval", "LLM", "chunking", "grounding", "question answering", "documents"],
  summary: "Answer questions about your own documents: retrieve the most relevant chunks with embeddings, then ask the LLM to answer using only those chunks, with citations.",
  when: [
    "Q&A over internal docs, policies, tickets, research notes.",
    "The documents change often, or are too many to fit in a prompt.",
  ],
  params: [
    ["Chunk size", "~200–800 tokens, with some overlap, split on headings or paragraphs."],
    ["k", "Chunks retrieved per question (3–10)."],
    ["Prompt", "Tell the model to answer only from the context, cite chunk IDs, and say when the answer isn't there."],
    ["Evaluation", "Check retrieval (is the right chunk in the top k?) separately from answer quality."],
  ],
  pros: ["Grounds answers in your data.", "No fine-tuning needed; update by re-indexing."],
  cons: ["Retrieval misses lead to wrong or empty answers.", "More moving parts to evaluate."],
  gotchas: [
    "Most RAG failures are retrieval failures. Inspect the retrieved chunks first.",
    "If everything fits in the model's context window, just include it all. It's simpler and often better.",
  ],
  runNote: "Needs a model download and an ANTHROPIC_API_KEY, so it wasn't run end to end in testing. The retrieval and prompt-building steps were run with stand-ins.",
  code: `# pip install anthropic sentence-transformers
import numpy as np
import anthropic
from sentence_transformers import SentenceTransformer

documents = {
    "returns.md": "Items can be returned within 30 days. Refunds go to the original payment method "
                  "within 7 days of the return being approved. Opened software cannot be returned.",
    "shipping.md": "Standard shipping takes 3-5 business days. Express shipping is next day if "
                   "ordered before 2pm. We ship to the US and Canada only.",
}

def chunk(text, size=40, overlap=10):           # words per chunk (use tokens in real projects)
    words = text.split()
    return [" ".join(words[i:i + size]) for i in range(0, len(words), size - overlap)]

chunks = [(name, c) for name, text in documents.items() for c in chunk(text)]
embedder = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
chunk_emb = embedder.encode([c for _, c in chunks], normalize_embeddings=True)

def retrieve(question, k=3):
    q = embedder.encode([question], normalize_embeddings=True)[0]
    return [chunks[i] for i in np.argsort(-(chunk_emb @ q))[:k]]

def answer(question):
    context = "\\n\\n".join(f"[{name}] {text}" for name, text in retrieve(question))
    client = anthropic.Anthropic()
    msg = client.messages.create(
        model="claude-sonnet-5-5", max_tokens=400,
        system="Answer using only the provided context. Cite sources in [brackets]. "
               "If the context doesn't contain the answer, say you don't know.",
        messages=[{"role": "user", "content": f"Context:\\n{context}\\n\\nQuestion: {question}"}],
    )
    return msg.content[0].text

print(answer("How long do refunds take?"))`,
  docs: [["Claude API documentation", "https://platform.claude.com/docs/en/home"],
         ["Sentence Transformers: Semantic search", "https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html"]],
},

// ───────────────────────── MLOps ─────────────────────────
{
  id: "save-models",
  title: "Saving & Loading Models",
  category: "MLOps",
  tags: ["joblib", "pickle", "persistence", "skops", "ONNX", "versioning"],
  summary: "Save the whole fitted Pipeline (preprocessing + model) with joblib, along with metadata: library versions, training date, metrics, and the feature list.",
  when: ["Any model you'll reuse beyond the notebook that trained it."],
  params: [
    ["joblib.dump(pipeline, path)", "Standard for scikit-learn objects."],
    ["Metadata JSON", "sklearn version, features, metrics, data snapshot ID."],
    ["skops.io", "Safer format that doesn't execute arbitrary code on load."],
    ["ONNX", "Portable format for serving outside Python (onnxruntime)."],
    ["torch.save(model.state_dict())", "PyTorch: save weights, rebuild the class, then load."],
  ],
  pros: ["Simple; the saved Pipeline guarantees identical preprocessing."],
  cons: ["Pickles may not load in a different library version."],
  gotchas: [
    "Never load a pickle/joblib file from an untrusted source. Loading can run arbitrary code.",
    "Pin library versions (requirements.txt) next to the saved model.",
  ],
  code: `import json, datetime
import joblib
import numpy as np
import sklearn
from sklearn.datasets import load_breast_cancer
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression

data = load_breast_cancer(as_frame=True)
X, y = data.data, data.target
pipe = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000)).fit(X, y)

joblib.dump(pipe, "model.joblib")
meta = {
    "trained_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    "sklearn_version": sklearn.__version__,
    "features": list(X.columns),
    "train_accuracy": round(pipe.score(X, y), 4),
}
with open("model.meta.json", "w") as f:
    json.dump(meta, f, indent=2)

loaded = joblib.load("model.joblib")
with open("model.meta.json") as f:
    meta_loaded = json.load(f)
assert meta_loaded["sklearn_version"] == sklearn.__version__, "version mismatch: retrain or pin"
assert np.array_equal(loaded.predict(X[meta_loaded["features"]]), pipe.predict(X))
print("Reloaded model gives identical predictions:", meta_loaded["train_accuracy"])`,
  docs: [["scikit-learn: Model persistence", "https://scikit-learn.org/stable/model_persistence.html"]],
},
{
  id: "serve-fastapi",
  title: "Serving a Model as an API (FastAPI)",
  category: "MLOps",
  tags: ["FastAPI", "REST", "deployment", "pydantic", "inference", "uvicorn"],
  summary: "Wrap a saved model in a small web API with input validation, so apps and other services can request predictions.",
  when: ["Real-time predictions for an app or another service.", "For batch scoring, a scheduled script is simpler."],
  params: [
    ["pydantic BaseModel", "Declares and validates the request body; bad input gets a 422 error."],
    ["Load once at startup", "Not per request."],
    ["uvicorn app:app --workers N", "Run the server."],
    ["/health endpoint", "For load balancers and monitoring."],
  ],
  pros: ["Automatic docs at /docs.", "Fast and type-checked."],
  cons: ["You own scaling, auth and monitoring. Managed platforms handle these for you."],
  gotchas: ["Log inputs and predictions (minus personal data) so you can monitor drift and debug."],
  code: `# pip install fastapi uvicorn httpx
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field
from sklearn.datasets import load_iris
from sklearn.ensemble import RandomForestClassifier

iris = load_iris()
model = RandomForestClassifier(random_state=0).fit(iris.data, iris.target)   # or joblib.load(...)

app = FastAPI(title="Iris classifier")

class Flower(BaseModel):
    sepal_length: float = Field(gt=0)
    sepal_width: float = Field(gt=0)
    petal_length: float = Field(gt=0)
    petal_width: float = Field(gt=0)

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/predict")
def predict(f: Flower):
    x = [[f.sepal_length, f.sepal_width, f.petal_length, f.petal_width]]
    proba = model.predict_proba(x)[0]
    return {"species": iris.target_names[proba.argmax()], "confidence": round(float(proba.max()), 3)}

# Run for real with:  uvicorn app:app --reload   (then open http://127.0.0.1:8000/docs)
client = TestClient(app)
print(client.get("/health").json())
print(client.post("/predict", json={"sepal_length": 6.1, "sepal_width": 2.8,
                                    "petal_length": 4.7, "petal_width": 1.2}).json())
print(client.post("/predict", json={"sepal_length": -1}).status_code)   # 422: validation error`,
  docs: [["FastAPI tutorial", "https://fastapi.tiangolo.com/tutorial/"]],
},
{
  id: "reproducibility",
  title: "Reproducibility: Seeds, Versions & Run Logs",
  category: "Experiments & Reproducibility",
  tags: ["seeds", "random_state", "requirements", "MLflow", "experiment tracking", "versioning"],
  summary: "Make results repeatable: fix seeds, pin package versions, keep data versioned, and log every run's parameters and metrics so you can compare them and go back.",
  when: ["Always, but it becomes critical once results are shared or models go to production."],
  params: [
    ["random_state / seeds", "Set for numpy, random, torch, and every estimator that takes one."],
    ["pip freeze > requirements.txt", "Or a lockfile (uv, poetry, conda-lock)."],
    ["Experiment log", "Params, metrics, data version, git commit per run."],
    ["MLflow / Weights & Biases", "Tracking servers with UIs for comparing runs."],
  ],
  pros: ["You can explain and recreate any result."],
  cons: ["Some GPU operations stay non-deterministic unless you force deterministic algorithms."],
  gotchas: ["Record the data version too. The same code on new data is a different experiment."],
  code: `import json, os, platform, random, subprocess, time
import numpy as np
import sklearn
from sklearn.datasets import load_wine
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import cross_val_score

def set_seed(seed=42):
    random.seed(seed)
    np.random.seed(seed)
    try:
        import torch
        torch.manual_seed(seed)
    except ImportError:
        pass

def git_commit():
    try:
        return subprocess.run(["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip() or None
    except OSError:          # no git installed, or no subprocesses (e.g. Python in the browser)
        return None

set_seed(42)
X, y = load_wine(return_X_y=True)
os.makedirs("runs", exist_ok=True)

for n_estimators in [50, 200]:
    params = {"n_estimators": n_estimators, "max_depth": 6, "random_state": 42}
    scores = cross_val_score(RandomForestClassifier(**params), X, y, cv=5)
    run = {"time": time.strftime("%Y-%m-%dT%H:%M:%S"), "params": params,
           "cv_accuracy": round(scores.mean(), 4), "cv_std": round(scores.std(), 4),
           "data": "sklearn wine v1", "git": git_commit(),
           "python": platform.python_version(), "sklearn": sklearn.__version__}
    with open("runs/log.jsonl", "a") as f:
        f.write(json.dumps(run) + "\\n")
    print(run["params"]["n_estimators"], run["cv_accuracy"])

# For a searchable history with a UI, log the same fields with MLflow instead
# (see "Experiment Tracking with MLflow").`,
  docs: [["scikit-learn: Controlling randomness", "https://scikit-learn.org/stable/common_pitfalls.html#controlling-randomness"],
         ["MLflow Tracking", "https://mlflow.org/docs/latest/ml/tracking/"]],
},
{
  id: "drift",
  title: "Monitoring Data Drift",
  category: "MLOps",
  tags: ["drift", "monitoring", "PSI", "KS test", "production", "data quality"],
  summary: "Models degrade when live data stops looking like training data. Compare feature distributions over time and alert when they shift.",
  when: ["Any model in production.", "Before retraining: check what actually changed."],
  params: [
    ["KS test", "Two-sample Kolmogorov–Smirnov for numeric features. With big samples, tiny shifts become 'significant'."],
    ["PSI", "Population Stability Index: < 0.1 stable, 0.1–0.25 moderate, > 0.25 major shift (common rules of thumb)."],
    ["Chi-square", "For categorical features."],
    ["Performance monitoring", "When labels arrive later, track the real metric too."],
  ],
  pros: ["Early warning before accuracy visibly drops."],
  cons: ["Drift in an unimportant feature may not matter. Weight alerts by feature importance."],
  gotchas: ["Seasonality looks like drift. Compare against the same period last year when it applies."],
  code: `import numpy as np
import pandas as pd
from scipy import stats

def psi(expected, actual, bins=10):
    edges = np.unique(np.quantile(expected, np.linspace(0, 1, bins + 1)))
    e = np.histogram(np.clip(expected, edges[0], edges[-1]), edges)[0] / len(expected)
    a = np.histogram(np.clip(actual, edges[0], edges[-1]), edges)[0] / len(actual)
    e, a = np.clip(e, 1e-6, None), np.clip(a, 1e-6, None)
    return float(np.sum((a - e) * np.log(a / e)))

rng = np.random.default_rng(0)
train = pd.DataFrame({"age": rng.normal(40, 10, 5000), "income": rng.lognormal(10.8, .5, 5000),
                      "sessions": rng.poisson(5, 5000)})
live = pd.DataFrame({"age": rng.normal(40, 10, 2000), "income": rng.lognormal(11.0, .5, 2000),  # shifted
                     "sessions": rng.poisson(5, 2000)})

report = pd.DataFrame({
    col: {"PSI": psi(train[col], live[col]), "KS p-value": stats.ks_2samp(train[col], live[col]).pvalue}
    for col in train.columns}).T.round(4)
report["status"] = pd.cut(report["PSI"], [-np.inf, .1, .25, np.inf], labels=["stable", "watch", "ALERT"])
print(report)`,
  docs: [["Evidently (open-source monitoring)", "https://docs.evidentlyai.com/"]],
},
);
