// Simulation, Markov models and optimization, plus association rules.
// Same fields as every other entry; diagrams, tables and captions are in visuals.js.
(function () {
const R = String.raw;
window.ENTRIES.push(
// ───────────────────────── Simulation & Markov Models ─────────────────────────
{
  id: "monte-carlo",
  title: "Monte Carlo Simulation",
  category: "Simulation & Markov Models",
  tags: ["Monte Carlo", "simulation", "risk", "uncertainty", "variance reduction", "importance sampling", "integration"],
  summary: "Replace a hard calculation with many random trials. Draw the uncertain inputs, compute the result, repeat thousands of times, and read the answer off the pile of outcomes.",
  when: ["Several uncertain inputs combine: project dates, budgets, demand, reliability.", "The formula is too hard, but one trial is easy to simulate.", "You need the whole range of outcomes, not only the average."],
  params: [["Input distributions", "The most important choice. The output is only as good as these."], ["N (trials)", "Error shrinks with √N. 10,000 is a common start; rare events need far more."], ["Dependence", "Inputs that move together must be drawn together."], ["Variance reduction", "Antithetic pairs, control variates, importance sampling: same accuracy from fewer trials."]],
  pros: ["Works for almost any model you can code.", "Comes with its own error estimate.", "The error doesn't depend on the number of inputs."],
  cons: ["Slow to converge: 10 times the accuracy costs 100 times the trials.", "Precise-looking output can hide guessed inputs."],
  gotchas: ["Plugging in averages isn't the same as averaging the results. When paths meet, the average finish is later than the plan made of averages.", "Treating linked inputs as independent makes the risk look too small.", "More trials reduce simulation error, never the error in your assumptions. Vary those as well.", "Report the simulation's standard error, or people will read noise as signal."],
  basics: [
    "Think of rolling dice to learn the odds in place of working them out. One trial is one possible future; ten thousand trials are a picture of all of them, with likely ones showing up often.",
    "Rare events are the weak spot. If something happens once in 30,000 trials, you'll see a handful at best. Importance sampling draws from a distribution where the event is common and then weights each trial to undo the distortion.",
  ],
  math: [
    R`$$ \hat\mu = \frac1N\sum_{i=1}^{N}f(x_i), \quad x_i\sim p \qquad \text{se} = \frac{s}{\sqrt N} $$`,
    R`$s$ is the standard deviation of the simulated results.`,
    "## By hand: how many trials?",
    R`A pilot run gives $s = 12$ days. For a 95% margin of half a day you need $N = (1.96\times12/0.5)^2 = 2{,}213$ trials.`,
    "## Importance sampling",
    R`$$ \mathbb E_p[f(x)] = \mathbb E_q\!\left[f(x)\,\frac{p(x)}{q(x)}\right] $$`,
    R`To estimate $P(Z>4) = 3.17\times10^{-5}$ directly, a million trials give about 32 hits, for a relative error of $1/\sqrt{32} = 18\%$. Drawing from a normal centered at 4 makes about half of the draws count.`,
  ],
  run: [["QuantEcon: Monte Carlo and option pricing", "https://intro.quantecon.org/monte_carlo.html"]],
  code: R`import numpy as np
from scipy import stats

rng = np.random.default_rng(0)
N = 100_000

# 1) When will the project finish? Backend and frontend run side by side, then testing. (low, likely, high) in days
tasks = {"backend": (20, 30, 60), "frontend": (25, 32, 50), "testing": (8, 10, 25)}
draw = {k: rng.triangular(*v, N) for k, v in tasks.items()}
finish = np.maximum(draw["backend"], draw["frontend"]) + draw["testing"]

mean = {k: sum(v) / 3 for k, v in tasks.items()}
print(f"plan made of averages: {max(mean['backend'], mean['frontend']) + mean['testing']:.1f} days")
print(f"simulated average:     {finish.mean():.1f} days (simulation error ± {1.96 * finish.std() / N**0.5:.2f})")
print(f"80% sure by day {np.percentile(finish, 80):.0f}, 95% sure by day {np.percentile(finish, 95):.0f}")
print("share of trials where the backend is what delays testing:", (draw["backend"] > draw["frontend"]).mean().round(2))

# 2) The same accuracy from fewer trials: antithetic pairs (u and 1 - u) for the average of exp(u)
u = rng.random((2000, 100))
plain = np.exp(u).mean(1)
paired = ((np.exp(u[:, :50]) + np.exp(1 - u[:, :50])) / 2).mean(1)      # 50 pairs = 100 evaluations
print(f"\nerror with 100 evaluations: plain {plain.std():.4f}, antithetic {paired.std():.4f}  (true value {np.e - 1:.4f})")

# 3) A rare event: P(Z > 4)
z = rng.normal(size=N)
q = rng.normal(4, 1, N)                                                  # draw where the event is common...
w = stats.norm.pdf(q) / stats.norm.pdf(q, 4, 1)                          # ...and weight to undo it
print(f"\nP(Z > 4): exact {stats.norm.sf(4):.3e}, plain {np.mean(z > 4):.3e} ({(z > 4).sum()} hits), "
      f"importance sampling {np.mean((q > 4) * w):.3e}")`,
  docs: [["NumPy: random Generator", "https://numpy.org/doc/stable/reference/random/generator.html"], ["SciPy: quasi-Monte Carlo", "https://docs.scipy.org/doc/scipy/reference/stats.qmc.html"]],
},
{
  id: "markov-chains",
  title: "Markov Chains",
  category: "Simulation & Markov Models",
  tags: ["Markov chain", "transition matrix", "stationary distribution", "absorbing state", "states", "stochastic process", "PageRank"],
  summary: "A system that hops between states, where the next step depends only on where it is now. One table of probabilities answers where it will be, where it settles, and how long it takes to get out.",
  when: ["Customers moving between free, paid and gone.", "Machines between working, worn and broken; patients between stages.", "The basis for MCMC, hidden Markov models, PageRank and reinforcement learning."],
  params: [["Transition matrix P", "Row = from, column = to. Each row sums to 1."], ["Stationary distribution π", "Long-run share of time in each state."], ["Absorbing state", "Once in, never out, such as 'churned'."], ["Order", "How many past steps matter. Order 2 can be written as order 1 with pairs of states."]],
  pros: ["Simple arithmetic, easy to explain.", "Estimated by counting."],
  cons: ["Assumes the past doesn't matter beyond the current state.", "Assumes the probabilities stay constant over time."],
  gotchas: ["Check the assumption: if customers who paid for two years leave less often than new ones, 'paid' isn't one state. Split it.", "Some texts put 'from' in the columns. Check which way the matrix runs before multiplying.", "Rarely visited states have badly estimated rows. Look at the counts, not only the percentages.", "A chain that alternates forever (A, B, A, B…) has long-run shares but never settles down."],
  basics: [
    "Picture a board game where your next square depends on your current square and a die, not on how you got there. Write the odds of every move in a table, and multiplying by that table moves the whole crowd of players one turn forward.",
    "If every state can eventually reach every other one, and the chain doesn't cycle in lockstep, the crowd spreads out to the same final shares wherever it started.",
  ],
  math: [
    R`$$ P(X_{t+1}=j\mid X_t=i,\ \text{history}) = P_{ij} \qquad p_{t+n} = p_t\,P^{\,n} \qquad \pi = \pi P $$`,
    "## By hand",
    R`$$ P = \begin{pmatrix}0.9&0.1\\0.5&0.5\end{pmatrix}\ \ \begin{matrix}\text{sunny}\\\text{rainy}\end{matrix} $$`,
    R`Sunny today, sunny in two days: $0.9\times0.9+0.1\times0.5 = 0.86$.`,
    R`In the long run the flow out of sunny equals the flow in: $0.1\,\pi_s = 0.5\,\pi_r$ with $\pi_s+\pi_r = 1$, so $\pi_s = 5/6 = 0.833$.`,
    "## How long until absorption?",
    R`$$ N = (I-Q)^{-1} \qquad \text{expected steps} = N\mathbf 1 $$`,
    R`$Q$ is the part of $P$ among the states you can still leave. If a subscriber stays each month with probability 0.8, then $N = 1/(1-0.8) = 5$ months on average.`,
  ],
  run: [["QuantEcon: Markov chains, basic concepts", "https://intro.quantecon.org/markov_chains_I.html"], ["QuantEcon: Markov chains, irreducibility and ergodicity", "https://intro.quantecon.org/markov_chains_II.html"]],
  code: R`import numpy as np

states = ["trial", "paid", "paused", "gone"]
P = np.array([[0.50, 0.30, 0.00, 0.20],                     # each row: from this state, to each state, per month
              [0.00, 0.90, 0.06, 0.04],
              [0.00, 0.35, 0.45, 0.20],
              [0.00, 0.00, 0.00, 1.00]])                    # 'gone' is absorbing

# 1) Where are 1,000 new trials after a while?
start = np.array([1000, 0, 0, 0])
for months in (1, 3, 12):
    print(f"after {months:2d} months:", dict(zip(states, (start @ np.linalg.matrix_power(P, months)).round().astype(int).tolist())))

# 2) How long do they last, and how much of that time do they pay?
Q = P[:3, :3]
N = np.linalg.inv(np.eye(3) - Q)                            # expected months in each state before leaving for good
print("\nexpected months from trial:", dict(zip(states, N[0].round(1).tolist())), " total", N[0].sum().round(1))
print(f"at 20 a month, a new trial is worth {20 * N[0, 1]:.0f}; a paying customer {20 * N[1, 1]:.0f}")

# 3) Long-run shares, for a chain that never stops: weather
W = np.array([[0.9, 0.1], [0.5, 0.5]])
values, vectors = np.linalg.eig(W.T)
pi = np.real(vectors[:, np.isclose(values, 1)][:, 0])
print("\nlong-run sunny / rainy:", (pi / pi.sum()).round(3))

# 4) Estimating the table from a sequence is just counting
rng = np.random.default_rng(0)
seq = [0]
for _ in range(5000):
    seq.append(int(rng.random() < W[seq[-1], 1]))
counts = np.zeros((2, 2))
np.add.at(counts, (seq[:-1], seq[1:]), 1)
print("estimated from 5,000 days:\n", (counts / counts.sum(1, keepdims=True)).round(3))`,
  docs: [["Setosa: Markov chains explained visually", "https://setosa.io/ev/markov-chains/"], ["QuantEcon: finite Markov chains", "https://python.quantecon.org/finite_markov.html"]],
},
{
  id: "mcmc",
  title: "MCMC (Metropolis-Hastings)",
  category: "Simulation & Markov Models",
  tags: ["MCMC", "Metropolis-Hastings", "Bayesian", "posterior", "sampling", "PyMC", "R-hat", "effective sample size"],
  summary: "Draws samples from a distribution you can only evaluate up to a constant, by wandering through it with a carefully designed Markov chain. It's what makes most realistic Bayesian models possible.",
  when: ["Bayesian models with no formula for the posterior.", "You want full uncertainty for every parameter, and for anything computed from them."],
  params: [["Proposal step", "Too small explores slowly, too large gets rejected. For one parameter aim to accept about 44%, for many about 23%."], ["Warm-up (burn-in)", "Early draws, thrown away."], ["Chains", "At least 4, from different starting points."], ["R-hat", "Compares chains. Should be below about 1.01."], ["Effective sample size", "How many independent draws your correlated ones are worth."]],
  pros: ["Works for almost any model you can write down.", "Gives the whole distribution, not one best guess."],
  cons: ["Slow on large data.", "Can look fine and still have missed a region."],
  gotchas: ["In real projects use PyMC, Stan or NumPyro. Their samplers (NUTS) use gradients and need far fewer steps.", "Work with log probabilities, or products of many small numbers become zero.", "One chain that looks stable proves little. It may be stuck. Compare several.", "Count effective samples, not draws: 10,000 draws can be worth 500.", "Well-separated peaks can trap every chain."],
  basics: [
    "Imagine exploring a mountain in the dark so that you spend time at each place in proportion to its height. Suggest a random step. If it's uphill, take it. If it's downhill, take it only sometimes, less often the bigger the drop. The places you visit form a sample of the mountain.",
    "Only ratios of heights are needed, so the hard part of Bayes' theorem, the constant on the bottom, cancels out.",
  ],
  math: [
    R`$$ \alpha = \min\!\left(1,\ \frac{p(\theta')\,q(\theta\mid\theta')}{p(\theta)\,q(\theta'\mid\theta)}\right) $$`,
    R`$q$ is the proposal. If it's symmetric, as with a normal step, it cancels and only $p(\theta')/p(\theta)$ is left.`,
    "## By hand",
    R`7 successes in 10 tries with a flat prior, so $p(\theta)\propto\theta^7(1-\theta)^3$. The chain is at $\theta = 0.5$.`,
    R`Proposed $0.6$: the ratio is $\frac{0.6^7\cdot0.4^3}{0.5^{10}} = 1.83$, more than 1, so always accept.`,
    R`Proposed $0.3$: the ratio is $0.077$, so accept about 1 time in 13 and otherwise stay (and count 0.5 again).`,
    "## Is it done?",
    R`$$ \hat R = \sqrt{\frac{\frac{n-1}{n}W+\frac1nB}{W}} $$`,
    R`$W$ is the average variance inside each chain and $B/n$ the variance between the chains' means. If they've all found the same distribution, $\hat R\approx1$.`,
  ],
  run: [["PyMC: overview", "https://colab.research.google.com/github/pymc-devs/pymc/blob/main/docs/source/learn/core_notebooks/pymc_overview.ipynb"], ["PyMC: prior and posterior checks", "https://colab.research.google.com/github/pymc-devs/pymc/blob/main/docs/source/learn/core_notebooks/posterior_predictive.ipynb"], ["Bayesian Methods for Hackers (notebooks)", "https://github.com/CamDavidsonPilon/Probabilistic-Programming-and-Bayesian-Methods-for-Hackers"]],
  code: R`import numpy as np
from scipy import stats

def metropolis(log_p, start, step, n, rng):
    x, lp = np.array(start, float), log_p(start)
    out, accepted = np.empty((n, len(x))), 0
    for i in range(n):
        new = x + rng.normal(0, step, len(x))
        lp_new = log_p(new)
        if np.log(rng.random()) < lp_new - lp:                 # uphill always, downhill sometimes
            x, lp, accepted = new, lp_new, accepted + 1
        out[i] = x                                             # a rejected step counts the old place again
    return out, accepted / n

def r_hat(chains):                                             # chains: (number of chains, draws)
    n = chains.shape[1]
    W, B = chains.var(1, ddof=1).mean(), n * chains.mean(1).var(ddof=1)
    return np.sqrt(((n - 1) / n * W + B / n) / W)

def eff_size(x, max_lag=500):
    x = x - x.mean()
    rho = np.array([np.mean(x[k:] * x[:len(x) - k]) for k in range(max_lag)]) / x.var()
    stop = np.argmax(rho < 0.05) or max_lag
    return len(x) / (1 + 2 * rho[1:stop].sum())

rng = np.random.default_rng(0)

# 1) A case with a known answer: 7 of 10 with a flat prior has the posterior Beta(8, 4)
coin = lambda t: 7 * np.log(t[0]) + 3 * np.log(1 - t[0]) if 0 < t[0] < 1 else -np.inf
print("step   accepted   R-hat   effective draws of 20,000")
for step in (0.01, 0.3, 5.0):
    runs = [metropolis(coin, [s], step, 6000, rng) for s in (0.1, 0.4, 0.6, 0.9)]
    c = np.array([r[0][1000:, 0] for r in runs])               # drop the warm-up
    print(f"{step:4} {np.mean([r[1] for r in runs]):9.0%} {r_hat(c):9.3f} {sum(map(eff_size, c)):10,.0f}")
    if step == 0.3:
        good = c.ravel()
print(f"mean {good.mean():.3f} (exact {8 / 12:.3f}), P(rate > 0.5) {np.mean(good > 0.5):.3f} (exact {stats.beta(8, 4).sf(0.5):.3f})")

# 2) A case without a simple formula: a line with outliers, using heavy-tailed noise
x = np.linspace(0, 10, 30)
y = 1 + 2 * x + rng.normal(0, 1, 30)
y[[25, 28]] -= 20
def line(t):
    a, b, log_s = t
    return (stats.t.logpdf((y - a - b * x) / np.exp(log_s), df=3).sum() - 30 * log_s
            + stats.norm.logpdf([a, b], 0, 10).sum() + stats.norm.logpdf(log_s, 0, 1))
draws, acc = metropolis(line, [0, 0, 0], [0.35, 0.06, 0.25], 20000, rng)
b = draws[4000:, 1]
print(f"\nslope: {b.mean():.2f}, 95% interval {np.quantile(b, 0.025):.2f} to {np.quantile(b, 0.975):.2f} "
      f"(true 2; least squares says {np.polyfit(x, y, 1)[0]:.2f})")`,
  docs: [["PyMC", "https://www.pymc.io/welcome.html"], ["Stan", "https://mc-stan.org/"], ["The MCMC Interactive Gallery", "https://chi-feng.github.io/mcmc-demo/"]],
},
{
  id: "hidden-markov",
  title: "Hidden Markov Models",
  category: "Simulation & Markov Models",
  tags: ["HMM", "hidden Markov model", "Viterbi", "forward algorithm", "Baum-Welch", "sequence labeling", "regimes"],
  summary: "A Markov chain you can't see, plus the noisy signals it gives off. From the signals, work out which hidden state the system was probably in at each step.",
  when: ["Market or machine regimes: calm or turbulent, healthy or failing.", "Labeling stretches of a sequence: activity from a wearable, genes in DNA.", "Little data and a need to explain the model."],
  params: [["Start probabilities", "Where the chain begins."], ["Transition matrix", "How hidden states follow each other."], ["Emissions", "What each state tends to show: a table for categories, a normal for numbers."], ["Number of states", "Compare several with BIC, and check that they make sense."]],
  pros: ["Handles sequences of any length with few parameters.", "States can often be given a meaning."],
  cons: ["The hidden part has no long memory.", "With plenty of labeled data, neural networks usually win."],
  gotchas: ["Three different questions, three algorithms: how likely is this sequence (forward), what's the best path (Viterbi), what are the parameters (Baum-Welch).", "Training finds a local best. Start it several times.", "State numbers are arbitrary: state 0 in one fit may be state 1 in the next.", "Long products underflow. Rescale at every step or use logs."],
  basics: [
    "Someone in a windowless office guesses the weather from whether colleagues carry umbrellas. One umbrella could be a mistake; three days of umbrellas mean rain. The model combines what's seen today with how weather usually follows weather.",
    "That's the strength compared with judging each step alone: a single odd signal doesn't flip the answer, because states tend to last.",
  ],
  math: [
    R`$$ p(x,z) = p(z_1)\,p(x_1\mid z_1)\prod_{t=2}^{T}p(z_t\mid z_{t-1})\,p(x_t\mid z_t) $$`,
    R`Forward step: $\ \alpha_t(j) = p(x_t\mid j)\sum_i\alpha_{t-1}(i)\,A_{ij}$. Viterbi is the same with a maximum in place of the sum.`,
    "## By hand: the dishonest casino",
    R`A fair die shows 6 with probability $1/6$, a loaded one with $1/2$. Each is equally likely at first. You see a 6:`,
    R`$$ P(\text{loaded}) = \frac{0.5\times\frac12}{0.5\times\frac12+0.5\times\frac16} = 0.75 $$`,
    R`If the die is swapped with probability $0.1$ each roll, the chance for the next roll is $0.75\times0.9+0.25\times0.1 = 0.70$. Another 6 raises it to $\frac{0.70\times1/2}{0.70\times1/2+0.30\times1/6} = 0.875$.`,
    "## Why the algorithms matter",
    R`Two states and 100 steps allow $2^{100}$ paths. The forward and Viterbi algorithms need about $100\times2^2 = 400$ operations.`,
  ],
  run: [["hmmlearn: dishonest casino", "https://hmmlearn.readthedocs.io/en/latest/auto_examples/plot_casino.html"], ["hmmlearn: sampling and decoding", "https://hmmlearn.readthedocs.io/en/latest/auto_examples/plot_hmm_sampling_and_decoding.html"]],
  code: R`import numpy as np

A = np.array([[0.95, 0.05], [0.10, 0.90]])                    # hidden: 0 = fair die, 1 = loaded die
B = np.array([[1 / 6] * 6, [0.1] * 5 + [0.5]])                # what each die shows
start = np.array([0.5, 0.5])

def simulate(T, rng):
    z = [rng.choice(2, p=start)]
    for _ in range(T - 1):
        z.append(rng.choice(2, p=A[z[-1]]))
    return np.array(z), np.array([rng.choice(6, p=B[s]) for s in z])

def smooth(x, A, B, start):                                   # P(state at t | the whole sequence), and pair counts
    T, K = len(x), len(start)
    f, b, c = np.zeros((T, K)), np.ones((T, K)), np.zeros(T)
    for t in range(T):
        f[t] = B[:, x[t]] * (start if t == 0 else f[t - 1] @ A)
        c[t] = f[t].sum(); f[t] /= c[t]                       # rescale so nothing underflows
    for t in range(T - 2, -1, -1):
        b[t] = A @ (B[:, x[t + 1]] * b[t + 1]) / c[t + 1]
    pairs = sum(np.outer(f[t], B[:, x[t + 1]] * b[t + 1]) * A / c[t + 1] for t in range(T - 1))
    return f * b, pairs, np.log(c).sum()

def viterbi(x):                                               # the single most likely path
    score, back = np.log(start) + np.log(B[:, x[0]]), []
    for o in x[1:]:
        cand = score[:, None] + np.log(A)
        back.append(cand.argmax(0)); score = cand.max(0) + np.log(B[:, o])
    path = [score.argmax()]
    for ptr in reversed(back):
        path.append(ptr[path[-1]])
    return np.array(path[::-1])

rng = np.random.default_rng(4)
z, x = simulate(3000, rng)
path, (post, _, _) = viterbi(x), smooth(x, A, B, start)
show = slice(80, 150)
print("rolls ", "".join(str(o + 1) for o in x[show]))
print("true  ", "".join("FL"[s] for s in z[show]), " (F = fair, L = loaded)")
print("found ", "".join("FL"[s] for s in path[show]))
print(f"\naccuracy: each roll alone ({'6 = loaded'}) {np.mean((x == 5) == z):.3f}, Viterbi {np.mean(path == z):.3f}, "
      f"smoothing {np.mean(post.argmax(1) == z):.3f}, always 'fair' {np.mean(z == 0):.3f}")

# Learn the parameters from the rolls alone (Baum-Welch), from a rough guess
A2, B2 = np.array([[0.8, 0.2], [0.2, 0.8]]), np.array([[0.18] * 5 + [0.10], [0.14] * 5 + [0.30]])
for i in range(150):
    g, pairs, ll = smooth(x, A2, B2, start)
    A2 = pairs / pairs.sum(1, keepdims=True)
    B2 = np.array([[g[x == o, k].sum() for o in range(6)] for k in range(2)]) / g.sum(0)[:, None]
print("learned: P(6) for each die", B2[:, 5].round(2), " P(stay)", np.diag(A2).round(2), "  true: [0.17 0.5] [0.95 0.9]")`,
  docs: [["hmmlearn", "https://hmmlearn.readthedocs.io/en/latest/"]],
},
{
  id: "kalman-filter",
  title: "Kalman Filter",
  category: "Simulation & Markov Models",
  tags: ["Kalman filter", "state space", "tracking", "sensor fusion", "filtering", "GPS", "robotics", "particle filter"],
  summary: "Tracks something that moves while the measurements are noisy. Predict where it should be, measure, and settle between the two according to how much you trust each.",
  when: ["Position and speed from GPS, radar or motion sensors.", "Combining several sensors.", "Slowly changing quantities: a level, a trend, a battery's charge."],
  params: [["F (motion model)", "How the state moves in one step."], ["H (measurement model)", "Which parts of the state you observe."], ["R", "Measurement noise. Often on the sensor's data sheet."], ["Q", "How much the motion model may be wrong. Usually tuned."]],
  pros: ["Runs in real time and stores only the current estimate.", "The best possible estimator when the model is linear and the noise is normal."],
  cons: ["Needs a motion model.", "Curved motion or odd noise needs an extended, unscented or particle filter."],
  gotchas: ["The ratio of Q to R sets the behavior: small Q is smooth but slow to react, large Q follows every wobble.", "One wild measurement drags the estimate. Skip readings that are too many standard deviations from the prediction.", "If the prediction errors aren't centered on zero, the model is wrong, and tuning won't fix it.", "Missing a reading is fine: predict without updating, and the uncertainty grows."],
  basics: [
    "You walk through a dark house you know well. You have an idea where you are from counting steps, and now and then you touch a wall. The Kalman filter is the arithmetic for combining the two: lean on the wall if your step count has become vague, lean on the count if the touch was fuzzy.",
    "It's the hidden Markov model's cousin for continuous states. The cycle never changes: predict (uncertainty grows), update (uncertainty shrinks).",
  ],
  math: [
    R`$$ \text{predict: } \hat x^- = F\hat x, \quad P^- = FPF^\top+Q $$`,
    R`$$ \text{update: } K = P^-H^\top(HP^-H^\top+R)^{-1}, \quad \hat x = \hat x^-+K(z-H\hat x^-), \quad P = (I-KH)P^- $$`,
    R`$K$ is the gain: 0 ignores the measurement, 1 (when $H = 1$) believes it completely.`,
    "## By hand",
    R`Prediction 20 with variance 4; a reading of 23 with variance 1. The gain is $K = 4/(4+1) = 0.8$.`,
    R`The estimate is $20+0.8\,(23-20) = 22.4$ with variance $(1-0.8)\times4 = 0.8$, better than either source alone.`,
  ],
  run: [["One-dimensional Kalman filters (Labbe)", "https://colab.research.google.com/github/rlabbe/Kalman-and-Bayesian-Filters-in-Python/blob/master/04-One-Dimensional-Kalman-Filters.ipynb"], ["Multivariate Kalman filters (Labbe)", "https://colab.research.google.com/github/rlabbe/Kalman-and-Bayesian-Filters-in-Python/blob/master/06-Multivariate-Kalman-Filters.ipynb"]],
  code: R`import numpy as np

rng = np.random.default_rng(1)
dt, steps = 1.0, 80
speed = np.where(np.arange(steps) < 40, 1.0, 2.0)               # speeds up halfway
position = np.cumsum(speed * dt)
gps = position + rng.normal(0, 4, steps)                        # noisy readings, position only
gps[55:62] = np.nan                                             # a tunnel: no signal

F = np.array([[1, dt], [0, 1]])                                 # position += speed * dt
H = np.array([[1.0, 0.0]])                                      # only position is measured
R = np.array([[16.0]])

def kalman(z, q):
    Q = q * np.array([[dt**3 / 3, dt**2 / 2], [dt**2 / 2, dt]])  # allows the speed to drift
    x, P, out = np.array([0.0, 0.0]), np.eye(2) * 100, []
    for reading in z:
        x, P = F @ x, F @ P @ F.T + Q                           # predict
        if not np.isnan(reading):                               # update, if there is a reading
            K = P @ H.T @ np.linalg.inv(H @ P @ H.T + R)
            x, P = x + K @ (np.array([reading]) - H @ x), (np.eye(2) - K @ H) @ P
        out.append([*x, np.sqrt(P[0, 0])])
    return np.array(out)

rmse = lambda e: np.sqrt(np.nanmean(e**2))
print(f"raw GPS: position error {rmse(gps[10:] - position[10:]):.2f}")
print("  Q      position error   speed error")
for q in (0.0001, 0.01, 1.0):
    est = kalman(gps, q)
    print(f"{q:7} {rmse(est[10:, 0] - position[10:]):12.2f} {rmse(est[10:, 1] - speed[10:]):14.2f}")

est = kalman(gps, 0.01)
print("\nuncertainty (sd) before the tunnel, at its end, and after:", est[[54, 61, 66], 2].round(1))
print(f"speed was never measured; estimate at the end {est[-1, 1]:.2f} (true 2.00)")`,
  docs: [["Kalman and Bayesian Filters in Python (free book)", "https://github.com/rlabbe/Kalman-and-Bayesian-Filters-in-Python"], ["How a Kalman filter works, in pictures", "https://www.bzarg.com/p/how-a-kalman-filter-works-in-pictures/"]],
},
{
  id: "queue-simulation",
  title: "Discrete-Event Simulation & Queues",
  category: "Simulation & Markov Models",
  tags: ["discrete-event simulation", "queue", "queueing theory", "M/M/1", "SimPy", "waiting time", "operations"],
  summary: "Simulates a system as a list of events in time order: arrivals, starts, finishes. Use it to see how long people wait and what one more server would change, before you pay for it.",
  when: ["Call centers, clinics, checkouts, factories, web servers.", "'What if' questions about staff, capacity or rules.", "Real queues that are too messy for a formula."],
  params: [["Arrival rate λ", "Customers per hour."], ["Service rate μ", "Customers one server can finish per hour."], ["Utilization ρ = λ / (cμ)", "Share of time the c servers are busy. Must stay below 1."], ["Warm-up", "Discard the start, when the system is still empty."], ["Replications", "Independent runs, for an honest interval."]],
  pros: ["Any rule you can describe can be simulated.", "Tests changes without touching the real thing."],
  cons: ["Takes work to build and check.", "Results are noisy, so you need many runs."],
  gotchas: ["Waiting explodes near full use. At 95% busy, a small rise in demand is a disaster.", "Consecutive waits are strongly related, so a naive interval from one run is far too narrow. Use separate runs.", "Validate against a formula or real data before trusting a scenario.", "Averages hide the pain. Report the 90th or 95th percentile wait too."],
  basics: [
    "Nothing changes between events, so the clock jumps from one to the next. A priority queue holds what's coming: take the earliest event, update the system, schedule whatever it causes, repeat.",
    "Queues form even when capacity exceeds demand, because arrivals bunch up and idle time can't be saved for later. That's why running people at 95% sounds efficient and feels terrible.",
  ],
  math: [
    R`One server, random (Poisson) arrivals, exponential service times (M/M/1):`,
    R`$$ \rho = \frac\lambda\mu \qquad W_q = \frac{\rho}{\mu-\lambda} \qquad L = \lambda W $$`,
    R`$W_q$ is the average wait before service. The last formula, Little's law, holds for almost any stable system.`,
    "## By hand",
    R`4 arrivals an hour, 5 served an hour: $\rho = 0.8$ and $W_q = 0.8/(5-4) = 0.8$ hours, or 48 minutes. With service, $W = 0.8+0.2 = 1$ hour, so $L = 4\times1 = 4$ people are there on average.`,
    R`Raise arrivals to 4.5: $W_q = 0.9/0.5 = 1.8$ hours. Demand rose 12.5% and the wait more than doubled.`,
    R`A second server at the original demand cuts the wait from 48 minutes to about 2.3 (by the Erlang C formula).`,
  ],
  code: R`import heapq
import numpy as np

def simulate(arrivals_per_h, served_per_h, servers, customers=6000, warmup=1000, seed=0):
    rng = np.random.default_rng(seed)
    events = [(rng.exponential(1 / arrivals_per_h), "arrive")]    # (time, what happens), earliest first
    line, free, waits = [], servers, []
    while len(waits) < customers:
        now, what = heapq.heappop(events)
        if what == "arrive":
            line.append(now)
            heapq.heappush(events, (now + rng.exponential(1 / arrivals_per_h), "arrive"))
        else:
            free += 1
        if line and free:                                         # someone can start being served
            waits.append((now - line.pop(0)) * 60)
            free -= 1
            heapq.heappush(events, (now + rng.exponential(1 / served_per_h), "finish"))
    return np.array(waits[warmup:])

def report(name, lam, mu, c, runs=30):
    w = [simulate(lam, mu, c, seed=s) for s in range(runs)]       # independent runs
    m = np.array([x.mean() for x in w])
    print(f"{name:28s} busy {lam / (c * mu):4.0%}   average wait {m.mean():6.1f} ± {1.96 * m.std(ddof=1) / runs**0.5:4.1f} min"
          f"   95th percentile {np.mean([np.percentile(x, 95) for x in w]):6.1f}")

report("today: 4/h, one server", 4, 5, 1)
print(f"{'':28s}             formula {0.8 / (5 - 4) * 60:12.1f} min")
report("demand up 12.5%", 4.5, 5, 1)
report("second server", 4, 5, 2)
report("one server, twice as fast", 4, 10, 1)`,
  docs: [["SimPy: simulation in Python", "https://simpy.readthedocs.io/en/latest/"]],
},

// ───────────────────────── Optimization ─────────────────────────
{
  id: "simulated-annealing",
  title: "Simulated Annealing",
  category: "Optimization",
  tags: ["simulated annealing", "optimization", "metaheuristic", "local minimum", "traveling salesman", "temperature", "global optimization"],
  summary: "A search that sometimes accepts a worse solution on purpose, often at first and rarely later, so it can climb out of dead ends that trap a greedy search.",
  when: ["Routes, schedules, layouts and other problems with too many combinations to check.", "No gradient is available, but a small change is easy to make and score.", "A good answer soon beats a perfect one never."],
  params: [["Neighbor move", "How to change a solution slightly. Matters most."], ["Starting temperature", "High enough to accept most moves at first."], ["Cooling", "Multiply by 0.95 to 0.9999 per step. Slower cooling, better results."], ["Restarts", "Several runs, keep the best."]],
  pros: ["Short to code and works on nearly anything you can score.", "Escapes local minima."],
  cons: ["No guarantee, and no way to know how far from the best you are.", "Needs tuning for each problem."],
  gotchas: ["Remember the best solution seen. The last one may be worse.", "Match the temperature to the size of your cost differences: at T = 1, a change of 1,000 is never accepted.", "Compute only the change in cost for each move. Rescoring everything is the usual reason it's slow.", "If the problem can be written as a linear or integer program, a solver may give the proven best."],
  basics: [
    "The name comes from metalworking: heat metal and its atoms move freely; cool it slowly and they settle into a strong, regular structure; cool it fast and flaws freeze in.",
    "The acceptance rule is the same as in MCMC. At a fixed temperature it samples solutions, favoring good ones; lowering the temperature gradually narrows the sample to the very best.",
  ],
  math: [
    R`$$ P(\text{accept}) = \begin{cases}1 & \Delta\le0\\ e^{-\Delta/T} & \Delta>0\end{cases} \qquad \Delta = \text{new cost}-\text{old cost} $$`,
    "## By hand",
    R`A move makes the route 2 km longer. At $T = 4$ it's accepted with probability $e^{-0.5} = 0.61$; at $T = 0.5$, $e^{-4} = 0.018$; at $T = 0.1$, practically never.`,
    "## Choosing the starting temperature",
    R`To accept a typical bad move of size $\Delta$ with probability 0.8, set $T_0 = -\Delta/\ln0.8 = 4.5\,\Delta$.`,
    R`Cooling by $0.999$ per step takes $\ln(0.001)/\ln(0.999) = 6{,}904$ steps to fall to a thousandth.`,
  ],
  run: [["OR-Tools: traveling salesman, solved exactly", "https://colab.research.google.com/github/google/or-tools/blob/main/examples/notebook/examples/tsp_sat.ipynb"]],
  code: R`import numpy as np
from scipy.optimize import dual_annealing, minimize

rng = np.random.default_rng(3)
city = rng.random((40, 2)) * 100
D = np.linalg.norm(city[:, None] - city[None], axis=-1)
length = lambda t: D[t, np.roll(t, -1)].sum()

def search(T0, cool, steps, seed):
    r = np.random.default_rng(seed)
    tour = r.permutation(40)
    cost = best = length(tour); T = T0
    for _ in range(steps):
        i, j = sorted(r.integers(0, 40, 2))
        if j - i in (0, 39):
            continue
        a, b, c, d = tour[i - 1], tour[i], tour[j], tour[(j + 1) % 40]
        delta = D[a, c] + D[b, d] - D[a, b] - D[c, d]             # only the two links that change
        if delta <= 0 or (T > 0 and r.random() < np.exp(-delta / T)):
            tour[i:j + 1] = tour[i:j + 1][::-1].copy()            # reverse that stretch of the route
            cost += delta
            best = min(best, cost)
        T *= cool
    return best

steps = 40_000
greedy = [search(0, 1, steps, s) for s in range(10)]              # T = 0: only ever accept improvements
fast = [search(100, 0.99, steps, s) for s in range(10)]
slow = [search(100, 0.9998, steps, s) for s in range(10)]
print("route length over 10 starts     best    average    worst")
for name, v in [("random route", [length(rng.permutation(40)) for _ in range(10)]), ("greedy (never accept worse)", greedy),
                ("annealing, cooled fast", fast), ("annealing, cooled slowly", slow)]:
    print(f"{name:29s} {min(v):7.1f} {np.mean(v):9.1f} {max(v):9.1f}")

# For smooth functions of a few numbers, SciPy has it built in
bumpy = lambda x: 10 * len(x) + sum(x**2 - 10 * np.cos(2 * np.pi * x))   # Rastrigin: many dips, the best is 0 at (0, 0)
start = np.array([3.2, -2.7])
print(f"\nbumpy function: gradient search ends at {minimize(bumpy, start).fun:.2f}, "
      f"dual_annealing at {dual_annealing(bumpy, [(-5.12, 5.12)] * 2, rng=0).fun:.2f}")`,
  docs: [["SciPy: dual_annealing", "https://docs.scipy.org/doc/scipy/reference/generated/scipy.optimize.dual_annealing.html"], ["SciPy: global optimization tutorial", "https://docs.scipy.org/doc/scipy/tutorial/optimize.html"]],
},
{
  id: "genetic-algorithm",
  title: "Genetic Algorithms",
  category: "Optimization",
  tags: ["genetic algorithm", "evolutionary", "crossover", "mutation", "selection", "metaheuristic", "differential evolution"],
  summary: "Keeps a population of candidate solutions, lets the better ones combine, adds small random changes, and repeats. Useful when solutions are made of parts that can be mixed.",
  when: ["Combinations of parts: selections, designs, settings.", "Rough or noisy scores with no gradient.", "Scoring many candidates at once is possible."],
  params: [["Encoding", "How a solution becomes a list of genes. Matters most."], ["Population", "50 to 200 is common."], ["Selection", "Tournament: pick a few at random, the best becomes a parent."], ["Crossover", "Mix two parents. Rate 0.6 to 0.9."], ["Mutation", "Small random change, about 1 gene per child."], ["Elitism", "Copy the best few unchanged so they're never lost."]],
  pros: ["Easy to run in parallel.", "Explores many regions at once."],
  cons: ["Needs a great many evaluations.", "Many settings, no guarantee."],
  gotchas: ["Compare with random search and simulated annealing using the same number of evaluations. Often the simple ones hold up.", "Try a simple rule first. In the example below, packing by value per weight finds the exact best with a single bag; the genetic algorithm needs 20,000 and sometimes falls short.", "If everyone in the population looks alike, it has stalled: raise mutation or the population size.", "Broken solutions (over the budget) need repairing or a penalty.", "For smooth functions of numbers, use differential evolution or CMA-ES."],
  basics: [
    "Selection pushes toward what works, crossover mixes ideas from two good solutions, and mutation brings back variety that has been lost. The balance between pushing and exploring decides whether it works.",
    "Crossover pays off only when neighboring genes form useful blocks. If mixing two good solutions usually gives a bad one, you've built an expensive random search; change the encoding or use annealing.",
  ],
  math: [
    "## How hard does selection push?",
    R`$$ P(\text{the best is in a tournament of size } k) = 1-\left(1-\tfrac1n\right)^k $$`,
    R`With 50 individuals and $k = 3$ that's $1-0.98^3 = 0.059$ per tournament, so in 50 tournaments the best is chosen about 3 times.`,
    "## Mutation rate",
    R`With 50 genes and a rate of $1/50$, one gene changes on average, and $0.98^{50} = 36\%$ of children get no mutation at all.`,
    "## Size of the search",
    R`Choosing from 40 items allows $2^{40} = 1.1\times10^{12}$ combinations. The run below looks at 20,000.`,
  ],
  code: R`import numpy as np

rng = np.random.default_rng(0)
n = 40                                                           # pack a bag: 40 items, limited weight
weight = rng.integers(5, 60, n)
value = weight + rng.integers(5, 25, n)                          # heavier items are worth more
limit = int(weight.sum() * 0.35)

def repair(bag, r):                                              # too heavy? drop random items until it fits
    while weight[bag].sum() > limit:
        bag[r.choice(np.flatnonzero(bag))] = False
    return bag
worth = lambda pop: pop @ value

def genetic(pop_size=100, generations=200, mutate=1 / n, elite=2, seed=0):
    r = np.random.default_rng(seed)
    pop = np.array([repair(b, r) for b in r.random((pop_size, n)) < 0.35])
    best = []
    for _ in range(generations):
        fit = worth(pop)
        best.append(int(fit.max()))
        def parent():
            i = r.integers(0, pop_size, 3)
            return pop[i[fit[i].argmax()]]                       # tournament of 3
        children = [pop[i].copy() for i in np.argsort(-fit)[:elite]]
        while len(children) < pop_size:
            child = np.where(r.random(n) < 0.5, parent(), parent())   # each gene from either parent
            child ^= r.random(n) < mutate
            children.append(repair(child, r))
        pop = np.array(children)
    return best

# The exact answer, for comparison: dynamic programming
table = np.zeros(limit + 1, int)
for w, v in zip(weight, value):
    table[w:] = np.maximum(table[w:], table[:limit + 1 - w] + v)
exact = int(table[-1])

tries = np.array([repair(b, rng) for b in rng.random((20_000, n)) < 0.35])
order, bag, room = np.argsort(-value / weight), 0, limit
for i in order:
    if weight[i] <= room:
        bag, room = bag + value[i], room - weight[i]
runs = [genetic(seed=s) for s in range(5)]
print(f"exact best value:                     {exact}")
print(f"genetic algorithm (20,000 bags):      {[r[-1] for r in runs]}")
print(f"random search     (20,000 bags):      {worth(tries).max()}")
print(f"greedy by value per weight (1 bag):   {bag}")
print("progress of the first run, generation 0, 10, 50, 199:", [runs[0][g] for g in (0, 10, 50, 199)])`,
  docs: [["DEAP: evolutionary algorithms in Python", "https://deap.readthedocs.io/en/master/"], ["SciPy: differential_evolution", "https://docs.scipy.org/doc/scipy/reference/generated/scipy.optimize.differential_evolution.html"]],
  run: [["OR-Tools: the knapsack problem, solved exactly", "https://colab.research.google.com/github/google/or-tools/blob/main/examples/notebook/algorithms/knapsack.ipynb"]],
},
{
  id: "linear-programming",
  title: "Linear & Integer Programming",
  category: "Optimization",
  tags: ["linear programming", "LP", "integer programming", "MILP", "constraints", "scheduling", "resource allocation", "shadow price", "operations research"],
  summary: "Finds the best plan when the goal and the limits can be written as weighted sums. A solver returns the proven optimum, and also tells you what each limit is costing you.",
  when: ["Product mix, budgets, blending, transport, staffing, scheduling.", "Turning predictions into decisions: a forecast says what will happen, this says what to do.", "Always check for this before a heuristic."],
  params: [["Decision variables", "What you choose."], ["Objective", "The weighted sum to maximize or minimize. SciPy minimizes, so flip signs to maximize."], ["Constraints", "Weighted sums with a limit."], ["Integrality", "Whole numbers or yes/no choices. Much harder to solve."], ["Shadow price", "What one more unit of a limit is worth."]],
  pros: ["Proven best, or proof that no solution exists.", "Handles thousands of variables in seconds when they're continuous."],
  cons: ["Everything must be linear, or made linear.", "Integer problems can take very long."],
  gotchas: ["'Infeasible' usually means two of your limits contradict each other. Relax them one at a time to find which.", "Rounding a fractional answer can break a limit or miss the best whole-number plan. Ask for integers.", "The answer sits at a corner, so a small change in a price can make it jump. Test nearby prices.", "Inputs from forecasts are uncertain. Solve several scenarios (see Monte Carlo)."],
  basics: [
    "Each limit cuts away part of the space of plans, leaving a region with flat sides. The best value of a straight-line goal is always reached at a corner of that region, so a solver moves from corner to corner.",
    "Whole numbers break that picture. The solver ignores them, solves the easy version, and then splits on a fractional variable (at most 3, or at least 4?) until it has proved which whole-number plan wins.",
  ],
  math: [
    R`$$ \max_x\ c^\top x \quad\text{subject to}\quad Ax\le b,\ \ x\ge0 $$`,
    "## By hand",
    R`Chairs earn 30, stools 20. Limits: wood $2x+y\le100$, hours $x+y\le80$. Corners:`,
    R`$(50,0)\to1500$, $\ (0,80)\to1600$, $\ (20,60)\to600+1200 = 1800$. Make 20 chairs and 60 stools.`,
    "## Shadow prices",
    R`Both limits are used up, so find prices $a$ (wood) and $b$ (hours) that exactly explain the profits: $2a+b = 30$ and $a+b = 20$, so $a = b = 10$. One more hour is worth 10. Check: $100\times10+80\times10 = 1800$.`,
  ],
  run: [["OR-Tools: a first linear program", "https://colab.research.google.com/github/google/or-tools/blob/main/examples/notebook/linear_solver/basic_example.ipynb"], ["OR-Tools: assigning workers to tasks", "https://colab.research.google.com/github/google/or-tools/blob/main/examples/notebook/linear_solver/assignment_mip.ipynb"], ["QuantEcon: linear programming", "https://intro.quantecon.org/lp_intro.html"]],
  code: R`import numpy as np
from scipy.optimize import Bounds, LinearConstraint, linear_sum_assignment, linprog, milp

# 1) What to make? SciPy minimizes, so profits go in with a minus sign
res = linprog(c=[-30, -20], A_ub=[[2, 1], [1, 1]], b_ub=[100, 80])
print("chairs, stools:", res.x.round(1), " profit:", -res.fun)
print("value of one more unit of wood, hours:", (-res.ineqlin.marginals).round(1))

# 2) Yes/no choices: which projects fit a budget of 100 and a team of 12?
cost, people = np.array([45, 30, 38, 25, 20]), np.array([6, 3, 5, 4, 2])
gain = np.array([90, 55, 72, 40, 31])
limits = LinearConstraint(np.array([cost, people]), ub=[100, 12])
whole = milp(-gain, constraints=limits, integrality=np.ones(5), bounds=Bounds(0, 1))
relaxed = milp(-gain, constraints=limits, bounds=Bounds(0, 1))
print("\nprojects chosen:", np.flatnonzero(whole.x > 0.5).tolist(), " gain:", -whole.fun)
print("if fractions were allowed:", relaxed.x.round(2), " gain:", round(-relaxed.fun, 1), "(an upper limit)")
print("rounding those down gives a gain of", int(gain @ np.floor(relaxed.x + 1e-9)))

# 3) Who does what? Hours each person needs for each task
hours = np.array([[9, 2, 7, 8], [6, 4, 3, 7], [5, 8, 1, 8], [7, 6, 9, 4]])
who, task = linear_sum_assignment(hours)
print("\nassignment:", {f"person {w}": f"task {t}" for w, t in zip(who.tolist(), task.tolist())}, " hours:", hours[who, task].sum())`,
  docs: [["SciPy: linprog", "https://docs.scipy.org/doc/scipy/reference/generated/scipy.optimize.linprog.html"], ["SciPy: milp", "https://docs.scipy.org/doc/scipy/reference/generated/scipy.optimize.milp.html"], ["Google OR-Tools", "https://developers.google.com/optimization"]],
},

// ───────────────────────── Market baskets ─────────────────────────
{
  id: "association-rules",
  title: "Association Rules (Market Baskets)",
  category: "Recommender Systems",
  tags: ["association rules", "market basket", "Apriori", "FP-growth", "support", "confidence", "lift"],
  summary: "Finds items that turn up together more often than chance: people who buy pasta tend to buy sauce. Three numbers describe each rule: support, confidence and lift.",
  when: ["Shop layout, bundles, 'often bought together'.", "Pages visited, symptoms or error codes that occur together.", "A readable first look before a recommender."],
  params: [["Minimum support", "How often the items must appear together. The main control on speed and noise."], ["Minimum confidence", "How often the rule holds."], ["Lift", "How many times more often than if unrelated. 1 means no link."], ["Algorithm", "Apriori is simple; FP-growth is faster on large data."]],
  pros: ["Plain counting; anyone can read the result.", "No training labels."],
  cons: ["Produces floods of obvious rules.", "Rare but valuable pairs fall below the support limit."],
  gotchas: ["High confidence can mean nothing: if 80% of baskets contain milk, every rule ending in milk looks strong. Look at lift.", "Lift is unstable for rare items. Demand a minimum count.", "You're testing thousands of rules, so some will look strong by luck. Confirm them on another period.", "Together isn't because. Placing sauce near pasta may or may not raise sales; test it."],
  basics: [
    "With 1,000 products there are almost half a million pairs and 166 million triples. Apriori makes counting possible with one remark: a set can't be common unless every part of it is. If caviar is rare, no combination with caviar needs checking.",
    "So it counts single items, keeps the common ones, builds pairs only from those, then triples only from common pairs.",
  ],
  math: [
    R`$$ \text{support} = P(A\cap B) \qquad \text{confidence}(A\to B) = \frac{P(A\cap B)}{P(A)} \qquad \text{lift} = \frac{P(A\cap B)}{P(A)\,P(B)} $$`,
    "## By hand",
    R`Of 1,000 baskets, 400 have bread, 250 butter and 200 both. Support is $0.20$. Confidence of bread → butter is $200/400 = 0.50$, and of butter → bread $200/250 = 0.80$. Lift is $0.20/(0.40\times0.25) = 2.0$ in both directions.`,
    R`Now bread and milk: 800 baskets have milk, 320 have both. Confidence is $320/400 = 0.80$, which sounds strong, but lift is $0.32/(0.40\times0.80) = 1.0$. No link at all.`,
  ],
  run: [["mlxtend: Apriori", "https://colab.research.google.com/github/rasbt/mlxtend/blob/master/docs/sources/user_guide/frequent_patterns/apriori.ipynb"], ["mlxtend: association rules", "https://colab.research.google.com/github/rasbt/mlxtend/blob/master/docs/sources/user_guide/frequent_patterns/association_rules.ipynb"]],
  code: R`from itertools import combinations
import numpy as np
import pandas as pd

# Simulated baskets: pasta pulls in sauce, chips pull in salsa, milk is in most baskets anyway
rng = np.random.default_rng(0)
n = 5000
has = {i: rng.random(n) < p for i, p in {"pasta": .20, "chips": .15, "milk": .70, "bread": .40, "eggs": .30, "caviar": .004}.items()}
has["sauce"] = rng.random(n) < np.where(has["pasta"], .60, .08)
has["cheese"] = rng.random(n) < np.where(has["pasta"] & has["sauce"], .55, .12)
has["salsa"] = rng.random(n) < np.where(has["chips"], .50, .03)
df = pd.DataFrame(has)

def apriori(df, min_support, max_size=3):
    X = {c: df[c].to_numpy() for c in df}
    common = {frozenset([c]): v.mean() for c, v in X.items() if v.mean() >= min_support}
    level = list(common)
    for size in range(2, max_size + 1):
        bigger = {a | b for a, b in combinations(level, 2) if len(a | b) == size}
        bigger = [s for s in bigger if all(frozenset(p) in common for p in combinations(s, size - 1))]   # the shortcut
        level = []
        for s in bigger:
            support = np.logical_and.reduce([X[i] for i in s]).mean()
            if support >= min_support:
                common[s] = support; level.append(s)
    return common

common = apriori(df, min_support=0.02)
rows = [(" + ".join(sorted(a)), " + ".join(sorted(s - a)), sup, sup / common[a], sup / (common[a] * common[s - a]))
        for s, sup in common.items() if len(s) > 1
        for k in range(1, len(s)) for a in map(frozenset, combinations(sorted(s), k))]
rules = pd.DataFrame(rows, columns=["if", "then", "support", "confidence", "lift"]).round(2)
print(f"{len(common)} common sets, {len(rules)} rules\n")
single = rules[~rules["then"].str.contains("+", regex=False)]
print("what goes with pasta? milk has the highest confidence, but a lift of 1: it's in most baskets anyway")
print(single[single["if"] == "pasta"].sort_values("confidence", ascending=False).to_string(index=False))
print("\nstrongest links overall, by lift")
print(single.sort_values(["lift", "if"], ascending=[False, True]).head(4).to_string(index=False))`,
  docs: [["mlxtend: frequent patterns", "https://rasbt.github.io/mlxtend/user_guide/frequent_patterns/apriori/"]],
}
);
})();
