// Data Visualization gallery: figures and tables that communicate well.
// Each entry's `images` are rendered from its own code (see README: "Rebuild the figures").
// Shared conventions in every example:
//   - PALETTE: a colorblind-checked categorical order. Use it in this order; never cycle it.
//   - Labels and titles use text ink (#191919 / #666666); the mark carries the color.
//   - One y-axis per chart. Titles state the finding.
//   - Simulated data is labeled on the figure itself.

ENTRIES.push(
{
  id: "viz-style",
  title: "A Clean Plotting Style (matplotlib)",
  category: "Data Visualization",
  tags: ["style", "rcParams", "palette", "colorblind", "declutter", "matplotlib theme"],
  summary: "A few lines of settings make every matplotlib figure easier to read: recessive axes and gridlines, a colorblind-checked palette, left-aligned titles that state the finding, and direct labels instead of a legend box.",
  when: ["Put it at the top of every notebook or report script, so all figures look consistent."],
  params: [
    ["PALETTE (fixed order)", "Blue, orange, aqua, yellow, magenta, green, violet, red: an order checked for colorblind separation. Use slots in order and stop at 8; fold the rest into 'Other'."],
    ["Recessive chrome", "Light gridlines, no top/right spines, gray tick labels. The data should be the darkest thing on the page."],
    ["Title = finding", "'Pro revenue grew fastest', not 'Revenue by plan'."],
    ["Direct labels", "Name lines at their ends (up to ~4 series); drop the legend when every series is labeled."],
  ],
  pros: ["Consistent, professional figures with no per-chart fiddling."],
  cons: ["Some library plots (seaborn, shap) set their own styles; call the style after importing them."],
  gotchas: [
    "Never use a rainbow colormap (jet) for magnitude. Use one hue, light to dark.",
    "Don't color text with the series color. Keep labels in text ink beside the colored mark.",
    "For scatter and small multiples, use at most 3 categorical colors; beyond that, facet.",
  ],
  images: [["assets/figures/viz-style.webp", "Two versions of the same line chart: left with default matplotlib styling and a boxed legend, right with the clean style: light gridlines, direct labels at line ends and a title that states the finding."]],
  code: `import numpy as np
import matplotlib.pyplot as plt

PALETTE = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"]
INK, INK_2, GRID, AXIS = "#191919", "#666666", "#e7e7e7", "#c2c2c2"

def clean_style():
    plt.rcParams.update({
        "font.size": 11, "axes.titlesize": 13, "axes.titleweight": "semibold", "axes.titlelocation": "left",
        "axes.spines.top": False, "axes.spines.right": False, "axes.edgecolor": AXIS,
        "axes.labelcolor": INK_2, "xtick.color": INK_2, "ytick.color": INK_2, "text.color": INK,
        "axes.grid": True, "axes.grid.axis": "y", "grid.color": GRID, "grid.linewidth": 0.8,
        "axes.prop_cycle": plt.cycler(color=PALETTE), "lines.linewidth": 2,
        "legend.frameon": False, "axes.axisbelow": True, "figure.dpi": 110, "axes.axisbelow": True, "savefig.dpi": 200, "savefig.bbox": "tight",
    })

rng = np.random.default_rng(3)
months = np.arange(1, 25)
plans = {"Pro": 0.05, "Basic": 0.025, "Free": 0.008}
series = {p: 100 * np.cumprod(1 + g + rng.normal(0, 0.012, 24)) for p, g in plans.items()}

fig = plt.figure(figsize=(12, 4.6))
with plt.style.context("default"):                     # BEFORE: library defaults
    ax = fig.add_subplot(1, 2, 1)
    for p, y in series.items():
        ax.plot(months, y, label=p)
    ax.set_title("Revenue by plan")
    ax.legend()

clean_style()                                          # AFTER: clean style + direct labels
ax = fig.add_subplot(1, 2, 2)
for p, y in series.items():
    ax.plot(months, y)
    ax.annotate(p, (months[-1], y[-1]), xytext=(6, 0), textcoords="offset points", va="center", color=INK)
ax.set(title="Pro revenue grew fastest over two years", xlabel="Month", ylabel="Revenue index (month 0 = 100)")
ax.set_xlim(1, 26.5)
fig.text(0.995, 0.01, "Simulated data", ha="right", fontsize=8, color=INK_2)
fig.tight_layout()
plt.show()`,
  docs: [["matplotlib: Customizing with style sheets and rcParams", "https://matplotlib.org/stable/users/explain/customizing.html"]],
},
{
  id: "viz-choosing",
  title: "Choosing the Right Chart",
  category: "Data Visualization",
  tags: ["chart types", "which chart", "bar", "line", "histogram", "scatter", "heatmap", "slope"],
  summary: "Start from the question, not the chart type. Each question has a default form, and the wrong form hides the answer.",
  when: [
    "Compare amounts across categories → sorted bar chart.",
    "Show change over time → line chart.",
    "Show a distribution → histogram, box or strip plot.",
    "Relate two numbers → scatter plot.",
    "Show a grid of values (two categories × a number) → heatmap.",
    "Before vs after for a few items → slope or dumbbell chart.",
    "One headline number → just the number, large, with its change. Not a chart.",
  ],
  params: [
    ["Avoid pie charts", "People compare lengths far better than angles. Use a bar chart, or a single segmented bar for parts of a whole."],
    ["Avoid dual y-axes", "Two scales on one chart invite false comparisons. Use two charts, small multiples, or index both to 100."],
    ["Avoid 3D", "Perspective distorts every value."],
    ["Bars start at zero", "Bar length encodes value; a truncated axis exaggerates differences. Lines may start elsewhere."],
  ],
  pros: ["Picking the form first prevents most bad charts."],
  cons: ["Unusual forms (sankey, radar, treemap) are hard to read precisely. Use them only when the simple form fails."],
  gotchas: ["If a table of three numbers answers the question, use the table."],
  images: [["assets/figures/viz-choosing.webp", "Six small example charts, each titled with the question it answers: a sorted bar chart, a line chart, a histogram, a scatter plot, a heatmap and a slope chart."]],
  code: `import numpy as np
import matplotlib.pyplot as plt

PALETTE = ["#257de0", "#f47230", "#00b894"]
INK, INK_2, GRID, AXIS = "#191919", "#666666", "#e7e7e7", "#c2c2c2"
plt.rcParams.update({"font.size": 10, "axes.titlesize": 11, "axes.titleweight": "semibold", "axes.titlelocation": "left",
    "axes.spines.top": False, "axes.spines.right": False, "axes.edgecolor": AXIS, "xtick.color": INK_2,
    "ytick.color": INK_2, "axes.labelcolor": INK_2, "grid.color": GRID, "axes.axisbelow": True, "savefig.dpi": 200, "savefig.bbox": "tight"})
rng = np.random.default_rng(0)
fig, ax = plt.subplots(2, 3, figsize=(13, 7.5))

# 1. Compare amounts → sorted horizontal bars
cats = ["Search", "Email", "Social", "Referral", "Direct"]
vals = np.array([420, 310, 260, 140, 90])
a = ax[0, 0]
a.barh(cats[::-1], vals[::-1], color=PALETTE[0], height=0.6)
a.set_title("How do amounts compare?\\nSorted bar chart")
a.grid(axis="x"); a.tick_params(left=False)

# 2. Change over time → line
a = ax[0, 1]
t = np.arange(36)
a.plot(t, 50 + t * 1.5 + rng.normal(0, 4, 36).cumsum() * 0.5, color=PALETTE[0], lw=2)
a.set_title("How did it change over time?\\nLine chart"); a.grid(axis="y")

# 3. Distribution → histogram
a = ax[0, 2]
a.hist(rng.lognormal(3, 0.5, 2000), bins=40, color=PALETTE[0], edgecolor="white", linewidth=0.6)
a.set_title("How are values spread?\\nHistogram"); a.grid(axis="y")

# 4. Relationship → scatter
a = ax[1, 0]
x = rng.uniform(0, 10, 150)
a.scatter(x, 2 * x + rng.normal(0, 3, 150), s=22, color=PALETTE[0], alpha=0.7, edgecolor="white", linewidth=0.5)
a.set_title("Do two things move together?\\nScatter plot"); a.grid(True)

# 5. Grid of values → heatmap (one hue, light to dark)
a = ax[1, 1]
a.imshow(rng.gamma(2, 1, (7, 12)) + np.linspace(0, 3, 12), cmap="Blues", aspect="auto")
a.set_title("Where are values high or low?\\nHeatmap"); a.set_xticks([]); a.set_yticks([])
for s in a.spines.values(): s.set_visible(False)

# 6. Before vs after → slope chart
a = ax[1, 2]
before, after = [30, 45, 52], [48, 41, 60]
for i, (b, f) in enumerate(zip(before, after)):
    a.plot([0, 1], [b, f], color=PALETTE[i], lw=2, marker="o", markersize=6)
a.set_xticks([0, 1], ["Before", "After"]); a.set_xlim(-0.2, 1.2)
a.set_title("What changed between two points?\\nSlope chart"); a.grid(axis="y")

fig.text(0.995, 0.005, "Simulated data", ha="right", fontsize=8, color=INK_2)
fig.tight_layout(h_pad=2.5)
plt.show()`,
  docs: [["From Data to Viz: chart decision tree", "https://www.data-to-viz.com/"],
         ["Fundamentals of Data Visualization (Claus Wilke, free book)", "https://clauswilke.com/dataviz/"]],
},
{
  id: "viz-line",
  title: "Line Chart: Trends Over Time",
  category: "Data Visualization",
  tags: ["line chart", "time series", "highlight", "direct labels", "annotation"],
  summary: "Show one story clearly: highlight the series that matters in color, push the rest to gray for context, label lines at their ends, and annotate the event that explains the change.",
  when: ["Any measure over time.", "Comparing a focus series against peers or a benchmark."],
  params: [
    ["Highlight + gray", "One or two colored lines carry the message; others in light gray provide context."],
    ["Direct labels", "Name each line at its last point. No legend lookup. Nudge labels apart when lines end close together (spread_labels below)."],
    ["Annotations", "Mark launches, outages and policy changes with a vertical line and short note."],
    ["Y-axis", "The start-at-zero rule is for bars and shaded areas; a line can use a tighter range, but don't zoom so far that noise looks like a trend."],
  ],
  pros: ["The most-read chart in business reporting.", "Shows trend, seasonality and breaks at once."],
  cons: ["More than ~5 colored lines becomes spaghetti. Use small multiples."],
  gotchas: ["Never put two measures with different units on two y-axes. Index both to 100 or use two charts."],
  images: [["assets/figures/viz-line.webp", "Line chart of weekly sign-ups for five regions: the West region highlighted in blue with an annotated product launch, the others in light gray, each line labeled at its end."]],
  code: `import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

PALETTE = ["#257de0", "#f47230", "#00b894"]
INK, INK_2, GRID, AXIS, CONTEXT = "#191919", "#666666", "#e7e7e7", "#c2c2c2", "#c9c9c9"
plt.rcParams.update({"font.size": 11, "axes.titlesize": 13, "axes.titleweight": "semibold", "axes.titlelocation": "left",
    "axes.spines.top": False, "axes.spines.right": False, "axes.edgecolor": AXIS, "xtick.color": INK_2,
    "ytick.color": INK_2, "axes.labelcolor": INK_2, "grid.color": GRID, "axes.axisbelow": True, "savefig.dpi": 200, "savefig.bbox": "tight"})

rng = np.random.default_rng(7)
weeks = pd.date_range("2026-01-05", periods=40, freq="W-MON")
regions = {"West": 2, "East": 1, "North": 3, "South": 0, "Central": 4}
df = pd.DataFrame({r: 200 + 30 * k + rng.normal(0, 8, 40).cumsum() for r, k in regions.items()}, index=weeks)
launch = weeks[22]
df.loc[launch:, "West"] += np.linspace(20, 260, (df.index >= launch).sum())   # West jumps after launch

def spread_labels(values, min_gap):
    """Nudge end-label positions apart so they don't overlap (keeps their order)."""
    order = np.argsort(values)
    pos = np.array(values, dtype=float)[order]
    for i in range(1, len(pos)):
        pos[i] = max(pos[i], pos[i - 1] + min_gap)
    out = np.empty_like(pos); out[order] = pos
    return out

focus = "West"
fig, ax = plt.subplots(figsize=(10, 5))
ends = df.iloc[-1]
label_y = spread_labels(ends.values, min_gap=(df.values.max() - df.values.min()) * 0.05)
for r, ly in zip(df.columns, label_y):
    is_focus = r == focus
    ax.plot(df.index, df[r], color=PALETTE[0] if is_focus else CONTEXT, lw=2.4 if is_focus else 1.6,
            zorder=3 if is_focus else 2)
    ax.annotate(r, (df.index[-1], ends[r]), xytext=(df.index[-1] + pd.Timedelta(days=5).to_pytimedelta(), ly), va="center",
                color=INK if is_focus else INK_2, fontweight="semibold" if is_focus else "normal")

ax.axvline(launch, color=AXIS, lw=1, ls="--", zorder=1)
ax.annotate("New onboarding\\nlaunched in West", (launch, ax.get_ylim()[1]), xytext=(6, -6),
            textcoords="offset points", va="top", fontsize=10, color=INK_2)
ax.set(title="West sign-ups pulled ahead after the onboarding launch", ylabel="Weekly sign-ups")
ax.grid(axis="y")
ax.margins(x=0.08)
fig.text(0.995, 0.005, "Simulated data", ha="right", fontsize=8, color=INK_2)
fig.tight_layout()
plt.show()`,
  docs: [["matplotlib: Annotations", "https://matplotlib.org/stable/users/explain/text/annotations.html"]],
},
{
  id: "viz-bar",
  title: "Bar Chart: Comparing & Ranking",
  category: "Data Visualization",
  tags: ["bar chart", "horizontal bar", "ranking", "sorted", "highlight", "comparison"],
  summary: "Sort the bars, run them horizontally so long labels stay readable, start at zero, and highlight the bar the reader should look at.",
  when: ["Comparing a measure across categories.", "Rankings (top N products, regions, features)."],
  params: [
    ["Sort by value", "Unless the categories have a natural order (months, age bands)."],
    ["Horizontal", "Category names read left to right without rotating."],
    ["Zero baseline", "Bar length is the value. Never truncate the axis."],
    ["Highlight one", "The focus bar in color, the rest in gray. Label the focus value."],
    ["Long tails", "Show the top 10 and fold the rest into 'Other'."],
  ],
  pros: ["The most precisely-read chart form."],
  cons: ["Stacked bars make every segment but the first hard to compare. Prefer grouped bars or small multiples."],
  gotchas: ["Thin bars with a gap read better than fat bars. Keep a gap of at least a third of the bar height."],
  images: [["assets/figures/viz-bar.webp", "Horizontal bar chart of support tickets by product area, sorted from most to least, with the Billing bar highlighted in blue and labeled with its value; other bars are gray."]],
  code: `import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

INK, INK_2, GRID, AXIS = "#191919", "#666666", "#e7e7e7", "#c2c2c2"
FOCUS, CONTEXT = "#257de0", "#c9c9c9"
plt.rcParams.update({"font.size": 11, "axes.titlesize": 13, "axes.titleweight": "semibold", "axes.titlelocation": "left",
    "axes.spines.top": False, "axes.spines.right": False, "axes.spines.left": False, "axes.edgecolor": AXIS,
    "xtick.color": INK_2, "ytick.color": INK, "axes.labelcolor": INK_2, "grid.color": GRID,
    "axes.axisbelow": True, "savefig.dpi": 200, "savefig.bbox": "tight"})

tickets = pd.Series({"Billing": 1840, "Login & access": 1210, "Shipping": 980, "Returns": 760,
                     "Mobile app": 640, "Notifications": 410, "Search": 300, "Other": 520})
top = tickets.drop("Other").sort_values()
data = pd.concat([pd.Series({"Other": tickets["Other"]}), top])     # 'Other' sits at the bottom
focus = "Billing"

fig, ax = plt.subplots(figsize=(9, 5))
colors = [FOCUS if k == focus else CONTEXT for k in data.index]
ax.barh(data.index, data.values, color=colors, height=0.62)
ax.annotate(f"{data[focus]:,}", (data[focus], list(data.index).index(focus)), xytext=(6, 0),
            textcoords="offset points", va="center", color=INK, fontweight="semibold")
ax.set(title="Billing drives the most support tickets", xlabel="Tickets, last 90 days")
ax.set_xlim(0, data.max() * 1.1)
ax.grid(axis="x"); ax.tick_params(left=False)
fig.text(0.995, 0.005, "Simulated data", ha="right", fontsize=8, color=INK_2)
fig.tight_layout()
plt.show()`,
  docs: [["matplotlib: barh", "https://matplotlib.org/stable/api/_as_gen/matplotlib.pyplot.barh.html"]],
},
{
  id: "viz-distributions",
  title: "Comparing Distributions",
  category: "Data Visualization",
  tags: ["box plot", "strip plot", "violin", "histogram", "distribution", "raincloud", "spread"],
  summary: "Averages hide shape. Show every point (strip) with a box for the quartiles, so readers see spread, skew, outliers and sample size at once.",
  when: ["Comparing a measure across a few groups.", "Checking for skew, outliers or bimodality before modeling."],
  params: [
    ["Box + strip", "Box shows median and quartiles; jittered points show the raw data and n."],
    ["Violin", "Shows the density shape; good for large n, misleading for small n."],
    ["Overlaid histograms", "Max 2–3 groups, semi-transparent, same bins."],
    ["ECDF", "sns.ecdfplot: compare whole distributions precisely, no binning choices."],
  ],
  pros: ["Reveals what a bar of means would hide: bimodal groups, outliers, tiny samples."],
  cons: ["Strip plots get crowded past a few thousand points. Subsample or use violins."],
  gotchas: ["A bar chart of means with error bars ('dynamite plot') hides the distribution. Avoid it for raw data."],
  images: [["assets/figures/viz-distributions.webp", "Box plots with jittered points of session length for three app versions; version 3 is visibly higher and has a long right tail."]],
  code: `import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

PALETTE = ["#257de0", "#f47230", "#00b894"]
INK, INK_2, GRID, AXIS = "#191919", "#666666", "#e7e7e7", "#c2c2c2"
plt.rcParams.update({"font.size": 11, "axes.titlesize": 13, "axes.titleweight": "semibold", "axes.titlelocation": "left",
    "axes.spines.top": False, "axes.spines.right": False, "axes.edgecolor": AXIS, "xtick.color": INK_2,
    "ytick.color": INK_2, "axes.labelcolor": INK_2, "grid.color": GRID, "axes.axisbelow": True, "savefig.dpi": 200, "savefig.bbox": "tight"})

rng = np.random.default_rng(2)
df = pd.concat([
    pd.DataFrame({"version": "v1", "minutes": rng.gamma(4, 2.0, 120)}),
    pd.DataFrame({"version": "v2", "minutes": rng.gamma(4, 2.2, 140)}),
    pd.DataFrame({"version": "v3", "minutes": np.r_[rng.gamma(5, 2.4, 100), rng.gamma(9, 3, 20)]}),
])

fig, ax = plt.subplots(figsize=(9, 5))
sns.boxplot(df, x="version", y="minutes", hue="version", palette=PALETTE, width=0.45, fliersize=0,
            boxprops={"alpha": 0.25, "linewidth": 1}, medianprops={"color": INK, "linewidth": 2},
            whiskerprops={"color": AXIS}, capprops={"color": AXIS}, legend=False, ax=ax)
sns.stripplot(df, x="version", y="minutes", hue="version", palette=PALETTE, size=4, alpha=0.65,
              jitter=0.18, legend=False, ax=ax)
ax.set_xticks(range(3), [f"{v}\\nmedian {g.minutes.median():.0f} min · n = {len(g)}" for v, g in df.groupby("version")])
ax.set(title="Version 3 sessions run longer, with a long tail of heavy users",
       xlabel="App version", ylabel="Session length (minutes)")
ax.grid(axis="y")
fig.text(0.995, 0.005, "Simulated data", ha="right", fontsize=8, color=INK_2)
fig.tight_layout()
plt.show()`,
  docs: [["seaborn: Visualizing distributions", "https://seaborn.pydata.org/tutorial/distributions.html"]],
},
{
  id: "viz-scatter",
  title: "Scatter Plot with Trend & Annotation",
  category: "Data Visualization",
  tags: ["scatter", "regression line", "relationship", "annotation", "outliers", "overplotting"],
  summary: "Plot two measures against each other, add a fitted trend to make the relationship explicit, and label the few points worth talking about.",
  when: ["Exploring or presenting how two numeric variables relate.", "Spotting clusters and outliers."],
  params: [
    ["Trend line", "np.polyfit or sns.regplot; show the confidence band for honesty."],
    ["Up to 3 groups", "Color by group only for 2–3 groups. Beyond that, use small multiples."],
    ["Overplotting", "Lower alpha, smaller points, or hexbin/2D density for thousands of points."],
    ["Log scales", "For values spanning orders of magnitude (revenue, population)."],
  ],
  pros: ["Shows relationship, spread and outliers in one view."],
  cons: ["Correlation in a scatter plot is not causation."],
  gotchas: ["Label points selectively, only the ones the text discusses. A label on every point is noise."],
  images: [["assets/figures/viz-scatter.webp", "Scatter plot of marketing spend against new customers for 60 cities, with a fitted trend line and confidence band; two outlier cities are labeled."]],
  code: `import numpy as np
import matplotlib.pyplot as plt

PALETTE = ["#257de0", "#f47230", "#00b894"]
INK, INK_2, GRID, AXIS = "#191919", "#666666", "#e7e7e7", "#c2c2c2"
plt.rcParams.update({"font.size": 11, "axes.titlesize": 13, "axes.titleweight": "semibold", "axes.titlelocation": "left",
    "axes.spines.top": False, "axes.spines.right": False, "axes.edgecolor": AXIS, "xtick.color": INK_2,
    "ytick.color": INK_2, "axes.labelcolor": INK_2, "grid.color": GRID, "axes.axisbelow": True, "savefig.dpi": 200, "savefig.bbox": "tight"})

rng = np.random.default_rng(4)
spend = rng.uniform(5, 100, 60)                          # $k
customers = 40 + 4.2 * spend + rng.normal(0, 40, 60)
customers[[7, 31]] = [720, 90]                           # two unusual cities
names = {7: "Austin", 31: "Fresno"}

typical = np.ones(len(spend), bool); typical[list(names)] = False
slope, intercept = np.polyfit(spend[typical], customers[typical], 1)     # fit without the outliers
xs = np.linspace(0, 105, 100)
resid_sd = np.std(customers[typical] - (slope * spend[typical] + intercept))

fig, ax = plt.subplots(figsize=(9, 5.5))
ax.fill_between(xs, slope * xs + intercept - 1.96 * resid_sd, slope * xs + intercept + 1.96 * resid_sd,
                color=PALETTE[0], alpha=0.08, linewidth=0, label="95% prediction band")
ax.plot(xs, slope * xs + intercept, color=PALETTE[0], lw=2)
ax.scatter(spend, customers, s=36, color=PALETTE[0], alpha=0.8, edgecolor="white", linewidth=0.8, zorder=3)
for i, n in names.items():
    ax.annotate(n, (spend[i], customers[i]), xytext=(8, 4), textcoords="offset points", color=INK, fontweight="semibold")
ax.text(103, 40, f"Trend fitted without Austin and Fresno: ≈ {slope:.1f} customers per $1k",
        ha="right", color=INK_2, fontsize=10)
ax.set(title="Each $1k of marketing brings about 4 new customers, except in Austin and Fresno",
       xlabel="Marketing spend ($k)", ylabel="New customers", xlim=(0, 105), ylim=(0, None))
ax.grid(True)
fig.text(0.995, 0.005, "Simulated data", ha="right", fontsize=8, color=INK_2)
fig.tight_layout()
plt.show()`,
  docs: [["seaborn: regplot", "https://seaborn.pydata.org/generated/seaborn.regplot.html"]],
},
{
  id: "viz-small-multiples",
  title: "Small Multiples (Faceting)",
  category: "Data Visualization",
  tags: ["facet", "small multiples", "FacetGrid", "relplot", "subplots", "spaghetti"],
  summary: "Repeat the same small chart for each group on shared axes. Readers compare shapes at a glance, with no tangle of overlapping lines and no color legend.",
  when: ["More than ~4 groups.", "Comparing patterns (seasonality, trend shape) across segments."],
  params: [
    ["sharey=True", "Same scale in every panel so heights are comparable. Say so if you un-share."],
    ["Gray context", "Draw all groups faintly in every panel, the panel's own group in color."],
    ["sns.relplot(col=, col_wrap=)", "seaborn's one-line faceting."],
    ["Order panels", "By value or a meaningful order, not alphabetically by default."],
  ],
  pros: ["Scales to many groups.", "Replaces dual axes and spaghetti charts."],
  cons: ["Each panel is small. Keep them simple."],
  gotchas: ["Panels with different y-scales look comparable but aren't. Keep scales shared unless the point is shape alone."],
  images: [["assets/figures/viz-small-multiples.webp", "Grid of eight small line charts, one per store, each showing that store's weekly sales in blue against all other stores in light gray."]],
  code: `import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

FOCUS, CONTEXT = "#257de0", "#dcdcdc"
INK, INK_2, GRID, AXIS = "#191919", "#666666", "#e7e7e7", "#c2c2c2"
plt.rcParams.update({"font.size": 10, "axes.titlesize": 11, "axes.titleweight": "semibold", "axes.titlelocation": "left",
    "axes.spines.top": False, "axes.spines.right": False, "axes.edgecolor": AXIS, "xtick.color": INK_2,
    "ytick.color": INK_2, "axes.labelcolor": INK_2, "grid.color": GRID, "axes.axisbelow": True, "savefig.dpi": 200, "savefig.bbox": "tight"})

rng = np.random.default_rng(5)
weeks = np.arange(52)
sun_belt, northern = ["Miami", "Phoenix", "Austin", "Atlanta"], ["Boston", "Chicago", "Denver", "Seattle"]
stores = sun_belt + northern
peak = {**{s: 3 for s in sun_belt}, **{s: 28 for s in northern}}          # week of peak season
df = pd.DataFrame({s: 100 + 25 * np.cos(2 * np.pi * (weeks - peak.get(s, 28)) / 52)
                   + rng.normal(0, 5, 52) for s in stores})
order = sun_belt + northern                       # meaningful order: one region per row

fig, axes = plt.subplots(2, 4, figsize=(13, 5.8), sharex=True, sharey=True)
for ax, s in zip(axes.ravel(), order):
    for other in df.columns:
        ax.plot(weeks, df[other], color=CONTEXT, lw=1, zorder=1)
    ax.plot(weeks, df[s], color=FOCUS, lw=2, zorder=2)
    ax.set_title(s)
    ax.grid(axis="y")
for ax in axes[1]:
    ax.set_xlabel("Week of year")
for ax in axes[:, 0]:
    ax.set_ylabel("Sales index")
fig.suptitle("Sun Belt stores (top row) peak in winter; northern stores (bottom row) peak in summer", x=0.01, ha="left",
             fontsize=13, fontweight="semibold")
fig.text(0.995, 0.005, "Simulated data", ha="right", fontsize=8, color=INK_2)
fig.tight_layout()
plt.show()`,
  docs: [["seaborn: Building structured multi-plot grids", "https://seaborn.pydata.org/tutorial/axis_grids.html"]],
},
{
  id: "viz-heatmap",
  title: "Heatmaps (Correlation & Calendar)",
  category: "Data Visualization",
  tags: ["heatmap", "correlation matrix", "diverging", "sequential", "colormap", "calendar"],
  summary: "Use a diverging colormap (two hues, neutral midpoint at zero) for signed values like correlations, and a single-hue sequential colormap for magnitudes like counts.",
  when: ["Correlation matrices.", "Two categorical axes × a value: weekday × hour, cohort × month, model × metric."],
  params: [
    ["Diverging (RdBu, vlag)", "Signed values. Center on zero (vmin=-1, vmax=1 for correlations)."],
    ["Sequential (Blues)", "Magnitudes. Light = low, dark = high."],
    ["Mask the upper triangle", "A correlation matrix is symmetric; show it once."],
    ["annot=True, fmt='.2f'", "Print values when the grid is small (≤ ~12×12)."],
  ],
  pros: ["Dense: hundreds of values readable at once."],
  cons: ["Color is read less precisely than position. Print the numbers when exact values matter."],
  gotchas: [
    "Never use a rainbow colormap (jet). It invents boundaries and fails for colorblind readers.",
    "Order rows and columns meaningfully (clustered or by value), not alphabetically.",
  ],
  images: [["assets/figures/viz-heatmap.webp", "Two heatmaps: a lower-triangle correlation matrix in a blue-white-red diverging scale, and a weekday-by-hour heatmap of orders in a single blue scale peaking on weekday evenings."]],
  code: `import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

INK, INK_2 = "#191919", "#666666"
plt.rcParams.update({"font.size": 10, "axes.titlesize": 12, "axes.titleweight": "semibold", "axes.titlelocation": "left",
    "xtick.color": INK_2, "ytick.color": INK_2, "axes.labelcolor": INK_2, "axes.axisbelow": True, "savefig.dpi": 200, "savefig.bbox": "tight"})

rng = np.random.default_rng(6)
n = 500
tenure = rng.uniform(0, 60, n)
df = pd.DataFrame({"tenure": tenure,
                   "sessions": 5 + 0.2 * tenure + rng.normal(0, 4, n),
                   "spend": 20 + 1.5 * tenure + rng.normal(0, 25, n),
                   "tickets": 6 - 0.06 * tenure + rng.normal(0, 1.5, n),
                   "discount": rng.uniform(0, 30, n)})
df["churn_risk"] = 0.6 - 0.008 * df.tenure + 0.02 * df.tickets + rng.normal(0, .08, n)
corr = df.corr().iloc[1:, :-1]                   # drop the empty first row / last column
mask = np.triu(np.ones_like(corr, dtype=bool), k=1)

hours = np.arange(24)
days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
orders = pd.DataFrame([[np.exp(-((h - (19 if d < 5 else 13)) ** 2) / 18) * (100 if d < 5 else 70) + rng.poisson(5)
                        for h in hours] for d in range(7)], index=days, columns=hours)

fig, (a1, a2) = plt.subplots(1, 2, figsize=(14, 5.2), gridspec_kw={"width_ratios": [1, 1.5]})
sns.heatmap(corr, mask=mask, cmap="RdBu_r", vmin=-1, vmax=1, center=0, annot=True, fmt=".2f",
            linewidths=1.5, linecolor="white", square=True, cbar_kws={"shrink": .7, "label": "Correlation"}, ax=a1)
a1.set_title("Tenure moves with spend; tickets go with churn risk")
sns.heatmap(orders, cmap="Blues", linewidths=0.5, linecolor="white", cbar_kws={"label": "Orders"}, ax=a2)
a2.set(title="Weekday orders peak at 7 pm, weekends at 1 pm", xlabel="Hour of day", ylabel="")
fig.text(0.995, 0.005, "Simulated data", ha="right", fontsize=8, color=INK_2)
fig.tight_layout()
plt.show()`,
  docs: [["seaborn: heatmap", "https://seaborn.pydata.org/generated/seaborn.heatmap.html"],
         ["matplotlib: Choosing colormaps", "https://matplotlib.org/stable/users/explain/colors/colormaps.html"]],
},
{
  id: "viz-change",
  title: "Before/After: Slope & Dumbbell Charts",
  category: "Data Visualization",
  tags: ["slope chart", "dumbbell", "before after", "change", "comparison", "gap"],
  summary: "When the story is change between two points, draw the change itself. A dumbbell (dot to dot) beats two bars side by side for many items; a slope chart works for a few.",
  when: ["Before vs after a change.", "This year vs last year by category.", "Gap between two groups (e.g. men vs women) per item."],
  params: [
    ["Dumbbell", "Two dots per row joined by a line; sort rows by the change."],
    ["Slope", "Two vertical axes, a line per item. Best for under ~10 items."],
    ["Color by direction", "Improved vs declined. Label the legend in words, not only color."],
  ],
  pros: ["The change is the most visible thing on the chart."],
  cons: ["Only two time points. Use a line chart for full trends."],
  gotchas: ["Sort by change (or by the 'after' value), never alphabetically."],
  images: [["assets/figures/viz-change.webp", "Dumbbell chart of customer satisfaction by team before and after a training program, sorted by change; improvements in blue, declines in orange."]],
  code: `import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D

UP, DOWN = "#257de0", "#f47230"
INK, INK_2, GRID, AXIS, BEFORE = "#191919", "#666666", "#e7e7e7", "#c2c2c2", "#b5b5b5"
plt.rcParams.update({"font.size": 11, "axes.titlesize": 13, "axes.titleweight": "semibold", "axes.titlelocation": "left",
    "axes.spines.top": False, "axes.spines.right": False, "axes.spines.left": False, "axes.edgecolor": AXIS,
    "xtick.color": INK_2, "ytick.color": INK, "axes.labelcolor": INK_2, "grid.color": GRID,
    "axes.axisbelow": True, "savefig.dpi": 200, "savefig.bbox": "tight"})

df = pd.DataFrame({"team": ["Payments", "Onboarding", "Mobile", "Search", "Shipping", "Returns", "Accounts", "Billing"],
                   "before": [62, 58, 71, 66, 54, 60, 75, 49],
                   "after":  [78, 72, 74, 63, 70, 61, 73, 68]})
df["change"] = df["after"] - df["before"]
df = df.sort_values("change").reset_index(drop=True)

fig, ax = plt.subplots(figsize=(9, 5.2))
for i, r in df.iterrows():
    c = UP if r.change >= 0 else DOWN
    ax.plot([r.before, r.after], [i, i], color=c, lw=2.5, alpha=0.5, zorder=1)
    ax.scatter(r.before, i, s=60, color=BEFORE, zorder=2)
    ax.scatter(r.after, i, s=80, color=c, zorder=3, edgecolor="white", linewidth=1.2)
    ax.annotate(f"{r.change:+d}", (max(r.before, r.after), i), xytext=(10, 0), textcoords="offset points",
                va="center", color=INK, fontsize=10)
ax.set_yticks(range(len(df)), df.team)
ax.set(title="Training lifted satisfaction in 5 of 8 teams", xlabel="Satisfaction score (0–100)", xlim=(45, 85))
ax.grid(axis="x"); ax.tick_params(left=False)
ax.legend(handles=[Line2D([], [], marker="o", ls="", color=BEFORE, label="Before"),
                   Line2D([], [], marker="o", ls="", color=UP, label="After: improved"),
                   Line2D([], [], marker="o", ls="", color=DOWN, label="After: declined")],
          loc="upper center", bbox_to_anchor=(0.5, -0.16), ncol=3, frameon=False)
fig.text(0.995, 0.005, "Simulated data", ha="right", fontsize=8, color=INK_2)
fig.tight_layout()
plt.show()`,
  docs: [["Fundamentals of Data Visualization: Visualizing paired data", "https://clauswilke.com/dataviz/visualizing-associations.html#associations-paired-data"]],
},
{
  id: "viz-uncertainty",
  title: "Showing Uncertainty (Intervals & Bands)",
  category: "Data Visualization",
  tags: ["confidence interval", "error bars", "forecast band", "uncertainty", "point estimate"],
  summary: "Every estimate has a range. Show it: intervals around point estimates, shaded bands around forecasts. Readers then won't over-read small differences.",
  when: ["Survey results, A/B test lifts, model metrics, forecasts: any estimate with error."],
  params: [
    ["Point + interval", "A dot with a horizontal line (forest plot) for comparing estimates."],
    ["Shaded band", "For forecasts or fitted curves; use nested 50% / 90% bands."],
    ["Reference line", "Draw zero (or 'no change') so readers see which intervals cross it."],
    ["State the interval", "'95% CI' in a label or note. Don't make readers guess."],
  ],
  pros: ["Prevents decisions on noise.", "Makes 'not significant' visible without a p-value."],
  cons: ["Unfamiliar audiences may need a one-line explanation of what the band means."],
  gotchas: ["Error bars on a bar chart are hard to read. Use points with intervals instead."],
  images: [["assets/figures/viz-uncertainty.webp", "Left: forest plot of A/B test lift per country with 95% intervals and a zero line, intervals crossing zero in gray. Right: a sales forecast line with shaded 50% and 90% prediction bands."]],
  code: `import numpy as np
import matplotlib.pyplot as plt

PALETTE = ["#257de0", "#f47230"]
INK, INK_2, GRID, AXIS, MUTED = "#191919", "#666666", "#e7e7e7", "#c2c2c2", "#b5b5b5"
plt.rcParams.update({"font.size": 11, "axes.titlesize": 12, "axes.titleweight": "semibold", "axes.titlelocation": "left",
    "axes.spines.top": False, "axes.spines.right": False, "axes.edgecolor": AXIS, "xtick.color": INK_2,
    "ytick.color": INK_2, "axes.labelcolor": INK_2, "grid.color": GRID, "axes.axisbelow": True, "savefig.dpi": 200, "savefig.bbox": "tight"})

fig, (a1, a2) = plt.subplots(1, 2, figsize=(14, 5.2), gridspec_kw={"width_ratios": [1, 1.4]})

# Forest plot: lift with 95% CI per country
countries = ["US", "UK", "Germany", "France", "Japan", "Brazil"]
lift = np.array([4.1, 2.8, 1.2, -0.5, 3.6, 0.9])
half = np.array([1.5, 2.0, 1.8, 2.2, 4.0, 2.6])   # Japan: big estimate, small sample
for i, (c, m, h) in enumerate(zip(countries, lift, half)):
    sig = (m - h) > 0 or (m + h) < 0
    col = PALETTE[0] if sig else MUTED
    a1.plot([m - h, m + h], [i, i], color=col, lw=2.5, solid_capstyle="round")
    a1.scatter(m, i, s=55, color=col, zorder=3, edgecolor="white", linewidth=1)
a1.axvline(0, color=INK_2, lw=1)
a1.set_yticks(range(len(countries)), countries); a1.invert_yaxis()
a1.set(title="Lift is clearly positive only in the US and UK", xlabel="Conversion lift, % (95% CI)")
a1.text(0.99, 0.02, "Gray: interval includes zero", transform=a1.transAxes, ha="right", fontsize=9, color=INK_2)
a1.grid(axis="x"); a1.tick_params(left=False); a1.spines["left"].set_visible(False)

# Forecast with nested prediction bands
rng = np.random.default_rng(8)
t_hist, t_fut = np.arange(48), np.arange(47, 66)
hist = 100 + 1.2 * t_hist + 8 * np.sin(2 * np.pi * t_hist / 12) + rng.normal(0, 3, 48)
fc = 100 + 1.2 * t_fut + 8 * np.sin(2 * np.pi * t_fut / 12)
fc[0] = hist[-1]
sd = 3 * np.sqrt(np.arange(1, len(t_fut) + 1))
a2.fill_between(t_fut, fc - 1.645 * sd, fc + 1.645 * sd, color=PALETTE[0], alpha=0.12, lw=0, label="90% interval")
a2.fill_between(t_fut, fc - 0.674 * sd, fc + 0.674 * sd, color=PALETTE[0], alpha=0.25, lw=0, label="50% interval")
a2.plot(t_hist, hist, color=INK, lw=1.8, label="Actual")
a2.plot(t_fut, fc, color=PALETTE[0], lw=2, ls="--", label="Forecast")
a2.axvline(47, color=AXIS, lw=1)
a2.set(title="Next year's sales: likely growth, widening uncertainty", xlabel="Month", ylabel="Sales (units)")
a2.legend(loc="upper left", frameon=False)
a2.grid(axis="y")
fig.text(0.995, 0.005, "Simulated data", ha="right", fontsize=8, color=INK_2)
fig.tight_layout()
plt.show()`,
  docs: [["Fundamentals of Data Visualization: Visualizing uncertainty", "https://clauswilke.com/dataviz/visualizing-uncertainty.html"]],
},
{
  id: "viz-model-eval",
  title: "Model Evaluation Figures (Classification)",
  category: "Data Visualization",
  tags: ["confusion matrix", "ROC curve", "precision-recall curve", "calibration", "classifier", "figures"],
  summary: "The four figures that summarize a classifier: confusion matrix (what kinds of errors), ROC and precision-recall curves (performance across thresholds), and a calibration plot (can you trust the probabilities?).",
  when: ["Any classification model report or model comparison."],
  params: [
    ["ConfusionMatrixDisplay", "Normalize by true class (normalize='true') to read per-class recall."],
    ["RocCurveDisplay", "Ranking quality; diagonal = random guessing."],
    ["PrecisionRecallDisplay", "Better than ROC for imbalanced data; baseline = positive rate."],
    ["CalibrationDisplay", "Predicted vs observed rate; the diagonal is perfect calibration."],
    ["ax=", "All four accept ax=, so you can lay them out in one figure."],
  ],
  pros: ["Built into scikit-learn; a few lines per figure."],
  cons: ["A single figure can't capture business cost. Pair it with a threshold choice."],
  gotchas: ["Compare models on the same axes with the same test set. Show the baseline on each curve (plot_chance_level=True).",
            "scikit-learn ≥ 1.7 styles ROC and PR curves through curve_kwargs={...}; passing color= directly raises an error."],
  images: [["assets/figures/viz-model-eval.webp", "Four panels evaluating two classifiers: a normalized confusion matrix, ROC curves, precision-recall curves with the baseline rate, and a calibration plot against the diagonal."]],
  code: `import matplotlib.pyplot as plt
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import ConfusionMatrixDisplay, RocCurveDisplay, PrecisionRecallDisplay
from sklearn.calibration import CalibrationDisplay

PALETTE = ["#257de0", "#f47230"]
INK, INK_2, GRID, AXIS = "#191919", "#666666", "#e7e7e7", "#c2c2c2"
plt.rcParams.update({"font.size": 10, "axes.titlesize": 12, "axes.titleweight": "semibold", "axes.titlelocation": "left",
    "axes.spines.top": False, "axes.spines.right": False, "axes.edgecolor": AXIS, "xtick.color": INK_2,
    "ytick.color": INK_2, "axes.labelcolor": INK_2, "grid.color": GRID, "legend.frameon": False,
    "axes.axisbelow": True, "savefig.dpi": 200, "savefig.bbox": "tight"})

X, y = make_classification(n_samples=6000, n_features=20, n_informative=8, weights=[0.85], random_state=0)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, stratify=y, random_state=0)
models = {"Logistic regression": LogisticRegression(max_iter=1000).fit(X_tr, y_tr),
          "Gradient boosting": HistGradientBoostingClassifier(random_state=0).fit(X_tr, y_tr)}
best = models["Gradient boosting"]

fig, ax = plt.subplots(2, 2, figsize=(12, 10))
ConfusionMatrixDisplay.from_estimator(best, X_te, y_te, normalize="true", values_format=".0%",
                                      cmap="Blues", colorbar=False, ax=ax[0, 0])
ax[0, 0].set_title("Gradient boosting: share of each true class"); ax[0, 0].grid(False)

chance = {"color": AXIS, "linestyle": "--", "linewidth": 1}
for i, ((name, m), c) in enumerate(zip(models.items(), PALETTE)):
    last = i == len(models) - 1                      # draw the chance line once
    RocCurveDisplay.from_estimator(m, X_te, y_te, name=name, curve_kwargs={"color": c, "linewidth": 2},
                                   plot_chance_level=last, chance_level_kw=chance, ax=ax[0, 1])
    PrecisionRecallDisplay.from_estimator(m, X_te, y_te, name=name, curve_kwargs={"color": c, "linewidth": 2},
                                          plot_chance_level=last, chance_level_kw=chance, ax=ax[1, 0])
    CalibrationDisplay.from_estimator(m, X_te, y_te, n_bins=10, strategy="uniform", name=name,
                                      curve_kwargs={"color": c}, ax=ax[1, 1])
ax[0, 1].set_title("ROC: boosting ranks cases better")
ax[1, 0].set_title("Precision–recall: the gap is larger here")
ax[1, 1].set_title("Calibration: logistic tracks the diagonal; boosting is noisier")
for a in [ax[0, 1], ax[1, 0], ax[1, 1]]:
    a.grid(True); a.legend(loc="lower right" if a is not ax[1, 0] else "lower left")
fig.text(0.995, 0.005, "Simulated data", ha="right", fontsize=8, color=INK_2)
fig.tight_layout()
plt.show()`,
  docs: [["scikit-learn: Visualizations", "https://scikit-learn.org/stable/visualizations.html"],
         ["scikit-learn: Probability calibration", "https://scikit-learn.org/stable/modules/calibration.html"]],
},
{
  id: "viz-regression-diag",
  title: "Regression Diagnostic Figures",
  category: "Data Visualization",
  tags: ["residuals", "predicted vs actual", "Q-Q plot", "heteroskedasticity", "diagnostics", "regression"],
  summary: "Four plots that check a regression model: predicted vs actual, residuals vs predicted (patterns mean missing structure), the residual distribution, and residuals by a key feature.",
  when: ["Every regression model, before you report its metrics."],
  params: [
    ["Predicted vs actual", "Points on the diagonal = good fit. Systematic bends = bias."],
    ["Residuals vs predicted", "Should be a flat, even cloud. A funnel shape means heteroskedasticity."],
    ["Residual histogram / Q-Q", "Heavy tails mean outliers matter; skew suggests transforming the target."],
    ["PredictionErrorDisplay", "scikit-learn's built-in version of the first two."],
  ],
  pros: ["Catches problems a single R² hides."],
  cons: ["Interpretation takes practice. Compare against a well-fit example."],
  gotchas: ["Plot residuals on the TEST set, not the training set."],
  images: [["assets/figures/viz-regression-diag.webp", "Four regression diagnostic panels: predicted versus actual with a diagonal, residuals versus predicted showing a funnel shape, a residual histogram, and a Q-Q plot."]],
  code: `import numpy as np
import matplotlib.pyplot as plt
from scipy import stats
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression

C = "#257de0"
INK, INK_2, GRID, AXIS = "#191919", "#666666", "#e7e7e7", "#c2c2c2"
plt.rcParams.update({"font.size": 10, "axes.titlesize": 12, "axes.titleweight": "semibold", "axes.titlelocation": "left",
    "axes.spines.top": False, "axes.spines.right": False, "axes.edgecolor": AXIS, "xtick.color": INK_2,
    "ytick.color": INK_2, "axes.labelcolor": INK_2, "grid.color": GRID, "axes.axisbelow": True, "savefig.dpi": 200, "savefig.bbox": "tight"})

rng = np.random.default_rng(9)
X = rng.uniform(1, 10, (800, 2))
y = 20 + 6 * X[:, 0] + 3 * X[:, 1] + rng.normal(0, 1, 800) * X[:, 0] * 1.4   # noise grows with x0
X_tr, X_te, y_tr, y_te = train_test_split(X, y, random_state=0)
pred = LinearRegression().fit(X_tr, y_tr).predict(X_te)
resid = y_te - pred
dot = dict(s=14, color=C, alpha=0.6, edgecolor="none")

fig, ax = plt.subplots(2, 2, figsize=(11, 9))
ax[0, 0].scatter(y_te, pred, **dot)
lims = [min(y_te.min(), pred.min()), max(y_te.max(), pred.max())]
ax[0, 0].plot(lims, lims, color=INK_2, lw=1, ls="--")
ax[0, 0].set(title="Predicted vs actual: centered on the diagonal", xlabel="Actual", ylabel="Predicted")

ax[0, 1].scatter(pred, resid, **dot)
ax[0, 1].axhline(0, color=INK_2, lw=1)
ax[0, 1].set(title="Residuals fan out: error grows with the prediction", xlabel="Predicted", ylabel="Residual")

ax[1, 0].hist(resid, bins=40, color=C, edgecolor="white", linewidth=0.5)
ax[1, 0].set(title="Residuals: centered at zero, heavy tails", xlabel="Residual", ylabel="Count")

(osm, osr), (slope, icpt, _) = stats.probplot(resid)
ax[1, 1].scatter(osm, osr, **dot)
ax[1, 1].plot(osm, slope * osm + icpt, color=INK_2, lw=1, ls="--")
ax[1, 1].set(title="Q-Q: tails depart from normal", xlabel="Theoretical quantiles", ylabel="Residual quantiles")
for a in ax.ravel():
    a.grid(True)
fig.text(0.995, 0.005, "Simulated data", ha="right", fontsize=8, color=INK_2)
fig.tight_layout()
plt.show()`,
  docs: [["scikit-learn: PredictionErrorDisplay", "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.PredictionErrorDisplay.html"]],
},
{
  id: "viz-tables",
  title: "Presentation Tables (great_tables)",
  category: "Data Visualization",
  tags: ["tables", "great_tables", "report", "formatting", "summary table", "HTML table"],
  summary: "When readers need exact values, a well-made table beats a chart. great_tables builds publication-quality tables: titles, grouped columns, number formats, color scales and source notes.",
  when: ["Reports where exact numbers matter.", "Summary tables: KPIs by segment, model comparisons."],
  params: [
    ["GT(df).tab_header(title, subtitle)", "Title states the finding."],
    ["fmt_number / fmt_percent / fmt_currency", "Consistent decimals and units."],
    ["tab_spanner", "Group related columns under a shared label."],
    ["data_color", "Shade a column by value (sparingly: one column, one hue)."],
    ["tab_source_note", "Data source and date."],
    ["as_raw_html() / save()", "Embed in a report, or save as an image (save needs a browser driver)."],
  ],
  pros: ["Readable, consistent tables in a few lines.", "Works with pandas and Polars."],
  cons: ["Static output; for interactive tables use itables or a dashboard."],
  gotchas: [
    "Right-align numbers, use the same decimals within a column, and put units in the header, not every cell.",
    "Remove gridlines and borders you don't need. Whitespace separates rows well enough.",
  ],
  images: [["assets/figures/viz-tables.webp", "A formatted table of revenue and retention by plan tier, with a title, grouped column headers, currency and percent formatting, one column shaded by value, and a source note."]],
  code: `# pip install great_tables
import pandas as pd
from great_tables import GT, style, loc

df = pd.DataFrame({
    "plan": ["Enterprise", "Pro", "Basic", "Free"],
    "customers": [120, 1840, 6200, 41000],
    "revenue": [1_440_000, 1_104_000, 744_000, 0],
    "revenue_growth": [0.18, 0.31, 0.07, None],
    "retention_90d": [0.97, 0.91, 0.82, 0.54],
    "nps": [61, 48, 32, 18],
})

table = (
    GT(df, rowname_col="plan")
    .tab_header(title="Pro is the growth engine",
                subtitle="Revenue and retention by plan, Q4 2026")
    .tab_spanner(label="Revenue", columns=["revenue", "revenue_growth"])
    .tab_spanner(label="Customers", columns=["customers", "retention_90d", "nps"])
    .cols_label(customers="Count", revenue="Total", revenue_growth="Growth (YoY)",
                retention_90d="90-day retention", nps="NPS")
    .fmt_integer(columns="customers")
    .fmt_currency(columns="revenue", decimals=0)
    .fmt_percent(columns=["revenue_growth", "retention_90d"], decimals=0)
    .sub_missing(columns="revenue_growth", missing_text="—")
    .data_color(columns="retention_90d", palette=["#e6f0fc", "#2370cd"], domain=[0.5, 1.0])
    .tab_style(style=style.text(weight="bold"), locations=loc.body(rows=[1]))
    .tab_source_note("Simulated data. Retention: share of customers active 90 days after signup.")
)

with open("plan_table.html", "w") as f:     # embed in a report or open in a browser
    f.write(table.as_raw_html())
# table.save("plan_table.png")              # image export (needs a browser driver)
# In a notebook, just put \`table\` on the last line to display it.`,
  docs: [["great_tables documentation", "https://posit-dev.github.io/great-tables/"]],
},
{
  id: "viz-styler",
  title: "Model Comparison Tables (pandas Styler)",
  category: "Data Visualization",
  tags: ["pandas Styler", "model comparison", "highlight best", "conditional formatting", "results table"],
  summary: "Turn a results DataFrame into a readable table in place: formatted numbers with intervals, the best value per metric in bold, and a light bar or color scale on the key column.",
  when: ["Comparing models, experiments or segments in a notebook or HTML report."],
  params: [
    ["Styler.format", "Per-column formats: '{:.3f}', '{:.1%}'."],
    ["highlight_max / highlight_min", "Mark the best value per column (min for error metrics)."],
    ["bar(subset, color)", "In-cell bars for one column."],
    ["background_gradient(cmap='Blues')", "Single-hue shading for magnitudes."],
    ["to_html() / to_latex()", "Export for reports or papers."],
  ],
  pros: ["No new dependency; works in any notebook."],
  cons: ["Styling options are more limited than great_tables."],
  gotchas: ["Report uncertainty (± std across CV folds) next to each score. Differences smaller than that aren't real."],
  images: [["assets/figures/viz-styler.webp", "A model comparison table of five models with accuracy, ROC-AUC and fit time as mean plus or minus standard deviation, best values in bold, and ROC-AUC shown with in-cell bars."]],
  code: `import numpy as np
import pandas as pd
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import cross_validate
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.neighbors import KNeighborsClassifier
from sklearn.svm import SVC
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier

X, y = load_breast_cancer(return_X_y=True)
models = {
    "Logistic regression": make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000)),
    "k-NN": make_pipeline(StandardScaler(), KNeighborsClassifier()),
    "SVM (RBF)": make_pipeline(StandardScaler(), SVC()),
    "Random forest": RandomForestClassifier(random_state=0),
    "Gradient boosting": HistGradientBoostingClassifier(random_state=0),
}
rows = []
for name, m in models.items():
    cv = cross_validate(m, X, y, cv=5, scoring=["accuracy", "roc_auc"])
    rows.append({"Model": name,
                 "Accuracy": cv["test_accuracy"].mean(), "± acc": cv["test_accuracy"].std(),
                 "ROC-AUC": cv["test_roc_auc"].mean(), "± auc": cv["test_roc_auc"].std(),
                 "Fit time (ms)": 1000 * cv["fit_time"].mean()})
res = pd.DataFrame(rows).set_index("Model").sort_values("ROC-AUC", ascending=False)
res.index.name = None

styled = (
    res.style
    .format({"Accuracy": "{:.3f}", "± acc": "±{:.3f}", "ROC-AUC": "{:.3f}", "± auc": "±{:.3f}", "Fit time (ms)": "{:.0f}"})
    .highlight_max(subset=["Accuracy", "ROC-AUC"], props="font-weight: 700;")
    .highlight_min(subset=["Fit time (ms)"], props="font-weight: 700;")
    .bar(subset=["ROC-AUC"], color="#e1eefd", vmin=0.98, vmax=1.0, height=70)
    .set_caption("5-fold cross-validation on the breast cancer dataset. Bold = best in column.")
    .set_table_styles([
        {"selector": "th, td", "props": "padding: 6px 12px; font-family: system-ui, sans-serif; font-size: 14px;"},
        {"selector": "th", "props": "text-align: right; color: #666; font-weight: 600; border-bottom: 1px solid #c2c2c2;"},
        {"selector": "th.row_heading", "props": "text-align: left; color: #191919; border-bottom: none;"},
        {"selector": "td", "props": "text-align: right; font-variant-numeric: tabular-nums;"},
        {"selector": "caption", "props": "caption-side: bottom; color: #666; font-size: 12px; padding-top: 8px; text-align: left;"},
    ])
)
styled.to_html("model_comparison.html")     # or display(styled) in a notebook
print(res.round(3))`,
  docs: [["pandas: Table visualization (Styler)", "https://pandas.pydata.org/docs/user_guide/style.html"]],
},
);
