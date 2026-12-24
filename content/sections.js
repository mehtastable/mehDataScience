// meh.DataScience — site structure.
// GROUPS order the sidebar and home page. Each category belongs to exactly one group.
// Entries live in the other files in this folder; each one calls ENTRIES.push(...).
// Entry fields: id, title, category, tags, summary, when, params, pros, cons, gotchas, code, docs,
// optionally images: [[path, alt text], ...] rendered from the entry's own code,
// basics, math, run (see depth.js), flows, tables, concept (see visuals.js), alt: [[library, code], ...] for the same
// example in another library,
// and optionally runNote — set it when the example needs a network download or an API key,
// so the site can say it was not run end to end in testing.

window.GROUPS = [
  { name: "Data", categories: ["Data Wrangling", "Exploration", "Data Visualization", "Color & Accessibility"] },
  { name: "Statistics", categories: ["Statistics", "Causal Inference"] },
  { name: "Machine Learning", categories: [
      "ML Workflow", "Experiments & Reproducibility", "Feature Engineering", "Regression", "Classification", "Ensembles",
      "Clustering", "Dimensionality Reduction", "Evaluation & Tuning", "Explainable AI", "Responsible AI"] },
  { name: "Specialized Topics", categories: [
      "Time Series", "NLP", "Anomaly Detection", "Recommender Systems", "Survival Analysis", "Reinforcement Learning"] },
  { name: "Simulation & Optimization", categories: ["Simulation & Markov Models", "Optimization"] },
  { name: "Deep Learning & AI", categories: ["Neural Network Basics", "Frameworks", "Deep Learning", "Transformers", "AI & LLMs"] },
  { name: "Production", categories: ["MLOps"] },
  { name: "Projects", categories: ["Projects"] },
];

window.CATEGORIES = window.GROUPS.flatMap(g => g.categories);
window.ENTRIES = [];
var ENTRIES = window.ENTRIES;
