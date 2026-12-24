# meh.DataScience

A field guide to data science, from raw data to production: data wrangling (pandas, SQL, Polars), exploration, data visualization (including colorblind-friendly color), statistics and causal inference, machine learning, explainable AI (SHAP, LIME, PDP/ICE, counterfactuals, Integrated Gradients), fairness, uncertainty (calibration, conformal prediction), forecasting, deep learning, LLMs and MLOps. Each method covers when to use it, how it works (with flow diagrams, comparison tables and plots), the math in a collapsed section with a worked example, the parameters that matter, trade-offs, common mistakes, a Python example with its output, links to places that run it (Colab, JupyterLite, Binder), and the official docs.

It also covers neural network basics, the main frameworks (scikit-learn, PyTorch, Keras, TensorFlow), transformers from tokens to a tiny GPT, working with LLMs (RAG, tools, fine-tuning, quantization, evaluation, cost, security), experiments (randomness, ablation, comparing models), simulation and optimization (Monte Carlo, Markov models, MCMC, Kalman filters, queues, annealing, linear programming) and three complete projects.

The **Python playground** (`#playground`) runs real Python in the browser tab (Pyodide, no server). It has built-in sample datasets from scikit-learn and statsmodels, CSV upload, and keeps variables between runs. Most entries also have a **Run in browser** button that turns the example into an editor you can change and run.

The **figure gallery** (`#gallery`) shows every figure and table example; each image was rendered from the code on its page.

The **method chooser** (`#chooser`) asks a few questions about your project and recommends a recipe: how to prepare the data, which models to try in order, how to evaluate, and what to watch out for. It has a step-by-step mode and a full-map (flowchart) mode.

The **beginner course** (`course/`) is eight short lessons with exercises and solutions, for people who are new to data science. It links to the method pages for more.

It has the same look as mehtastable.github.io: the header's **Appearance** menu picks one of nine themes, a background (patterns or artwork) and an intensity. Defaults are Midnight, Latent Space and Subtle (`assets/site-config.js`). Set in IBM Plex Mono; the project accent is blue (education / research). Long-form content sits on opaque panels so the background never sits behind body text or code.

Appearance choices are saved under the same `appearance` key as mehtastable.github.io. Browsers keep storage per origin, so a visitor's choice carries between the two sites when this one is served at `mehtastable.github.io/mehDataScience/`.

Live at https://mehtastable.github.io/mehDataScience/

## Open it

Double-click `index.html`, or open the published site. No server, install or build step is needed.

With an internet connection, IBM Plex Mono loads from Google Fonts, syntax colors from cdnjs, and the in-browser Python from cdn.jsdelivr.net. Offline, the site falls back to your installed monospace font and uncolored code, and Run in browser is unavailable. Everything else works.

## Publish on GitHub Pages

The site is static (no build step), so GitHub Pages can serve the repo as is. All paths are relative, so it works under `/mehDataScience/`.

Push the repository, then go to Settings → Pages → Build and deployment → Source: "Deploy from a branch", Branch: `main`, folder `/ (root)` → Save. After a minute or two, the site is at https://mehtastable.github.io/mehDataScience/. Each later push redeploys it.

`.nojekyll` tells Pages to serve the files as they are. To list it on your personal site, add a card to `mehtastable.github.io/projects/personal/index.html` linking to `/mehDataScience/`.

## Add or edit a method

Content lives in `content/`, one file per area. `content/sections.js` defines the sidebar groups and categories; each other file calls `ENTRIES.push({...})`.

| field      | what it is |
|------------|------------|
| `id`       | unique slug, used in the URL (`index.html#your-id`) |
| `title`    | display name |
| `category` | must match a category in `content/sections.js` |
| `tags`     | search keywords |
| `summary`  | one or two sentences |
| `when`, `pros`, `cons`, `gotchas` | lists of strings |
| `params`   | list of `[name, description]` pairs |
| `code`     | Python inside a JS template literal (backticks). Inside Python strings, write `\\n` to get `\n`. |
| `docs`     | list of `[label, url]` pairs |
| `images`   | optional: `[[path, alt text], ...]`. Rendered from the entry's own code by `tools/run_examples.py`, one image per `plt.show()` (or per HTML table the code writes). |
| `basics`   | optional: "How it works" paragraphs, in plain language |
| `flows`, `tables`, `concept` | optional: flow diagrams, tables, and the caption of a plot in `assets/concepts/`. Format described at the top of `content/visuals.js`. |
| `math`     | optional: the collapsed "Show the math" section. LaTeX between `$` signs; format at the top of `content/depth.js`. |
| `alt`      | optional: `[[library, code], ...]`, the same example in another library |
| `run`      | optional: `[label, url]` pairs that run code for this method. The page works out "opens in Colab" and so on from the address. |
| `runNote`  | optional: set it when the example needs a download or an API key. The page then shows it wasn't run end to end. |

Entries can hold these optional fields themselves. For the older ones, `basics`, `math`, `alt` and `run` are in `content/depth.js`, and all diagrams, tables and captions are in `content/visuals.js`, added to each entry by id.

A new file in `content/` also needs a `<script>` line in `index.html`, before `chooser.js`.

## Edit the course

Lessons are in `course/lessons.js`; `course/guide.js` has the title, intro and header links. Each lesson has an `id`, a `lesson` number, `steps`, `syn` rows, an example (`code`), an exercise (`task`, `solution`), `gotchas`, `docs`, and `ref`: links to method pages here, as `[method id, title]`. Set `figure` to a description when the example draws a chart. Then run:

