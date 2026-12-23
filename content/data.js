// Data: wrangling, SQL, exploration and visualization.

ENTRIES.push(
// ───────────────────────── Data Wrangling ─────────────────────────
{
  id: "pandas-essentials",
  title: "pandas Essentials: Load, Inspect, Select",
  category: "Data Wrangling",
  tags: ["pandas", "DataFrame", "read_csv", "loc", "iloc", "filter", "query"],
  summary: "The everyday pandas moves: read a file, look at it, pick rows and columns, add columns, sort, and save.",
  when: [
    "Any tabular data that fits in memory (up to a few GB).",
    "For bigger data, see DuckDB or Polars.",
  ],
  params: [
    ["df.loc[rows, cols]", "Select by label or boolean mask."],
    ["df.iloc[i, j]", "Select by integer position."],
    ["df.query('a > 1 and b == \"x\"')", "Readable filtering with column names."],
    ["df.assign(new=...)", "Add columns without mutating df, so it chains."],
    ["String dtype", "pandas 3 stores text in a dedicated 'str' dtype (backed by pyarrow when installed) instead of object."],
  ],
  pros: ["The standard tool; every library speaks DataFrame.", "Huge ecosystem and documentation."],
  cons: ["Single-threaded and memory-hungry on large data.", "Many ways to do the same thing."],
  gotchas: [
    "Chained assignment like df[df.a > 1]['b'] = 0 never changes df in pandas 3 (Copy-on-Write is the only mode). Use df.loc[df.a > 1, 'b'] = 0.",
    "Save intermediate data as Parquet, not CSV: it keeps types and is much smaller.",
  ],
  code: `import io
import pandas as pd

csv = io.StringIO("""order_id,customer,region,amount,order_date
1,alice,West,120.5,2026-01-03
2,bob,East,80.0,2026-01-04
3,alice,West,45.25,2026-01-10
4,carol,North,300.0,2026-02-01
5,dave,East,,2026-02-03
""")
df = pd.read_csv(csv, parse_dates=["order_date"])   # pd.read_csv("orders.csv") for a real file

df.info()                       # columns, dtypes, non-null counts
print(df.head(3))
print(df.describe())            # numeric summary
print(df["region"].value_counts())

west = df.loc[df["region"] == "West", ["customer", "amount"]]
big = df.query("amount > 100 and region != 'East'")
print(west, big, sep="\\n\\n")

df = (df.assign(amount_k=lambda d: d["amount"] / 1000,
                month=lambda d: d["order_date"].dt.to_period("M"))
        .sort_values("amount", ascending=False))
print(df)
# df.to_parquet("orders.parquet")  # needs pyarrow; keeps dtypes`,
  docs: [["pandas: 10 minutes to pandas", "https://pandas.pydata.org/docs/user_guide/10min.html"],
         ["pandas: Indexing and selecting data", "https://pandas.pydata.org/docs/user_guide/indexing.html"]],
},
{
  id: "groupby",
  title: "GroupBy & Aggregation",
  category: "Data Wrangling",
  tags: ["groupby", "agg", "transform", "split-apply-combine", "summary"],
  summary: "Split rows into groups, compute something per group, and combine the results. Most business questions ('by region', 'per customer') are a groupby.",
  when: ["Summaries per category, per customer or per period.", "Adding group-level features (a customer's average order) back to each row."],
  params: [
    ["agg(name=('col', 'func'))", "Named aggregations give clean column names."],
    ["transform(func)", "Returns a value per ROW (same shape as input), e.g. group mean."],
    ["filter(func)", "Keep only groups that pass a test."],
    ["observed=True", "With categorical keys, skip empty category combinations."],
  ],
  pros: ["Fast and expressive.", "transform makes per-group features easy."],
  cons: ["apply with a Python function is slow. Prefer built-in aggregations."],
  gotchas: ["groupby drops NaN keys by default. Pass dropna=False to keep them."],
  code: `import numpy as np
import pandas as pd

rng = np.random.default_rng(0)
df = pd.DataFrame({
    "customer": rng.choice(["alice", "bob", "carol", "dave"], 200),
    "region": rng.choice(["East", "West"], 200),
    "amount": rng.gamma(2, 50, 200).round(2),
})

summary = df.groupby(["region", "customer"]).agg(
    orders=("amount", "size"),
    revenue=("amount", "sum"),
    avg_order=("amount", "mean"),
    biggest=("amount", "max"),
).round(1)
print(summary)

# Per-row group feature: how does this order compare with the customer's average?
df["cust_avg"] = df.groupby("customer")["amount"].transform("mean")
df["vs_avg"] = df["amount"] / df["cust_avg"]
print(df.head())

# Keep only customers with more than 50 orders
print(df.groupby("customer").filter(lambda g: len(g) > 50)["customer"].unique())`,
  docs: [["pandas: Group by", "https://pandas.pydata.org/docs/user_guide/groupby.html"]],
},
{
  id: "merge-join",
  title: "Joining & Combining (merge, concat)",
  category: "Data Wrangling",
  tags: ["merge", "join", "concat", "anti-join", "SQL join"],
  summary: "Combine tables on shared keys (merge) or stack them (concat). The pandas version of SQL joins.",
  when: ["Enriching facts (orders) with dimensions (customers, products).", "Stacking files with the same columns."],
  params: [
    ["how", "'inner', 'left' (keep all left rows), 'right', 'outer', 'cross'."],
    ["validate", "'one_to_one', 'many_to_one'… Raises if keys aren't as unique as you think."],
    ["indicator=True", "Adds _merge column showing where each row came from: useful for anti-joins and debugging."],
    ["pd.concat([...], ignore_index=True)", "Stack DataFrames vertically."],
  ],
  pros: ["Flexible, SQL-like semantics."],
  cons: ["Silent row multiplication when keys are duplicated."],
  gotchas: [
    "Always check row counts before and after a join, or use validate=.",
    "Key dtypes must match (int vs string keys silently produce no matches or raise).",
  ],
  code: `import pandas as pd

orders = pd.DataFrame({"order_id": [1, 2, 3, 4], "cust_id": [10, 11, 10, 99], "amount": [50, 20, 75, 10]})
customers = pd.DataFrame({"cust_id": [10, 11, 12], "name": ["Alice", "Bob", "Carol"], "tier": ["gold", "free", "pro"]})

# Left join: keep every order, add customer info (NaN when no match)
enriched = orders.merge(customers, on="cust_id", how="left", validate="many_to_one", indicator=True)
print(enriched)

# Anti-join: orders whose customer doesn't exist
print(enriched[enriched["_merge"] == "left_only"])

# Customers with no orders
no_orders = customers[~customers["cust_id"].isin(orders["cust_id"])]
print(no_orders)

# Stack two months of data
jan = orders.assign(month="Jan")
feb = orders.assign(month="Feb")
print(pd.concat([jan, feb], ignore_index=True).shape)`,
  docs: [["pandas: Merge, join, concatenate", "https://pandas.pydata.org/docs/user_guide/merging.html"]],
},
{
  id: "reshape",
  title: "Reshaping (pivot, melt, crosstab)",
  category: "Data Wrangling",
  tags: ["pivot_table", "melt", "wide", "long", "tidy", "crosstab", "stack"],
  summary: "Move between long format (one row per observation, best for analysis and plotting) and wide format (one column per category, best for reports).",
  when: ["Long → wide for summary tables.", "Wide → long (melt) before plotting with seaborn or fitting models."],
  params: [
    ["pivot_table(index, columns, values, aggfunc)", "Long → wide, aggregating duplicates."],
    ["melt(id_vars, var_name, value_name)", "Wide → long."],
    ["pd.crosstab(a, b, normalize=)", "Frequency table of two categoricals."],
    ["margins=True", "Adds row and column totals."],
  ],
  pros: ["Tidy (long) data works directly with groupby, seaborn and statsmodels."],
  cons: ["pivot (no aggregation) raises on duplicate index/column pairs. Use pivot_table."],
  gotchas: ["After pivot_table you get a MultiIndex on columns. Flatten with df.columns = ['_'.join(map(str, c)) for c in df.columns] if needed."],
  code: `import pandas as pd

sales = pd.DataFrame({
    "month": ["Jan", "Jan", "Feb", "Feb", "Mar", "Mar"],
    "region": ["East", "West"] * 3,
    "revenue": [100, 80, 120, 90, 130, 95],
})

wide = sales.pivot_table(index="month", columns="region", values="revenue",
                         aggfunc="sum", margins=True, sort=False)
print(wide)

long = wide.drop(index="All", columns="All").reset_index().melt(
    id_vars="month", var_name="region", value_name="revenue")
print(long)

survey = pd.DataFrame({"plan": ["free", "pro", "pro", "free", "free"],
                       "churned": ["yes", "no", "no", "yes", "no"]})
print(pd.crosstab(survey["plan"], survey["churned"], normalize="index"))  # row percentages`,
  docs: [["pandas: Reshaping and pivot tables", "https://pandas.pydata.org/docs/user_guide/reshaping.html"]],
},
{
  id: "dates",
  title: "Dates & Times",
  category: "Data Wrangling",
  tags: ["datetime", "to_datetime", "resample", "time zone", "period", "dt accessor"],
  summary: "Parse dates once, then use the .dt accessor for parts, resample for calendar aggregation, and time zones for anything with timestamps across regions.",
  when: ["Any data with timestamps: logs, transactions, sensors."],
  params: [
    ["pd.to_datetime(s, format=...)", "Explicit format parses every row the same way and avoids day/month ambiguity. Note dayfirst=True is a preference, not a strict rule."],
    [".dt.year / .dt.dayofweek / .dt.to_period('M')", "Extract date parts."],
    ["resample('W')", "Calendar bucketing on a DatetimeIndex (D, W, MS, QS…)."],
    ["tz_localize / tz_convert", "Attach a time zone, then convert."],
  ],
  pros: ["Vectorized, fast date math."],
  cons: ["Mixed formats in one column need cleaning first."],
  gotchas: [
    "'01/02/2026' is Jan 2 in the US and Feb 1 in Europe. Always pass format= or dayfirst=.",
    "Store timestamps in UTC; convert to local time only for display.",
  ],
  code: `import numpy as np
import pandas as pd

rng = np.random.default_rng(0)
ts = pd.DataFrame({
    "when": pd.date_range("2026-01-01", periods=500, freq="7h"),
    "value": rng.normal(100, 10, 500),
})
raw = pd.Series(["2026-03-01 14:00", "2026-03-02 09:30"])
print(pd.to_datetime(raw, format="%Y-%m-%d %H:%M"))

ts["weekday"] = ts["when"].dt.day_name()
ts["hour"] = ts["when"].dt.hour
ts["month"] = ts["when"].dt.to_period("M")
print(ts.head(3))

weekly = ts.set_index("when")["value"].resample("W").agg(["mean", "count"])
print(weekly.head())

utc = ts["when"].dt.tz_localize("UTC")
print(utc.dt.tz_convert("America/New_York").head(2))

ts["gap"] = ts["when"].diff()                    # Timedelta between rows
print(ts["gap"].dt.total_seconds().div(3600).describe())`,
  docs: [["pandas: Time series / date functionality", "https://pandas.pydata.org/docs/user_guide/timeseries.html"]],
},
{
  id: "data-cleaning",
  title: "Cleaning Messy Data",
  category: "Data Wrangling",
  tags: ["strings", "regex", "types", "duplicates", "to_numeric", "categorical"],
  summary: "Fix types, trim and standardize text, parse numbers out of strings, remove duplicates, and flag impossible values: usually most of the work in a real project.",
  when: ["Data from forms, spreadsheets, scraping or merged systems."],
  params: [
    [".str.strip().str.lower()", "Normalize text before comparing or grouping."],
    [".str.replace(r'regex', '', regex=True)", "Strip currency symbols, commas, units."],
    ["pd.to_numeric(errors='coerce')", "Bad values become NaN instead of raising. Then count them."],
    ["drop_duplicates(subset=, keep=)", "Remove exact or key-based duplicates."],
    ["astype('category')", "Saves memory and documents allowed values."],
  ],
  pros: ["Vectorized string methods are fast and readable."],
  cons: ["Every dataset is messy in its own way. Recipes need adapting."],
  gotchas: [
    "Count what you coerce to NaN. Silent data loss is the classic cleaning bug.",
    "Keep the raw data untouched and write cleaning as a function you can rerun.",
  ],
  code: `import pandas as pd

raw = pd.DataFrame({
    "name": ["  Alice ", "BOB", "bob", "Carol", "Dave"],
    "state": ["ca", "California", "NY ", "n.y.", "TX"],
    "price": ["$1,200", "950", "n/a", "$80.50", "-5"],
    "signup": ["2026-01-05", "2026-01-05", "2026-01-05", "not a date", "2026-02-10"],
})

def clean(df):
    out = df.copy()
    out["name"] = out["name"].str.strip().str.title()
    state_map = {"ca": "CA", "california": "CA", "ny": "NY", "n.y.": "NY", "tx": "TX"}
    out["state"] = out["state"].str.strip().str.lower().map(state_map).astype("category")
    out["price"] = pd.to_numeric(out["price"].str.replace(r"[$,]", "", regex=True), errors="coerce")
    out.loc[out["price"] < 0, "price"] = pd.NA          # impossible values
    out["signup"] = pd.to_datetime(out["signup"], errors="coerce")
    return out.drop_duplicates(subset=["name", "signup"])

cleaned = clean(raw)
print(cleaned)
print("Coerced to missing:\\n", cleaned.isna().sum() - raw.replace("n/a", pd.NA).isna().sum().clip(lower=0))`,
  docs: [["pandas: Working with text data", "https://pandas.pydata.org/docs/user_guide/text.html"],
         ["pandas: Working with missing data", "https://pandas.pydata.org/docs/user_guide/missing_data.html"]],
},
{
  id: "sql-duckdb",
  title: "SQL for Data Science (DuckDB)",
  category: "Data Wrangling",
  tags: ["SQL", "DuckDB", "window functions", "CTE", "parquet", "analytics"],
  summary: "Write SQL directly against DataFrames, CSV and Parquet files, with no database server. DuckDB is fast, runs in-process, and handles data bigger than memory.",
  when: [
    "You think in SQL, or the logic lives in a warehouse you'll port later.",
    "Files too big for pandas: DuckDB streams them.",
    "Window functions (running totals, ranks, moving averages).",
  ],
  params: [
    ["duckdb.sql('… FROM df')", "Query a pandas DataFrame by its Python variable name."],
    ["FROM 'data/*.parquet'", "Query files (globs work) without loading them first."],
    ["WITH name AS (…)", "Common table expressions keep complex queries readable."],
    ["OVER (PARTITION BY … ORDER BY …)", "Window functions: ranks, running sums, lags."],
    [".df() / .pl()", "Return results as pandas or Polars."],
  ],
  pros: ["Very fast analytical SQL.", "Zero setup: pip install duckdb."],
  cons: ["Single machine (but often enough for hundreds of GB)."],
  gotchas: ["SQL in strings isn't checked until it runs. Test queries on a small sample first."],
  code: `import duckdb
import numpy as np
import pandas as pd

rng = np.random.default_rng(0)
orders = pd.DataFrame({
    "order_date": pd.date_range("2026-01-01", periods=60, freq="D").repeat(3),
    "customer": rng.choice(["alice", "bob", "carol", "dave"], 180),
    "amount": rng.gamma(2, 40, 180).round(2),
})

print(duckdb.sql("""
    SELECT customer, COUNT(*) AS orders, ROUND(SUM(amount), 2) AS revenue
    FROM orders
    GROUP BY customer
    ORDER BY revenue DESC
""").df())

print(duckdb.sql("""
    WITH daily AS (
        SELECT order_date, SUM(amount) AS revenue
        FROM orders GROUP BY order_date
    )
    SELECT order_date, ROUND(revenue, 1) AS revenue,
           ROUND(AVG(revenue) OVER (ORDER BY order_date
                 ROWS BETWEEN 6 PRECEDING AND CURRENT ROW), 1) AS revenue_7d
    FROM daily ORDER BY order_date LIMIT 10
""").df())

# Each customer's biggest order (rank within partition)
print(duckdb.sql("""
    SELECT * FROM (
        SELECT customer, order_date, amount,
               ROW_NUMBER() OVER (PARTITION BY customer ORDER BY amount DESC) AS rk
        FROM orders) WHERE rk = 1
""").df())`,
  docs: [["DuckDB: Python API", "https://duckdb.org/docs/2.0/clients/python/overview.html"],
         ["DuckDB: Window functions", "https://duckdb.org/docs/2.0/sql/functions/window_functions.html"]],
},
{
  id: "polars",
  title: "Polars (Fast DataFrames)",
  category: "Data Wrangling",
  tags: ["polars", "lazy", "fast", "Rust", "big data", "expressions"],
  summary: "A multi-threaded DataFrame library with an expression API and a lazy query optimizer. Much faster than pandas on Polars' own benchmark (PDS-H, May 2025); real gains depend on your workload, so time your own queries.",
  when: [
    "pandas is too slow or runs out of memory.",
    "Pipelines over large CSV/Parquet files: use lazy mode so Polars can optimize the whole query.",
  ],
  params: [
    ["pl.col('x')", "Column expression. Compose with .filter, .with_columns, .group_by().agg()."],
    ["pl.scan_parquet / scan_csv", "Lazy: nothing runs until .collect()."],
    [".over('group')", "Window expression, like SQL PARTITION BY."],
    [".to_pandas()", "Convert when a library needs pandas."],
  ],
  pros: ["Fast, parallel, memory-efficient.", "Consistent, composable API."],
  cons: ["Smaller ecosystem than pandas; some libraries still expect pandas.", "No row index (by design)."],
  gotchas: ["Syntax differs from pandas: no df['col'] = ... assignment. Use with_columns."],
  code: `import numpy as np
import polars as pl

rng = np.random.default_rng(0)
df = pl.DataFrame({
    "customer": rng.choice(["alice", "bob", "carol"], 1000),
    "region": rng.choice(["East", "West"], 1000),
    "amount": rng.gamma(2, 40, 1000).round(2),
})

result = (
    df.filter(pl.col("amount") > 20)
      .with_columns(
          (pl.col("amount") * 1.08).round(2).alias("amount_with_tax"),
          pl.col("amount").mean().over("customer").alias("customer_avg"),
      )
      .group_by("region", "customer")
      .agg(pl.len().alias("orders"),
           pl.col("amount").sum().round(1).alias("revenue"))
      .sort("revenue", descending=True)
)
print(result)

# Lazy mode: build the query, let Polars optimize, then collect
lazy = df.lazy().group_by("region").agg(pl.col("amount").median()).sort("region")
print(lazy.collect())
# For files: pl.scan_parquet("data/*.parquet").filter(...).collect()`,
  docs: [["Polars user guide", "https://docs.pola.rs/user-guide/getting-started/"]],
},

// ───────────────────────── Exploration & Visualization ─────────────────────────
{
  id: "eda",
  title: "Exploratory Data Analysis Checklist",
  category: "Exploration",
  tags: ["EDA", "profiling", "data quality", "summary statistics", "first look"],
  summary: "A repeatable first pass over any new dataset: shape, types, missingness, duplicates, distributions, cardinality, and how features relate to the target.",
  when: ["Before any modeling, and whenever you receive a new extract."],
  params: [
    ["df.info() / df.describe(include='all')", "Types, counts and summaries in one go."],
    ["df.isna().mean()", "Share missing per column."],
    ["df.nunique()", "Cardinality: constants (1) and IDs (≈ rows) are usually not features."],
    ["skew()", "Heavy skew (rule of thumb: |skew| > 1) suggests a log transform."],
    ["groupby(feature)[target].mean()", "Quick look at how each feature relates to the outcome."],
  ],
  pros: ["Catches data bugs early, when they're cheap to fix."],
  cons: ["Easy to wander. Timebox it and write down the questions you want answered."],
  gotchas: [
    "Do EDA on the training split only if you'll model, so test data doesn't shape your choices.",
    "ydata-profiling (pip install ydata-profiling) generates a full HTML report in one line.",
  ],
  code: `import numpy as np
import pandas as pd

rng = np.random.default_rng(1)
n = 1000
df = pd.DataFrame({
    "user_id": np.arange(n),
    "age": rng.integers(18, 80, n).astype(float),
    "income": rng.lognormal(10.8, 0.6, n),
    "plan": rng.choice(["free", "basic", "pro"], n, p=[.6, .3, .1]),
    "country": "US",
    "sessions": rng.poisson(5, n),
})
df.loc[rng.choice(n, 80, replace=False), "age"] = np.nan
df["churned"] = (rng.random(n) < np.where(df["plan"] == "free", .3, .1)).astype(int)
df = pd.concat([df, df.iloc[:5]])               # some duplicate rows

print("Shape:", df.shape)
print("Duplicates:", df.duplicated().sum())
print("\\nMissing share:\\n", df.isna().mean().round(3)[lambda s: s > 0])
print("\\nCardinality:\\n", df.nunique())          # constant 'country', ID-like 'user_id'
print("\\nSkew:\\n", df.select_dtypes("number").skew().round(2))
print(df.describe(include="all").T[["count", "mean", "std", "min", "max", "top", "freq"]])
print("\\nChurn rate by plan:\\n", df.groupby("plan")["churned"].agg(["mean", "size"]).round(3))
print("\\nTarget balance:", df["churned"].mean().round(3))`,
  docs: [["pandas: Descriptive statistics", "https://pandas.pydata.org/docs/user_guide/basics.html#descriptive-statistics"],
         ["ydata-profiling", "https://docs.profiling.ydata.ai/latest/"]],
},
{
  id: "plotting",
  title: "Plotting Essentials (matplotlib & seaborn)",
  category: "Data Visualization",
  tags: ["matplotlib", "seaborn", "histogram", "scatter", "boxplot", "heatmap", "charts"],
  summary: "The four plots that answer most EDA questions (histogram, scatter, box and heatmap), plus how to pick a chart for the question you're asking.",
  when: [
    "Distribution of one variable: histogram or KDE.",
    "Relationship between two numbers: scatter (add hue for a category).",
    "Number across categories: box/violin for spread, bar for a single summary.",
    "Many pairwise correlations: heatmap.",
    "Change over time: line chart.",
  ],
  params: [
    ["fig, axes = plt.subplots(r, c)", "Grid of plots; pass ax= to each seaborn call."],
    ["hue=", "Color by a category (seaborn)."],
    ["sns.set_theme()", "Nicer defaults in one line."],
    ["plt.savefig('x.png', dpi=150, bbox_inches='tight')", "Export for docs or slides."],
  ],
  pros: ["seaborn works directly with long DataFrames and handles grouping and stats."],
  cons: ["Static images. For interactive charts, use Plotly (plotly.express has a similar API)."],
  gotchas: [
    "Bar charts must start at zero; line charts don't need to.",
    "Label axes with units. Avoid more than ~6 colors in one chart.",
  ],
  code: `import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

rng = np.random.default_rng(0)
n = 400
df = pd.DataFrame({"plan": rng.choice(["free", "basic", "pro"], n)})
df["sessions"] = rng.poisson(df["plan"].map({"free": 3, "basic": 6, "pro": 10}))
df["spend"] = df["sessions"] * rng.gamma(2, 4, n)
df["tenure_m"] = rng.integers(1, 48, n)

sns.set_theme(style="whitegrid")
fig, axes = plt.subplots(2, 2, figsize=(11, 8))

sns.histplot(df, x="spend", bins=30, kde=True, ax=axes[0, 0])
axes[0, 0].set(title="Distribution of spend", xlabel="Spend ($)")

sns.scatterplot(df, x="sessions", y="spend", hue="plan", alpha=.7, ax=axes[0, 1])
axes[0, 1].set(title="Spend vs sessions")

sns.boxplot(df, x="plan", y="spend", order=["free", "basic", "pro"], ax=axes[1, 0])
axes[1, 0].set(title="Spend by plan")

sns.heatmap(df.select_dtypes("number").corr(), annot=True, fmt=".2f",
            cmap="vlag", vmin=-1, vmax=1, ax=axes[1, 1])
axes[1, 1].set(title="Correlations")

fig.tight_layout()
fig.savefig("eda_overview.png", dpi=150, bbox_inches="tight")
plt.show()`,
  docs: [["seaborn: Overview of plotting functions", "https://seaborn.pydata.org/tutorial/function_overview.html"],
         ["matplotlib: Quick start", "https://matplotlib.org/stable/users/explain/quick_start.html"],
         ["Plotly Express", "https://plotly.com/python/plotly-express/"]],
},
{
  id: "correlation",
  title: "Correlation & Relationships",
  category: "Exploration",
  tags: ["Pearson", "Spearman", "Kendall", "association", "Cramér's V", "causation"],
  summary: "Measure how two variables move together. Pearson captures linear relationships, Spearman any monotonic one. Neither shows causation.",
  when: [
    "Pearson: linear relationships, roughly normal data, no big outliers.",
    "Spearman/Kendall: monotonic but curved relationships, ranks, outliers.",
    "Categorical vs categorical: chi-square test or Cramér's V.",
  ],
  params: [
    ["df.corr(method=)", "'pearson', 'spearman', 'kendall' for the whole matrix."],
    ["scipy.stats.pearsonr / spearmanr", "Coefficient plus a p-value for one pair."],
  ],
  pros: ["Quick screen for redundant features and candidate predictors."],
  cons: ["Zero correlation does NOT mean no relationship (e.g. U-shapes)."],
  gotchas: [
    "Correlation ≠ causation: a confounder can drive both variables. See Causal Inference.",
    "Always plot. Very different datasets can share the same correlation (Anscombe's quartet).",
  ],
  code: `import numpy as np
import pandas as pd
from scipy import stats

rng = np.random.default_rng(0)
x = rng.uniform(0, 10, 300)
df = pd.DataFrame({
    "x": x,
    "linear": 2 * x + rng.normal(0, 2, 300),
    "exponential": np.exp(x / 2) + rng.normal(0, 5, 300),   # monotonic, curved
    "u_shape": (x - 5) ** 2 + rng.normal(0, 2, 300),        # strong but not monotonic
})

for method in ["pearson", "spearman"]:
    print(method, df.corr(method=method)["x"].round(2).to_dict())

r, p = stats.pearsonr(df["x"], df["linear"])
print(f"Pearson r={r:.2f}, p={p:.1e}")

# Categorical association: Cramér's V
a = rng.choice(["A", "B"], 500)
b = np.where(rng.random(500) < .7, a, rng.choice(["A", "B"], 500))
table = pd.crosstab(a, b)
chi2 = stats.chi2_contingency(table)[0]
v = np.sqrt(chi2 / (table.values.sum() * (min(table.shape) - 1)))
print(f"Cramér's V = {v:.2f}")`,
  docs: [["pandas: DataFrame.corr", "https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.corr.html"],
         ["SciPy: spearmanr", "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.spearmanr.html"]],
},
{
  id: "outliers",
  title: "Detecting Outliers",
  category: "Exploration",
  tags: ["IQR", "z-score", "MAD", "robust", "winsorize", "clip"],
  summary: "Flag values far from the bulk of the data with the IQR rule, z-scores, or robust median-based scores, then decide whether they're errors or real.",
  when: ["Data quality checks.", "Before fitting outlier-sensitive models (linear regression, k-means)."],
  params: [
    ["IQR rule", "Outside [Q1 − 1.5·IQR, Q3 + 1.5·IQR]. Simple and robust."],
    ["z-score > 3", "Assumes roughly normal data. Outliers inflate the std they're measured with."],
    ["Robust z (MAD)", "Uses median and median absolute deviation. Good default for skewed data."],
    ["clip(lower, upper)", "Winsorize: cap extremes instead of dropping them."],
  ],
  pros: ["Cheap and transparent."],
  cons: ["Univariate rules miss multivariate outliers. Use Isolation Forest for those."],
  gotchas: ["Don't delete outliers by default. They may be your most important data (fraud, VIP customers)."],
  code: `import numpy as np
import pandas as pd

rng = np.random.default_rng(0)
s = pd.Series(np.r_[rng.lognormal(3, 0.4, 500), [250, 400, 0.5]], name="order_value")

q1, q3 = s.quantile([.25, .75])
iqr = q3 - q1
iqr_flag = (s < q1 - 1.5 * iqr) | (s > q3 + 1.5 * iqr)

z_flag = ((s - s.mean()) / s.std()).abs() > 3

mad = (s - s.median()).abs().median()
robust_z = 0.6745 * (s - s.median()) / mad
mad_flag = robust_z.abs() > 3.5

print(pd.DataFrame({"IQR": iqr_flag.sum(), "z>3": z_flag.sum(), "robust z": mad_flag.sum()}, index=["flagged"]))
print("Top flagged values:", s[mad_flag].sort_values().round(1).tail(5).tolist())

capped = s.clip(lower=s.quantile(.01), upper=s.quantile(.99))   # winsorize at 1%/99%
print(f"max before={s.max():.0f}, after={capped.max():.0f}")`,
  docs: [["scikit-learn: Outlier detection", "https://scikit-learn.org/stable/modules/outlier_detection.html"]],
},
);
