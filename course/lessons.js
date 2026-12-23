// The data science course. Each lesson is a complete program, so it can be run on its own. All data is made up.
ENTRIES.push(
{
  id: "load-data", lesson: 1, title: "Load & Look at Data", tags: ["pandas", "DataFrame", "csv", "beginner"],
  sum: "Put a table of data into Python and get a first look at it.",
  steps: [
    "Most data comes as a table: each row is one thing (here, one day at a coffee shop) and each column is one fact about it.",
    "pandas is the Python library for tables. Everyone imports it as pd. Its table is called a DataFrame.",
    "pd.read_csv() reads a CSV file, which is a table saved as text. The data here is typed into the program so you can run it anywhere; with a real file you'd write pd.read_csv(\"sales.csv\").",
    "Always look before you calculate: how many rows, what the columns are, and whether the values make sense.",
    "Pressing Run works right away. To use your own computer, install the libraries once: pip install pandas matplotlib scikit-learn.",
  ],
  syn: [["import pandas as pd", "Load pandas."], ["df = pd.read_csv('file.csv')", "Read a table from a file."], ["df.head()", "The first 5 rows."], ["df.shape", "(rows, columns)."], ["df['temp']", "One column."], ["df['temp'].mean()", "Its average. Also min(), max(), sum()."], ["df.describe()", "A summary of every number column."]],
  code: String.raw`import io
import pandas as pd

data = """day,temp,iced,hot
Mon,61,20,75
Tue,68,31,66
Wed,75,48,52
Thu,82,63,41
Fri,79,60,47
"""
df = pd.read_csv(io.StringIO(data))   # with a real file: pd.read_csv("sales.csv")

print(df)
print("rows and columns:", df.shape)
print("average temperature:", df["temp"].mean())
print("iced drinks sold:", df["iced"].sum())`,
  task: "Using the same table, print the hottest temperature of the week and the total number of hot drinks sold.",
  solution: String.raw`import io
import pandas as pd

data = """day,temp,iced,hot
Mon,61,20,75
Tue,68,31,66
Wed,75,48,52
Thu,82,63,41
Fri,79,60,47
"""
df = pd.read_csv(io.StringIO(data))

print("hottest day:", df["temp"].max())
print("hot drinks sold:", df["hot"].sum())`,
  gotchas: ["Column names must match exactly: df['Temp'] is a KeyError if the column is called temp.", "FileNotFoundError means Python is looking in a different folder. Put the file next to your program or use its full path."],
  docs: [["pandas: getting started tutorials", "https://pandas.pydata.org/docs/getting_started/intro_tutorials/index.html"], ["pandas.read_csv", "https://pandas.pydata.org/docs/reference/api/pandas.read_csv.html"]],
  ref: [["pandas-essentials", "pandas Essentials"]],
},
{
  id: "clean-data", lesson: 2, title: "Clean It Up", tags: ["missing", "duplicates", "types", "beginner"],
  sum: "Find and fix the problems nearly every real table has.",
  steps: [
    "Real data is messy: repeated rows, empty cells, and the same thing spelled two ways. Fix these first, because every later answer depends on them.",
    "df.isna().sum() counts the empty cells in each column. pandas shows an empty cell as NaN.",
    "drop_duplicates() removes rows that are exactly the same.",
    "For an empty cell you have two honest choices: drop the row, or fill the cell with a sensible value and say that you did.",
    "Here the missing temperature is filled with the median, the middle value, because one odd number can't pull it far.",
  ],
  syn: [["df.isna().sum()", "Empty cells in each column."], ["df.drop_duplicates()", "Remove repeated rows."], ["df.dropna(subset=['temp'])", "Drop rows where temp is empty."], ["df['temp'].fillna(value)", "Fill empty cells."], ["df['day'].str.strip().str.title()", "Remove extra spaces, then write it Like This."]],
  code: String.raw`import io
import pandas as pd

data = """day,temp,iced
Mon,61,20
tue ,68,31
tue ,68,31
Wed,,48
Thu,82,63
"""
df = pd.read_csv(io.StringIO(data))
print("empty cells:")
print(df.isna().sum())

df = df.drop_duplicates()
df["day"] = df["day"].str.strip().str.title()
df["temp"] = df["temp"].fillna(df["temp"].median())

print()
print(df)`,
  task: "Start from the same messy table. Remove the repeated row, then drop the row with no temperature instead of filling it. Print how many rows are left.",
  solution: String.raw`import io
import pandas as pd

data = """day,temp,iced
Mon,61,20
tue ,68,31
tue ,68,31
Wed,,48
Thu,82,63
"""
df = pd.read_csv(io.StringIO(data))
df = df.drop_duplicates()
df = df.dropna(subset=["temp"])
print("rows left:", len(df))`,
  gotchas: ["These methods return a new table. df.drop_duplicates() on its own changes nothing; write df = df.drop_duplicates().", "An empty cell isn't zero. Filling missing sales with 0 says the shop sold nothing that day.", "mean() and sum() skip empty cells without telling you, so count them first."],
  docs: [["pandas: working with missing data", "https://pandas.pydata.org/docs/user_guide/missing_data.html"], ["pandas: working with text", "https://pandas.pydata.org/docs/user_guide/text.html"]],
  ref: [["data-cleaning", "Cleaning Messy Data"], ["missing-values", "Handling Missing Values"]],
},
{
  id: "filter-sort", lesson: 3, title: "Filter & Sort", tags: ["filter", "sort", "columns", "beginner"],
  sum: "Pull out the rows that answer a question, and add columns of your own.",
  steps: [
    "df['temp'] > 70 checks every row at once and gives a list of True and False.",
    "Put that inside df[ ] to keep only the rows that are True.",
    "Join two conditions with & (and) or | (or), with ( ) around each one.",
    "A new column is made from old ones, for the whole table at once. No loop needed.",
    "sort_values() puts the rows in order.",
  ],
  syn: [["df[df['temp'] > 70]", "Rows where temp is over 70."], ["df[(df['temp'] > 70) & (df['iced'] > 50)]", "Both must be true."], ["df['total'] = df['iced'] + df['hot']", "Add a column."], ["df.sort_values('total', ascending=False)", "Largest first."], ["df[['day', 'total']]", "Only these columns."]],
  code: String.raw`import pandas as pd

df = pd.DataFrame({
    "day":  ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    "temp": [61, 68, 75, 82, 79, 84, 66],
    "iced": [20, 31, 48, 63, 60, 88, 41],
    "hot":  [75, 66, 52, 41, 47, 58, 90],
})

df["total"] = df["iced"] + df["hot"]

print("Warm days:")
print(df[df["temp"] > 70])

print()
print("Busiest first:")
print(df.sort_values("total", ascending=False)[["day", "total"]].head(3))`,
  task: "Add a column called share: the part of each day's drinks that were iced (iced divided by total). Then show the days where more than half the drinks were iced.",
  solution: String.raw`import pandas as pd

df = pd.DataFrame({
    "day":  ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    "temp": [61, 68, 75, 82, 79, 84, 66],
    "iced": [20, 31, 48, 63, 60, 88, 41],
    "hot":  [75, 66, 52, 41, 47, 58, 90],
})
df["total"] = df["iced"] + df["hot"]
df["share"] = df["iced"] / df["total"]
print(df[df["share"] > 0.5][["day", "share"]].round(2))`,
  gotchas: ["Use & and | here, not the words and and or, and keep the ( ) around each condition. Leaving either out is an error.", "A filtered table keeps its old row numbers. Add .reset_index(drop=True) if you want them to start at 0 again."],
  docs: [["pandas: how to select part of a table", "https://pandas.pydata.org/docs/getting_started/intro_tutorials/03_subset_data.html"], ["pandas: how to make new columns", "https://pandas.pydata.org/docs/getting_started/intro_tutorials/05_add_columns.html"]],
  ref: [["pandas-essentials", "pandas Essentials"], ["eda", "Exploratory Data Analysis Checklist"]],
},
{
  id: "group-compare", lesson: 4, title: "Group & Compare", tags: ["groupby", "average", "count", "beginner"],
  sum: "Split a table into groups and compare them.",
  steps: [
    "Many questions sound like \"what's the average for each kind?\" groupby() answers them.",
    "It works in three steps: split the rows into groups, calculate one number for each group, and put the results in a small table.",
    "agg() calculates several numbers at once. Each one gets a name you choose.",
    "Always include the count. An average of 3 days tells you much less than an average of 300.",
  ],
  syn: [["df.groupby('kind')['sold'].mean()", "Average sold for each kind."], ["df.groupby('kind')['sold'].agg(['count', 'mean'])", "Several numbers at once."], ["df['kind'].value_counts()", "How many rows of each kind."]],
  code: String.raw`import pandas as pd

df = pd.DataFrame({
    "kind": ["weekday", "weekday", "weekday", "weekday", "weekday", "weekend", "weekend"],
    "day":  ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    "sold": [95, 97, 100, 104, 107, 146, 131],
})

summary = df.groupby("kind")["sold"].agg(days="count", average="mean", best="max")
print(summary)

gap = summary.loc["weekend", "average"] - summary.loc["weekday", "average"]
print(f"Weekend days sell {gap:.1f} more drinks on average.")`,
  task: "Three baristas timed some orders, in seconds: Ana 42, 38, 40; Ben 55, 47; Cam 39, 44, 43, 46. Make a table with one row per order, then print the number of orders and the average time for each person.",
  solution: String.raw`import pandas as pd

df = pd.DataFrame({
    "name":    ["Ana", "Ana", "Ana", "Ben", "Ben", "Cam", "Cam", "Cam", "Cam"],
    "seconds": [42, 38, 40, 55, 47, 39, 44, 43, 46],
})
print(df.groupby("name")["seconds"].agg(orders="count", average="mean"))`,
  gotchas: ["Rows with an empty group name are left out without a warning.", "A difference between two averages isn't proof of anything yet. Lesson 6 shows how to check."],
  docs: [["pandas: how to calculate summary statistics", "https://pandas.pydata.org/docs/getting_started/intro_tutorials/06_calculate_statistics.html"], ["pandas: group by", "https://pandas.pydata.org/docs/user_guide/groupby.html"]],
  ref: [["groupby", "GroupBy & Aggregation"]],
},
{
  id: "draw-chart", lesson: 5, title: "Draw a Chart", tags: ["matplotlib", "scatter", "bar", "line", "beginner"],
  sum: "Turn numbers into a picture that shows the pattern.",
  steps: [
    "Pick the chart from the question. Two numbers against each other: scatter plot. Comparing groups: bar chart. Change over time: line chart.",
    "matplotlib is the standard chart library. Its plotting part is imported as plt.",
    "Each plt line adds something to the same picture. plt.show() displays it.",
    "Label both axes, with units. Someone seeing only the picture should understand it.",
    "Let the title say what the chart shows, not just what's in it.",
  ],
  syn: [["import matplotlib.pyplot as plt", "Load the plotting tools."], ["plt.scatter(x, y)", "Dots."], ["plt.bar(names, values)", "Bars."], ["plt.plot(x, y)", "A line."], ["plt.xlabel('...')  plt.ylabel('...')", "Name the axes."], ["plt.title('...')", "Say what it shows."], ["plt.show()", "Display it."]],
  code: String.raw`import matplotlib.pyplot as plt

temp = [61, 68, 75, 82, 79, 84, 66, 71, 88, 58]
iced = [20, 31, 48, 63, 60, 88, 41, 39, 92, 17]

plt.figure(figsize=(6, 4))
plt.scatter(temp, iced)
plt.xlabel("Temperature (°F)")
plt.ylabel("Iced drinks sold")
plt.title("Warmer days sell more iced drinks")
plt.show()

print("days plotted:", len(temp))`,
  figure: "Scatter plot of ten days. Iced drinks sold rise from about 17 at 58 degrees to about 92 at 88 degrees.",
  task: "Draw a bar chart of the average drinks sold on weekdays (100.6) and weekend days (138.5). Label the vertical axis and give it a title.",
  solution: String.raw`import matplotlib.pyplot as plt

plt.figure(figsize=(5, 4))
plt.bar(["Weekday", "Weekend"], [100.6, 138.5])
plt.ylabel("Average drinks sold per day")
plt.title("Weekend days are busier")
plt.show()`,
  gotchas: ["Start bar charts at zero. Cutting off the bottom makes a small difference look huge.", "Put labels and the title before plt.show(). After it, they'd go on a new, empty picture."],
  docs: [["matplotlib: quick start guide", "https://matplotlib.org/stable/users/explain/quick_start.html"], ["matplotlib: plot types", "https://matplotlib.org/stable/plot_types/index.html"]],
  ref: [["viz-choosing", "Choosing the Right Chart"], ["plotting", "Plotting Essentials"]],
},
{
  id: "real-difference", lesson: 6, title: "Is the Difference Real?", tags: ["statistics", "chance", "permutation test", "p-value", "beginner"],
  sum: "Check whether luck alone could explain what you found.",
  steps: [
    "The shop tried a new sign for 8 days and sold more. But sales go up and down anyway, so it might just be luck.",
    "Here's the test: if the sign did nothing, the labels \"sign\" and \"no sign\" don't matter. So shuffle all the days, deal them into two groups at random, and measure the difference again.",
    "Do that 10,000 times and count how often a random shuffle gives a difference at least as big as the real one.",
    "That fraction is called the p-value. Small, often below 0.05, means luck is a poor explanation. It's a habit, not a law of nature.",
    "It still doesn't prove the sign was the cause. Maybe those days were also warmer.",
  ],
  syn: [["rng = np.random.default_rng(0)", "A random number source. The 0 makes the results repeatable."], ["rng.shuffle(values)", "Mix the values, in place."], ["values[:8]  values[8:]", "The first 8, and the rest."], ["abs(x)", "Ignore the sign, so a difference in either direction counts."]],
  code: String.raw`import numpy as np

no_sign = np.array([96, 104, 99, 91, 107, 98, 101, 95])
sign    = np.array([108, 103, 112, 99, 115, 106, 104, 110])
real = sign.mean() - no_sign.mean()
print(f"real difference: {real:.2f} drinks a day")

rng = np.random.default_rng(0)
everything = np.concatenate([no_sign, sign])
tries, as_big = 10_000, 0
for _ in range(tries):
    rng.shuffle(everything)
    fake = everything[8:].mean() - everything[:8].mean()
    if abs(fake) >= abs(real):
        as_big += 1

print(f"luck alone did this well in {as_big / tries:.1%} of tries")`,
  task: "The shop also tried new music. Quiet days sold 100, 96, 105, 99, 102, 94 and music days sold 103, 97, 101, 106, 95, 104. Run the same test. Would you say the music worked?",
  solution: String.raw`import numpy as np

quiet = np.array([100, 96, 105, 99, 102, 94])
music = np.array([103, 97, 101, 106, 95, 104])
real = music.mean() - quiet.mean()

rng = np.random.default_rng(0)
everything = np.concatenate([quiet, music])
tries, as_big = 10_000, 0
for _ in range(tries):
    rng.shuffle(everything)
    fake = everything[6:].mean() - everything[:6].mean()
    if abs(fake) >= abs(real):
        as_big += 1

print(f"real difference: {real:.2f} drinks a day")
print(f"luck alone did this well in {as_big / tries:.0%} of tries")
print("Luck explains this easily, so there's no good evidence the music worked.")`,
  gotchas: ["A p-value isn't the chance that you're wrong. It's how often luck alone would give a result at least this big.", "No clear difference doesn't mean no difference. With only a few days, a small effect is easy to miss.", "Test twenty things and about one will look real by luck. Decide what you're testing before you look."],
  docs: [["scipy: permutation tests", "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.permutation_test.html"], ["American Statistical Association statement on p-values", "https://www.tandfonline.com/doi/full/10.1080/00031305.2016.1154108"]],
  ref: [["hypothesis-tests", "Hypothesis Tests"], ["confidence-intervals", "Confidence Intervals & the Bootstrap"], ["causal-basics", "Correlation vs Causation"]],
},
{
  id: "first-model", lesson: 7, title: "Your First Prediction", tags: ["machine learning", "scikit-learn", "regression", "train test split", "beginner"],
  sum: "Teach a model from past days, then test it on days it hasn't seen.",
  steps: [
    "A model finds a pattern in examples so it can guess new ones. Linear regression, used here, fits a straight line.",
    "X is what you know (temperature). y is what you want to guess (iced drinks).",
    "Split the data first. The model learns from the training part, and you test it on the part it never saw. Testing on the days it learned from would only show how well it remembers.",
    "fit() learns. predict() guesses.",
    "Compare it with a simple guess, such as always saying the average. A model that can't beat that isn't useful.",
  ],
  syn: [["train_test_split(X, y, random_state=0)", "Hold back a quarter of the rows for testing."], ["model = LinearRegression()", "Choose a model."], ["model.fit(X_train, y_train)", "Learn from the training rows."], ["model.predict(X_test)", "Guess for new rows."], ["mean_absolute_error(y_test, guess)", "How far off the guesses are, on average."]],
  code: String.raw`import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split

# 60 made-up days: about 2.4 more iced drinks per degree, plus random ups and downs
rng = np.random.default_rng(1)
temp = rng.uniform(55, 90, 60)
iced = 2.4 * temp - 125 + rng.normal(0, 8, 60)

X = temp.reshape(-1, 1)          # scikit-learn wants a table, even with one column
X_train, X_test, y_train, y_test = train_test_split(X, iced, random_state=0)

model = LinearRegression()
model.fit(X_train, y_train)

model_error = mean_absolute_error(y_test, model.predict(X_test))
simple_error = mean_absolute_error(y_test, np.full(len(y_test), y_train.mean()))
print(f"model is off by {model_error:.1f} drinks on average")
print(f"always guessing the average is off by {simple_error:.1f}")
print(f"at 80 degrees, expect about {model.predict([[80]])[0]:.0f} iced drinks")`,
  task: "Hot drinks go the other way. Make 60 days with hot = 170 - 1.5 * temp plus random ups and downs, train a model on them, and print how far off it is on the test days.",
  solution: String.raw`import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(2)
temp = rng.uniform(55, 90, 60)
hot = 170 - 1.5 * temp + rng.normal(0, 8, 60)

X = temp.reshape(-1, 1)
X_train, X_test, y_train, y_test = train_test_split(X, hot, random_state=0)
model = LinearRegression().fit(X_train, y_train)
error = mean_absolute_error(y_test, model.predict(X_test))
print(f"off by {error:.1f} drinks on average")
print(f"each extra degree changes sales by {model.coef_[0]:.1f}")`,
  gotchas: ["Don't trust predictions far outside your data. This model never saw a day below 55 degrees, and at 40 it would predict fewer than zero drinks.", "A great score that seems too good usually is. Check that the answer didn't sneak into X.", "The model finds what goes together, not what causes what."],
  docs: [["scikit-learn: getting started", "https://scikit-learn.org/stable/getting_started.html"], ["scikit-learn: common pitfalls", "https://scikit-learn.org/stable/common_pitfalls.html"]],
  ref: [["linear-regression", "Linear Regression"], ["split-cv", "Train/Test Split & Cross-Validation"], ["regression-metrics", "Regression Metrics"]],
},
{
  id: "ds-project", lesson: 8, title: "Project: Coffee Shop Report", tags: ["project", "pandas", "chart", "report", "beginner"],
  sum: "Use everything so far to answer one question from start to finish.",
  steps: [
    "Start with a question: do warm days (70 degrees or more) sell more iced drinks?",
    "Load the table and clean it: one day is entered twice, and one has no temperature.",
    "Add a column that says warm or cool, then group and compare. Include how many days are in each group.",
    "Draw one chart that answers the question.",
    "Finish with a sentence anyone could understand, including what you did to the data.",
  ],
  syn: [["np.where(test, a, b)", "a where the test is true, b everywhere else."], ["len(df)", "How many rows."]],
  code: String.raw`import io
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

data = """date,temp,iced
2026-06-01,61,20
2026-06-02,68,31
2026-06-03,75,48
2026-06-04,82,63
2026-06-04,82,63
2026-06-05,79,60
2026-06-06,84,88
2026-06-07,66,41
2026-06-08,,44
2026-06-09,71,39
2026-06-10,58,17
"""
# 1. Load and clean
df = pd.read_csv(io.StringIO(data))
before = len(df)
df = df.drop_duplicates().dropna(subset=["temp"])
print(f"kept {len(df)} of {before} rows")

# 2. Group and compare
df["weather"] = np.where(df["temp"] >= 70, "warm", "cool")
summary = df.groupby("weather")["iced"].agg(days="count", average="mean")
print(summary)

# 3. One chart
plt.figure(figsize=(5, 4))
plt.bar(summary.index, summary["average"])
plt.ylabel("Average iced drinks per day")
plt.title("Warm days sell more iced drinks")
plt.show()

# 4. The answer
warm, cool = summary.loc["warm", "average"], summary.loc["cool", "average"]
print(f"Warm days sold about {warm:.0f} iced drinks and cool days about {cool:.0f},")
print("based on only 9 days, so check again with more data.")`,
  figure: "Bar chart. Cool days average about 27 iced drinks and warm days about 60.",
  task: "Do the same with a table of your own: something you track, or a free dataset. Ask one question, clean the data, compare two groups, draw one chart, and write one sentence. The solution shows the check from lesson 6 added to this report.",
  solution: String.raw`import numpy as np

warm = np.array([48, 63, 60, 88, 39])
cool = np.array([20, 31, 41, 17])
real = warm.mean() - cool.mean()

rng = np.random.default_rng(0)
everything = np.concatenate([warm, cool])
tries, as_big = 10_000, 0
for _ in range(tries):
    rng.shuffle(everything)
    if abs(everything[:5].mean() - everything[5:].mean()) >= abs(real):
        as_big += 1
print(f"difference: {real:.0f} iced drinks a day")
print(f"luck alone did this well in {as_big / tries:.1%} of tries")`,
  gotchas: ["Say what you removed or filled in. A reader can't judge the answer without it.", "Choose your groups before you look at the results. Moving the cutoff until the difference looks good is fooling yourself."],
  docs: [["Free datasets on Kaggle", "https://www.kaggle.com/datasets"], ["scikit-learn: built-in datasets", "https://scikit-learn.org/stable/datasets.html"]],
  ref: [["eda", "Exploratory Data Analysis Checklist"], ["groupby", "GroupBy & Aggregation"], ["viz-choosing", "Choosing the Right Chart"]],
});