```bash
python3 tools/course.py            # run every lesson, save the output and charts
python3 tools/course.py --check    # fail if any output changed
python3 tools/course.py --engine   # get the current course page code from ../mehTutorials/shared
```

`course/engine/` is copied from meh.Tutorials. Change it there, not here.

## Edit the method chooser

`chooser.js` holds the decision tree. Question nodes have `q` and `options` (`[label, description, next node id]`). Recipe nodes have `title`, `why`, `prepare`, `model`, `evaluate` and `watch`. A step is either an entry id (shown as a link) or plain text. `always` lists the steps added to every supervised-learning recipe.

## Library versions, the in-browser Python, and checks

Every example's page shows the versions it was tested with, a matching `pip install` line, and the versions it gets in the browser. These come from `content/env.js`, which `tools/build_env.py` generates from each example's imports. It also writes:

- `requirements.txt` (+ `requirements-nodeps.txt`): every library the examples import, at the tested versions. For a local environment: `python3 -m venv .venv && source .venv/bin/activate`, then `pip install -r requirements.txt && pip install --no-deps -r requirements-nodeps.txt`. The second file holds lifelines, whose metadata asks for pandas < 3 although it runs on pandas 3; without `--no-deps` pip refuses the whole set.
- `requirements-browser.txt` (+ `-nodeps`): the same libraries at Pyodide's versions, for testing browser compatibility on desktop.

**In the browser.** Pyodide (`assets/py/worker.js`, `runner.js`) loads Python from cdn.jsdelivr.net and downloads only the packages each example imports; the browser caches them. Compiled libraries come at the versions Pyodide builds (Pyodide 314.0.8 has scikit-learn 1.8.0, pandas 3.0.2, statsmodels 0.14.6), which can be older than the desktop ones. `assets/py/compat.py` translates the few newer arguments the examples use (for example `LogisticRegression(alpha=...)`) and prints a note when it does. Pure-Python packages missing from Pyodide (seaborn, DiCE, lifelines) are installed from PyPI with micropip. Examples that need PyTorch, Transformers, SHAP, lime, great_tables, MLflow, an API key or a dataset download are marked desktop only (28 of 147).

**Checks.** A GitHub workflow runs these on the 1st of each month; run it by hand any time from the Actions tab ("Run workflow"). It's at `.github/workflows/check.yml`:

```bash
python3 tools/run_examples.py                 # every example on requirements.txt; rebuilds gallery figures and saved output
python3 tools/run_examples.py viz-bar shap    # just these entries
python3 tools/run_examples.py --all           # include download/API-key examples
python3 tools/check_math.py                   # recompute the worked examples and parse every formula
python3 tools/concept_figures.py              # redraw the plots in assets/concepts/ (or just the ids you name)
python3 tools/check_browser.py                # browser-runnable examples on requirements-browser.txt
python3 tools/check_links.py                  # every docs and source link
python3 tools/build_env.py                    # regenerate content/env.js and the requirements files
```

`run_examples.py` needs `node`, Pillow, and the libraries each example imports; table images also need Playwright (`pip install playwright && playwright install chromium`). To move to a newer Pyodide, update `tools/pyodide-packages.json` from its `pyodide-lock.json`, rerun `build_env.py`, then `check_browser.py`.

Gallery figures follow a few rules (see the "A Clean Plotting Style" entry): a colorblind-checked palette used in a fixed order, one y-axis per chart, titles that state the finding, direct labels in text ink, and a "Simulated data" note on any figure made from simulated data.

## Files

- `index.html`: page shell
- `styles.css`: the site's styles
- `app.js`: search, routing, Appearance menu, chooser, playground, version notes, copy buttons
- `assets/py/`: in-browser Python (`worker.js` runs Pyodide, `runner.js` is the editor and output panel, `compat.py` bridges library versions)
- `assets/appearance-head.js`, `assets/site-config.js`: apply the saved appearance before first paint; site defaults
- `chooser.js`: the method chooser's decision tree
- `content/`: all method entries (`viz.js` = figure gallery, `color.js` = color and accessibility, `xai.js` = explainable AI, `practice.js` = fairness, uncertainty, forecasting baselines, data validation, MLflow, `methods.js` = added statistics, experiments and classic methods, `deep.js` = neural networks, frameworks, transformers, `simulation.js` = simulation, Markov models and optimization, `llm.js` = LLMs and projects), `depth.js` and `visuals.js` (explanations, math, diagrams), `outputs.js` (generated: what each example prints), `sources.js` (per-claim sources), `env.js` (generated library versions)
- `assets/figures/`: gallery images, rendered from the examples
- `assets/concepts/`: plots that explain a method, drawn by `tools/concept_figures.py`
- `assets/temml/`: Temml (MIT license), which draws the formulas; works offline
- `tools/run_examples.py`: runs the examples and rebuilds the figures
- `tools/build_env.py`, `check_browser.py`, `check_links.py`, `pyodide-packages.json`: version notes, requirements files and checks
- `.github/workflows/check.yml`: monthly checks on GitHub
- `aether/`: shared styles and backgrounds; don't edit
- `brand/`: meh.DataScience logo, icons and favicon

## Sources and versions

Each entry has a "Docs & further reading" list. The original 93 entries, and some of the 54 added later, also have a "Sources" list (`content/sources.js`) that ties specific claims (defaults, thresholds, version changes, benchmark results) to the page that backs them. Links were checked in December 2026, and `tools/check_links.py` rechecks them weekly. Parameter starting values without a source are rules of thumb.
