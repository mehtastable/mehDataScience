// meh.DataScience — site structure.
// GROUPS order the sidebar and home page. Each category belongs to exactly one group.
// Entries live in the other files in this folder; each one calls ENTRIES.push(...).
// Entry fields: id, title, category, tags, summary, when, params, pros, cons, gotchas, code, docs,
// optionally images: [[path, alt text], ...] rendered from the entry's own code,
// and optionally runNote — set it when the example needs a network download or an API key,
// so the site can say it was not run end to end in testing.

window.GROUPS = [
  { name: "Data", categories: ["Data Wrangling", "Exploration", "Data Visualization", "Color & Accessibility"] },
  { name: "Statistics", categories: ["Statistics", "Causal Inference"] },
  { name: "Machine Learning", categories: [
      "ML Workflow", "Feature Engineering", "Regression", "Classification", "Ensembles",
      "Clustering", "Dimensionality Reduction", "Evaluation & Tuning", "Explainable AI", "Responsible AI"] },
  { name: "Specialized Topics", categories: [
      "Time Series", "NLP", "Anomaly Detection", "Recommender Systems", "Survival Analysis"] },
  { name: "Deep Learning & AI", categories: ["Deep Learning", "AI & LLMs"] },
  { name: "Production", categories: ["MLOps"] },
];

window.CATEGORIES = window.GROUPS.flatMap(g => g.categories);
window.ENTRIES = [];
var ENTRIES = window.ENTRIES;
