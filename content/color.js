// Color & Accessibility: choosing palettes, and making figures readable with color vision deficiency.
// The CVD simulation in these examples uses the Machado et al. (2009) matrices at full severity,
// checked to match the colorspacious implementation exactly. Color differences use OKLab distance ×100.

ENTRIES.push(
{
  id: "color-palette-types",
  title: "Color Palettes: Categorical, Sequential, Diverging",
  category: "Color & Accessibility",
  tags: ["color", "palette", "categorical", "qualitative", "sequential", "diverging", "colormap"],
  summary: "Pick the palette by the job color is doing. Categorical palettes give groups distinct hues; sequential palettes show magnitude from light to dark in one hue; diverging palettes show distance from a meaningful midpoint in two directions.",
  when: [
    "Categorical (qualitative): unordered groups such as regions, products or model names.",
    "Sequential: ordered magnitudes such as counts, rates or probabilities, where low to high is the only direction.",
    "Diverging: values with a meaningful center, such as correlations around 0, change vs last year, or residuals.",
  ],
  params: [
    ["Categorical: few colors", "Keep it to 3–4 when every pair must be told apart (scatter, maps); up to ~8 for lines or bars where labels help. Beyond that, group into 'Other' or use small multiples."],
    ["Sequential: one hue, light → dark", "Lightness carries the order. Light = low (on a light background)."],
    ["Diverging: two hues + neutral middle", "Gray or white at the center value; equal steps on both sides. Set vmin/vmax symmetric around the center."],
    ["Fixed assignment", "A category keeps its color across every chart in a report. Never reassign colors when a filter changes."],
    ["Reserve meaning colors", "Red/green for bad/good, brand colors, status colors: use them only for that meaning, not as 'series 4'."],
  ],
  pros: ["Matching the palette type to the data makes charts readable at a glance."],
  cons: ["No single palette fits every chart. You'll usually need one of each type."],
  gotchas: [
    "Using a categorical palette for ordered data (or a rainbow for magnitude) hides the order.",
    "A diverging palette on data with no natural center invents one. Use sequential instead.",
    "Check every palette for colorblind safety (see the next entries) before you standardize on it.",
  ],
  images: [["assets/figures/color-palette-types.webp", "Three panels: a categorical bar chart with three distinct hues, a sequential blue heatmap from light to dark, and a diverging blue-gray-red heatmap of change centered on zero, each with its palette swatch above."]],
  code: `import numpy as np
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap, TwoSlopeNorm

INK, INK_2 = "#191919", "#666666"
plt.rcParams.update({"font.size": 10, "axes.titlesize": 12, "axes.titleweight": "semibold", "axes.titlelocation": "left",
    "axes.spines.top": False, "axes.spines.right": False, "xtick.color": INK_2, "ytick.color": INK_2,
    "axes.labelcolor": INK_2, "savefig.dpi": 200, "savefig.bbox": "tight"})

CATEGORICAL = ["#0072B2", "#E69F00", "#009E73"]                    # Okabe-Ito blue, orange, green
SEQUENTIAL = LinearSegmentedColormap.from_list("blues", ["#eef5fd", "#84b9f3", "#2370cd", "#0e3d7e"])
DIVERGING = LinearSegmentedColormap.from_list("blue_gray_red", ["#1b64be", "#84b9f3", "#ececec", "#f19b9b", "#c0392b"])

rng = np.random.default_rng(1)
fig = plt.figure(figsize=(14, 5.6))
gs = fig.add_gridspec(2, 3, height_ratios=[0.12, 1], hspace=0.28, wspace=0.28)

# Swatches
for col, (title, colors) in enumerate([
        ("Categorical: groups", CATEGORICAL),
        ("Sequential: magnitude", [SEQUENTIAL(x) for x in np.linspace(0, 1, 7)]),
        ("Diverging: above / below a center", [DIVERGING(x) for x in np.linspace(0, 1, 7)])]):
    ax = fig.add_subplot(gs[0, col])
    for i, c in enumerate(colors):
        ax.add_patch(plt.Rectangle((i, 0), 0.94, 1, color=c))
    ax.set_xlim(0, len(colors)); ax.set_ylim(0, 1); ax.axis("off")
    ax.set_title(title, loc="left")

# Categorical example: groups
ax = fig.add_subplot(gs[1, 0])
regions, vals = ["North", "South", "West"], [42, 35, 51]
ax.bar(regions, vals, color=CATEGORICAL, width=0.6)
ax.set_ylabel("Orders (k)"); ax.set_axisbelow(True); ax.grid(axis="y", color="#e7e7e7")

# Sequential example: counts by weekday × hour
ax = fig.add_subplot(gs[1, 1])
counts = rng.gamma(2, 1, (7, 12)) * np.linspace(0.3, 2, 12)
im = ax.imshow(counts, cmap=SEQUENTIAL, aspect="auto")
ax.set_yticks(range(7), ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])
ax.set_xticks(range(0, 12, 3), [f"{h:02d}:00" for h in range(0, 24, 6)]); ax.set_xlabel("Time of day")
fig.colorbar(im, ax=ax, shrink=0.8, label="Visits")

# Diverging example: change vs last year, centered at 0
ax = fig.add_subplot(gs[1, 2])
change = rng.normal(0, 6, (6, 8)) + np.linspace(-8, 8, 8)
im = ax.imshow(change, cmap=DIVERGING, norm=TwoSlopeNorm(vcenter=0, vmin=-20, vmax=20), aspect="auto")
ax.set_yticks(range(6), [f"Store {i}" for i in range(1, 7)])
ax.set_xticks(range(8), ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"])
fig.colorbar(im, ax=ax, shrink=0.8, label="% change vs last year")

fig.text(0.995, 0.005, "Simulated data", ha="right", fontsize=8, color=INK_2)
plt.show()`,
  docs: [["matplotlib: Choosing colormaps", "https://matplotlib.org/stable/users/explain/colors/colormaps.html"],
         ["ColorBrewer (sequential, diverging, qualitative schemes)", "https://colorbrewer2.org/"],
         ["Fundamentals of Data Visualization: Color scales", "https://clauswilke.com/dataviz/color-basics.html"]],
},
{
  id: "colorblind-palettes",
  title: "Colorblind-Friendly Palettes",
  category: "Color & Accessibility",
  tags: ["colorblind", "color vision deficiency", "CVD", "Okabe-Ito", "Paul Tol", "deuteranopia", "protanopia", "tritanopia", "accessibility"],
  summary: "Red-green color vision deficiency affects about 1 in 12 men and 1 in 200 women of Northern European ancestry, so a typical audience includes people who can't tell some of your colors apart. Simulate it, measure it, and pick palettes that survive it, like Okabe-Ito.",
  when: [
    "Every chart that uses color to tell groups apart.",
    "Before adopting a palette as a team or report standard.",
  ],
  params: [
    ["Deuteranopia / protanopia", "Red-green types (missing green or red cones): the most common. Reds, greens, oranges and browns collapse together."],
    ["Tritanopia", "Blue-yellow type: rare. Blues and greens, and yellows and pinks, can collapse."],
    ["Okabe-Ito", "#E69F00 #56B4E9 #009E73 #F0E442 #0072B2 #D55E00 #CC79A7 #000000. Designed for color vision deficiency; the strongest of the palettes compared below."],
    ["Paul Tol palettes", "Several schemes (bright, vibrant, muted) designed to be colorblind-safe; check pairs for your chart type."],
    ["Built-in options", "sns.color_palette('colorblind') in seaborn; plt.style.use('tableau-colorblind10') in matplotlib. Measure them too."],
    ["Minimum ΔE", "Smallest OKLab distance (×100) between any two colors, under each simulated vision type. Rule of thumb used on this site: ≥ 8 comfortable; 6–8 only with labels or markers; < 6 too close."],
  ],
  pros: ["Simulation turns 'is this colorblind-safe?' from a guess into a number you can check in seconds."],
  cons: ["Simulations model full-strength deficiency; milder forms (anomalous trichromacy) are more common and less severe, so a palette that passes is safe for them too."],
  gotchas: [
    "matplotlib's default (tab10) puts red and green in the first four colors. Under deuteranopia they're nearly identical in the measurement below.",
    "Even good palettes have close pairs. The more colors you use, the worse the closest pair gets, so use fewer colors and add direct labels.",
    "Red = bad, green = good is the most common colorblind failure in dashboards. Use blue/orange, or add icons and text.",
  ],
  images: [["assets/figures/colorblind-palettes.webp", "A grid of six color palettes shown as swatch strips under normal vision and simulated deuteranopia, protanopia and tritanopia, each labeled with its smallest color difference; matplotlib's tab10 and a red-amber-green palette collapse under red-green deficiency while Okabe-Ito stays distinct."]],
  code: `import numpy as np
import matplotlib.pyplot as plt

# ── Color vision deficiency simulation (Machado et al. 2009, full severity) + OKLab color difference ──
CVD = {
    "deuteranopia": [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
    "protanopia":   [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    "tritanopia":   [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
}
def hex_to_rgb(h): return np.array([int(h.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def to_linear(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def to_srgb(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - 0.055)
def simulate(rgb, kind):
    return np.asarray(rgb) if kind == "normal" else to_srgb(to_linear(np.asarray(rgb)) @ np.array(CVD[kind]).T)
def oklab(rgb):
    lms = to_linear(np.asarray(rgb)) @ np.array([[0.4122214708, 0.5363325363, 0.0514459929],
                                                 [0.2119034982, 0.6806995451, 0.1073969566],
                                                 [0.0883024619, 0.2817188376, 0.6299787005]]).T
    return np.cbrt(lms) @ np.array([[0.2104542553, 0.7936177850, -0.0040720468],
                                    [1.9779984951, -2.4285922050, 0.4505937099],
                                    [0.0259040371, 0.7827717662, -0.8086757660]]).T
def min_delta_e(hexes, kind="normal"):
    """Smallest OKLab ΔE (×100) between any two colors as seen with this vision type, and which pair."""
    lab = oklab(simulate(np.array([hex_to_rgb(h) for h in hexes]), kind)) * 100
    d = np.linalg.norm(lab[:, None] - lab[None], axis=-1)
    i, j = np.triu_indices(len(hexes), 1)
    k = d[i, j].argmin()
    return float(d[i, j][k]), (hexes[i[k]], hexes[j[k]])

# ── Compare palettes ──
import seaborn as sns
palettes = {
    "matplotlib default (tab10, first 6)": ["#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd", "#8c564b"],
    "Red / amber / green ('traffic light')": ["#d62728", "#ffbf00", "#2ca02c"],
    "seaborn 'colorblind' (first 6)": sns.color_palette("colorblind", 6).as_hex(),
    "Paul Tol 'bright'": ["#4477AA", "#EE6677", "#228833", "#CCBB44", "#66CCEE", "#AA3377", "#BBBBBB"],
    "Okabe-Ito (7 colors)": ["#E69F00", "#56B4E9", "#009E73", "#F0E442", "#0072B2", "#D55E00", "#CC79A7"],
    "Okabe-Ito (blue, orange, green)": ["#0072B2", "#E69F00", "#009E73"],
}
vision = ["normal", "deuteranopia", "protanopia", "tritanopia"]

print(f"{'palette':40s}" + "".join(f"{v:>14s}" for v in vision))
for name, pal in palettes.items():
    print(f"{name:40s}" + "".join(f"{min_delta_e(pal, v)[0]:14.1f}" for v in vision))

fig, axes = plt.subplots(len(palettes), len(vision), figsize=(14, 7.2))
for r, (name, pal) in enumerate(palettes.items()):
    for c, kind in enumerate(vision):
        ax = axes[r, c]
        rgb = simulate(np.array([hex_to_rgb(h) for h in pal]), kind)
        for i, col in enumerate(rgb):
            ax.add_patch(plt.Rectangle((i, 0), 0.92, 1, color=np.clip(col, 0, 1)))
        ax.set_xlim(0, 9.2); ax.set_ylim(0, 1); ax.axis("off")
        de = min_delta_e(pal, kind)[0]
        verdict = "ok" if de >= 8 else ("needs labels" if de >= 6 else "too close")
        ax.text(9.2, 0.5, f"{de:.1f}\\n{verdict}", ha="right", va="center", fontsize=9,
                color="#191919" if de >= 8 else "#b42318", fontweight="normal" if de >= 8 else "bold")
        if r == 0:
            ax.set_title(kind.capitalize(), loc="left", fontsize=12, fontweight="semibold", pad=26)
        if c == 0:
            ax.text(0, 1.12, name, transform=ax.transData, fontsize=10, color="#191919")
fig.suptitle("Smallest color difference (OKLab ΔE×100) in each palette, by vision type",
             x=0.01, ha="left", fontsize=13, fontweight="semibold")
fig.text(0.995, 0.005, "Simulation: Machado et al. (2009), full severity. Rule of thumb: ≥ 8 ok, 6–8 needs labels, < 6 too close.",
         ha="right", fontsize=8, color="#666666")
fig.tight_layout(h_pad=2.2)
plt.show()`,
  docs: [["MedlinePlus Genetics: Color vision deficiency (prevalence)", "https://medlineplus.gov/genetics/condition/color-vision-deficiency/"],
         ["Okabe–Ito palette with hex values (Siegal Lab, NYU)", "https://siegal.bio.nyu.edu/color-palette/"],
         ["Paul Tol: Colour schemes", "https://sronpersonalpages.nl/~pault/"],
         ["Machado et al. (2009): physiologically-based CVD simulation", "https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html"]],
},
{
  id: "colormaps",
  title: "Colormaps: Why Not Jet (viridis, cividis)",
  category: "Color & Accessibility",
  tags: ["colormap", "jet", "rainbow", "viridis", "cividis", "perceptually uniform", "heatmap", "grayscale"],
  summary: "Rainbow colormaps like jet change lightness unevenly, so they invent sharp boundaries in smooth data, and they fail for colorblind readers and in grayscale. Perceptually uniform colormaps like viridis and cividis rise steadily in lightness, so equal data steps look like equal color steps.",
  when: [
    "Any continuous color scale: heatmaps, images, maps, scatter colored by a number.",
    "cividis when the audience may include colorblind readers and you need maximum consistency.",
  ],
  params: [
    ["viridis / magma / inferno / plasma", "matplotlib's perceptually uniform sequential maps; viridis is the default."],
    ["cividis", "Built to look nearly the same to readers with and without red-green deficiency."],
    ["Single-hue ramps (Blues, Greys)", "Simplest and safest for one-direction magnitude."],
    ["RdBu / BrBG / vlag", "Diverging maps with a neutral center; set vcenter or symmetric vmin/vmax."],
    ["Lightness (L)", "Plot the colormap's lightness: it should rise (or fall) steadily, with no bumps or plateaus."],
  ],
  pros: ["Accurate reading of values, survives grayscale printing and color vision deficiency."],
  cons: ["Less 'vivid' than rainbows. That's the point: the data, not the colormap, should create the contrast."],
  gotchas: [
    "jet's bright yellow and cyan bands look like features in the data even where the data is smooth.",
    "If you must show cyclic data (angles, time of day), use a cyclic map such as twilight, not a rainbow.",
  ],
  images: [["assets/figures/colormaps.webp", "Left: colormap strips for jet, viridis, cividis and Blues under normal vision, simulated deuteranopia and grayscale; jet becomes confusing and non-monotonic while viridis and cividis stay ordered. Right: lightness curves showing jet rising and falling while viridis and cividis rise steadily."]],
  code: `import numpy as np
import matplotlib.pyplot as plt
from matplotlib import colormaps

DEUT = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]]
def to_linear(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def to_srgb(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - 0.055)
def deuteranopia(rgb): return to_srgb(to_linear(rgb) @ np.array(DEUT).T)
def oklab_lightness(rgb):
    lms = to_linear(rgb) @ np.array([[0.4122214708, 0.5363325363, 0.0514459929],
                                     [0.2119034982, 0.6806995451, 0.1073969566],
                                     [0.0883024619, 0.2817188376, 0.6299787005]]).T
    return np.cbrt(lms) @ np.array([0.2104542553, 0.7936177850, -0.0040720468])
def grayscale(rgb):
    L = oklab_lightness(rgb)[:, None]
    return np.repeat(L, 3, axis=1) ** 1.1            # rough lightness-preserving gray for display

names = ["jet", "viridis", "cividis", "Blues"]
x = np.linspace(0, 1, 256)
views = [("Normal", lambda c: c), ("Deuteranopia", deuteranopia), ("Grayscale", grayscale)]

fig = plt.figure(figsize=(14.5, 5.4))
gs = fig.add_gridspec(len(names), 4, width_ratios=[1, 1, 1, 1.3], hspace=0.6, wspace=0.12)
fig.subplots_adjust(right=0.97)
for r, name in enumerate(names):
    rgb = colormaps[name](x)[:, :3]
    for c, (label, fn) in enumerate(views):
        ax = fig.add_subplot(gs[r, c])
        ax.imshow(np.clip(fn(rgb), 0, 1)[None], aspect="auto")
        ax.set_xticks([]); ax.set_yticks([])
        for s in ax.spines.values(): s.set_visible(False)
        if r == 0: ax.set_title(label, loc="left", fontsize=12, fontweight="semibold")
        if c == 0: ax.set_ylabel(name, rotation=0, ha="right", va="center", fontsize=11)

ax = fig.add_subplot(gs[:, 3])
pos = ax.get_position(); ax.set_position([pos.x0 + 0.05, pos.y0, pos.width - 0.05, pos.height])   # room for the y-axis
colors = {"jet": "#b5b5b5", "viridis": "#0072B2", "cividis": "#E69F00", "Blues": "#009E73"}
nudge = {"viridis": -7, "cividis": 7}                 # viridis and cividis end at almost the same lightness
for name in names:
    L = oklab_lightness(colormaps[name](x)[:, :3])
    ax.plot(x, L, lw=2.2, color=colors[name])
    ax.annotate(name, (1, L[-1]), xytext=(6, nudge.get(name, 0)), textcoords="offset points", va="center", color="#191919")
ax.set(xlabel="Position in colormap", ylabel="OKLab lightness", xlim=(0, 1.15))
ax.set_title("Lightness should change steadily", loc="left", fontsize=12, fontweight="semibold")
ax.spines[["top", "right"]].set_visible(False)
ax.grid(color="#e7e7e7"); ax.set_axisbelow(True)
fig.suptitle("jet invents bands and breaks under color vision deficiency; viridis and cividis stay ordered",
             x=0.01, ha="left", fontsize=13, fontweight="semibold")
plt.show()`,
  docs: [["matplotlib: Choosing colormaps", "https://matplotlib.org/stable/users/explain/colors/colormaps.html"],
         ["Nuñez et al. (2018): cividis, a colormap optimized for color vision deficiency", "https://pmc.ncbi.nlm.nih.gov/articles/PMC6070163"],
         ["Crameri: Scientific colour maps", "https://www.fabiocrameri.ch/colourmaps/"]],
},
{
  id: "color-redundancy",
  title: "Don't Rely on Color Alone",
  category: "Color & Accessibility",
  tags: ["redundant encoding", "direct labels", "markers", "line styles", "accessibility", "WCAG", "print"],
  summary: "Even a good palette can fail: a reader may be colorblind, the slide may be projected washed-out, or the report printed in grayscale. Carry the same information in a second channel too: direct labels, marker shapes, line styles, or position.",
  when: ["Every chart that distinguishes groups by color. Especially dashboards, slides and printed reports."],
  params: [
    ["Direct labels", "Name each series at its end or on the bar. The single most effective fix."],
    ["Markers", "Different shapes per group (o, s, ^, D) for scatter and line charts."],
    ["Line styles", "solid, dashed, dotted. Limit to 3."],
    ["Patterns / hatching", "For bars or areas that must be told apart in print (hatch='//')."],
    ["Text contrast", "Text needs 4.5:1 contrast with its background (WCAG AA); lines and marks about 3:1."],
  ],
  pros: ["Works for everyone, in every medium, with any palette."],
  cons: ["Takes a few more lines of code."],
  gotchas: [
    "A legend in color only doesn't fix anything. The legend has the same problem as the chart.",
    "Status colors (red/amber/green) need an icon or word next to them, every time.",
  ],
  images: [["assets/figures/color-redundancy.webp", "Four panels: a red-and-green line chart with a legend as seen with normal vision and with simulated deuteranopia, where the lines become indistinguishable; then the same data with blue and orange, distinct line styles, markers and direct labels, which stays readable under deuteranopia."]],
  code: `import numpy as np
import matplotlib.pyplot as plt

DEUT = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]]
def hex_to_rgb(h): return np.array([int(h.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def to_linear(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def to_srgb(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - 0.055)
def as_deuteranope(hex_color): return tuple(to_srgb(to_linear(hex_to_rgb(hex_color)) @ np.array(DEUT).T))

INK, INK_2, GRID = "#191919", "#666666", "#e7e7e7"
plt.rcParams.update({"font.size": 10, "axes.titlesize": 11, "axes.titleweight": "semibold", "axes.titlelocation": "left",
    "axes.spines.top": False, "axes.spines.right": False, "axes.edgecolor": "#c2c2c2", "xtick.color": INK_2,
    "ytick.color": INK_2, "axes.labelcolor": INK_2, "axes.axisbelow": True, "savefig.dpi": 200, "savefig.bbox": "tight"})

rng = np.random.default_rng(2)
months = np.arange(1, 13)
plan_a = 50 + 2.0 * months + rng.normal(0, 2, 12)
plan_b = 52 + 1.6 * months + rng.normal(0, 2, 12)

def color_only(ax, colors, title):
    ax.plot(months, plan_a, color=colors[0], lw=2, label="Plan A")
    ax.plot(months, plan_b, color=colors[1], lw=2, label="Plan B")
    ax.legend(frameon=False, loc="upper left"); ax.set_title(title); ax.grid(axis="y", color=GRID)

def redundant(ax, colors, title):
    for y, c, ls, m, name in [(plan_a, colors[0], "-", "o", "Plan A"), (plan_b, colors[1], "--", "s", "Plan B")]:
        ax.plot(months, y, color=c, lw=2, ls=ls, marker=m, markersize=5, markevery=2)
        ax.annotate(name, (months[-1], y[-1]), xytext=(6, 0), textcoords="offset points", va="center", color=INK)
    ax.set_xlim(0.5, 13.8); ax.set_title(title); ax.grid(axis="y", color=GRID)

RED_GREEN = ["#d62728", "#2ca02c"]
BLUE_ORANGE = ["#0072B2", "#E69F00"]
fig, ax = plt.subplots(2, 2, figsize=(12, 7.5), sharey=True)
color_only(ax[0, 0], RED_GREEN, "Before: red vs green, legend only (normal vision)")
color_only(ax[0, 1], [as_deuteranope(c) for c in RED_GREEN], "Before, as seen with deuteranopia")
redundant(ax[1, 0], BLUE_ORANGE, "After: blue/orange + line style + markers + labels")
redundant(ax[1, 1], [as_deuteranope(c) for c in BLUE_ORANGE], "After, as seen with deuteranopia")
for a in ax[1]: a.set_xlabel("Month")
for a in ax[:, 0]: a.set_ylabel("Active users (k)")
fig.suptitle("Encode groups twice: color plus labels, markers or line styles", x=0.01, ha="left",
             fontsize=13, fontweight="semibold")
fig.text(0.995, 0.005, "Simulated data", ha="right", fontsize=8, color=INK_2)
fig.tight_layout()
plt.show()`,
  docs: [["W3C: Use of color (WCAG 2.2, Understanding 1.4.1)", "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html"],
         ["W3C: Non-text contrast (WCAG 2.2, Understanding 1.4.11)", "https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html"]],
},
);
