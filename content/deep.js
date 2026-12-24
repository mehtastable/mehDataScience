// Neural network basics, frameworks (scikit-learn, PyTorch, Keras, TensorFlow), deep learning and transformers.
// Same fields as every other entry, plus basics, math, alt and run (described in depth.js).
(function () {
const R = String.raw;
window.ENTRIES.push(
// ───────────────────────── Neural Network Basics ─────────────────────────
{
  id: "tensors",
  title: "Tensors, Shapes & Broadcasting",
  category: "Neural Network Basics",
  tags: ["tensor", "shape", "broadcasting", "matrix multiplication", "NumPy", "axis", "dtype", "linear algebra"],
  summary: "Every model is arithmetic on blocks of numbers. Most deep-learning bugs are shape bugs, so learning to read shapes pays off faster than anything else here.",
  when: ["Before writing or debugging any neural network.", "Whenever an error mentions 'size mismatch' or 'cannot broadcast'."],
  params: [["Shape", "Size along each axis. Images in PyTorch: (batch, channels, height, width); in Keras by default: (batch, height, width, channels)."], ["dtype", "float32 is standard for weights, int64 for class labels in PyTorch."], ["Matrix product @", "(a, b) @ (b, c) → (a, c). The inner sizes must match."], ["axis / dim", "The axis an operation removes: mean over axis 0 averages the rows together."]],
  pros: ["The same rules hold in NumPy, PyTorch, TensorFlow and JAX."],
  cons: ["Broadcasting can hide a mistake by producing a valid result of the wrong shape."],
  gotchas: ["(n,) minus (n, 1) gives (n, n), not (n,). This silently ruins loss functions. Compare shapes before subtracting.", "reshape keeps the order of the numbers; transpose changes it. Swapping one for the other scrambles images without an error.", "A slice is often a view: editing it edits the original."],
  basics: [
    "A scalar has no axes, a vector has one, a matrix two, and a batch of color images four. A tensor is the general name for all of them.",
    "Broadcasting stretches axes of size 1 so that arrays of different shapes can combine. Line the shapes up from the right: two sizes fit if they're equal or one of them is 1.",
  ],
  math: [
    R`$$ (AB)_{ij} = \sum_k A_{ik}B_{kj} $$`,
    "## By hand",
    R`$$ \begin{pmatrix}1&2\\3&4\end{pmatrix}\begin{pmatrix}5\\6\end{pmatrix} = \begin{pmatrix}1\cdot5+2\cdot6\\3\cdot5+4\cdot6\end{pmatrix} = \begin{pmatrix}17\\39\end{pmatrix} $$`,
    "## A layer is a matrix product",
    R`$$ \underbrace{X}_{(32,\,10)}\ \underbrace{W}_{(10,\,64)}+\underbrace{b}_{(64)} = \underbrace{Z}_{(32,\,64)} $$`,
    "32 rows with 10 features become 32 rows with 64 features, and b is broadcast across the rows.",
  ],
  run: [["PyTorch: Tensors", "https://docs.pytorch.org/tutorials/beginner/basics/tensorqs_tutorial.html"], ["TensorFlow: Introduction to Tensors", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/guide/tensor.ipynb"], ["NumPy: broadcasting", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/02.05-Computation-on-arrays-broadcasting.ipynb"]],
  code: R`import numpy as np

X = np.arange(6.0).reshape(2, 3)               # 2 rows, 3 features
print("X\n", X)
print("mean over axis 0 (per feature):", X.mean(axis=0), " axis 1 (per row):", X.mean(axis=1))

# Broadcasting: (2, 3) - (3,) lines up from the right
print("centered\n", X - X.mean(axis=0))

# A dense layer: (rows, in) @ (in, out) + (out,)
rng = np.random.default_rng(0)
W, b = rng.normal(size=(3, 4)), np.zeros(4)
print("layer output shape:", (X @ W + b).shape)

# The classic silent bug
y_true, y_pred = np.ones(5), np.ones((5, 1))
print("\n(5,) - (5, 1) has shape", (y_true - y_pred).shape, "<- 25 numbers, not 5")
print("fixed:", (y_true - y_pred.squeeze(1)).shape)

# reshape is not transpose
A = np.array([[1, 2, 3], [4, 5, 6]])
print("\nreshape(3, 2):", A.reshape(3, 2).tolist(), "  transpose:", A.T.tolist())

# einsum names the axes: a batch of matrix products
print("batched product:", np.einsum("bij,bjk->bik", np.ones((8, 2, 3)), np.ones((8, 3, 4))).shape)`,
  docs: [["NumPy: broadcasting", "https://numpy.org/doc/stable/user/basics.broadcasting.html"], ["PyTorch: broadcasting semantics", "https://docs.pytorch.org/docs/stable/notes/broadcasting.html"]],
},
{
  id: "gradient-descent",
  title: "Gradient Descent",
  category: "Neural Network Basics",
  tags: ["gradient descent", "SGD", "learning rate", "optimization", "loss", "mini-batch", "derivative"],
  summary: "How nearly every neural network learns: measure which way the error goes up, step the other way, repeat.",
  when: ["Models with no direct formula for the best weights.", "Datasets too large to process in one go (mini-batches)."],
  params: [["Learning rate", "Step size. Too small crawls, too large bounces or blows up. The first thing to tune."], ["Batch size", "Rows per step. Small batches are noisy but make many steps per pass."], ["Epoch", "One pass over the training data."], ["Momentum", "Keeps some of the last step's direction. Smooths the path through narrow valleys."]],
  pros: ["Works for any model you can differentiate.", "Cost per step doesn't depend on the size of the dataset."],
  cons: ["Needs a well-chosen step size.", "Slow when features have very different scales."],
  gotchas: ["Standardize the inputs. It often helps more than a smarter optimizer.", "Loss becomes NaN → the learning rate is too high (or there's a log of zero).", "Shuffle every epoch. Batches sorted by class pull the weights back and forth."],
  basics: [
    "Picture standing on a hillside in fog. You can't see the valley, but you can feel the slope under your feet. Step downhill, feel again, repeat. The loss is your height, the weights are your position, and the gradient is the slope.",
    "Computing the slope from all the data is exact but slow. A random batch of 32 or 128 rows gives a rough slope for a tiny fraction of the cost, and many rough steps beat a few exact ones.",
  ],
  math: [
    R`$$ w \leftarrow w-\eta\,\nabla_wL(w) $$`,
    "## By hand",
    R`$L(w) = (w-3)^2$ has gradient $2(w-3)$. Start at $w = 0$ with $\eta = 0.1$:`,
    R`$0 \to 0.6 \to 1.08 \to 1.464 \to \dots \to 3$. Each step removes 20% of the remaining distance.`,
    R`The distance is multiplied by $1-2\eta$ each step. At $\eta = 0.5$ it arrives in one step; at $\eta = 1$ it bounces between 0 and 6 forever; above that it diverges.`,
    "## For linear regression",
    R`$$ L = \frac1n\lVert Xw-y\rVert^2, \qquad \nabla L = \frac2nX^\top(Xw-y) $$`,
  ],
  run: [["scikit-learn: SGD: convex loss functions", "https://scikit-learn.org/stable/auto_examples/linear_model/plot_sgd_loss_functions.html"], ["Gradient descent by hand (Géron)", "https://colab.research.google.com/github/ageron/handson-ml3/blob/main/04_training_linear_models.ipynb"], ["TensorFlow: Quickstart for the TensorFlow Core APIs", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/guide/core/quickstart_core.ipynb"]],
  code: R`import numpy as np

# One weight: the learning rate decides everything
grad = lambda w: 2 * (w - 3)                                # slope of (w - 3)^2
for lr in (0.01, 0.1, 0.9, 1.05):
    w = 0.0
    for _ in range(25):
        w -= lr * grad(w)
    print(f"learning rate {lr:4}: after 25 steps w = {w:9.3f}   (best is 3)")

# Linear regression: all the data per step, or mini-batches?
rng = np.random.default_rng(0)
n = 2000
X = np.c_[np.ones(n), rng.normal(size=(n, 2))]
true_w = np.array([1.0, 2.0, -3.0])
y = X @ true_w + rng.normal(0, 0.5, n)

def train(batch, epochs, lr=0.05):
    w, steps = np.zeros(3), 0
    for _ in range(epochs):
        order = rng.permutation(n)
        for i in range(0, n, batch):
            rows = order[i:i + batch]
            w -= lr * 2 / len(rows) * X[rows].T @ (X[rows] @ w - y[rows])
            steps += 1
    return w, steps

for name, batch in [("full batch", n), ("mini-batch of 50", 50)]:
    w, steps = train(batch, epochs=3)
    print(f"{name:17s} 3 epochs = {steps:3d} steps -> w = {np.round(w, 2)}")
print("least squares, exact:             w =", np.round(np.linalg.lstsq(X, y)[0], 2))`,
  docs: [["Dive into Deep Learning: gradient descent", "https://d2l.ai/chapter_optimization/gd.html"], ["scikit-learn: stochastic gradient descent", "https://scikit-learn.org/stable/modules/sgd.html"]],
},
{
  id: "backprop",
  title: "Backpropagation from Scratch",
  category: "Neural Network Basics",
  tags: ["backpropagation", "chain rule", "neural network from scratch", "NumPy", "autograd", "gradient check"],
  summary: "A complete neural network in NumPy, with no framework. Backpropagation is the chain rule applied from the output back to the input, reusing work along the way.",
  when: ["Once, to understand what loss.backward() does.", "When you write a custom layer or loss and need to check its gradient."],
  params: [["Forward pass", "Compute and store each layer's output."], ["Backward pass", "Pass the error signal back, layer by layer."], ["Gradient check", "Compare with a numerical slope. They should agree to about 7 digits."]],
  pros: ["All gradients for roughly the cost of one more forward pass, however many weights there are."],
  cons: ["Every intermediate output must be kept, which is why training needs far more memory than predicting."],
  gotchas: ["Don't start with all weights at zero: every hidden unit would get the same gradient and stay identical.", "Frameworks do this for you. Write it by hand to learn, not to ship."],
  basics: [
    "The question is always: if I nudge this weight, how much does the loss change? A weight in the first layer acts through everything after it, so its effect is a product of the effects along the way.",
    "Working backwards means each layer needs only the signal from the layer after it, plus what it stored on the way forward. The recipe for one layer is the same for every layer, so depth is just repetition.",
  ],
  math: [
    R`Forward, for one hidden layer: $z_1 = XW_1+b_1,\ \ h = \tanh(z_1),\ \ z_2 = hW_2+b_2,\ \ p = \sigma(z_2)$.`,
    "Backward, starting from log loss:",
    R`$$ \delta_2 = \frac{p-y}{n} \qquad \frac{\partial L}{\partial W_2} = h^\top\delta_2 \qquad \delta_1 = (\delta_2W_2^\top)\odot(1-h^2) \qquad \frac{\partial L}{\partial W_1} = X^\top\delta_1 $$`,
    R`$1-h^2$ is the slope of tanh. Each $\delta$ is built from the one after it.`,
    "## By hand: two weights in a row",
    R`$x = 2$, $w_1 = 0.5$, $w_2 = 3$, target $y = 4$, no activation. Forward: $h = w_1x = 1$, $\hat y = w_2h = 3$, $L = (\hat y-y)^2 = 1$.`,
    R`$$ \frac{\partial L}{\partial\hat y} = 2(3-4) = -2 \qquad \frac{\partial L}{\partial w_2} = -2\cdot h = -2 \qquad \frac{\partial L}{\partial w_1} = -2\cdot w_2\cdot x = -12 $$`,
    R`Step with $\eta = 0.01$: $w_1 = 0.62$, $w_2 = 3.02$, and $\hat y = 3.74$, closer to 4.`,
  ],
  run: [["micrograd: autograd from scratch (Karpathy)", "https://colab.research.google.com/github/karpathy/nn-zero-to-hero/blob/master/lectures/micrograd/micrograd_lecture_second_half_roughly.ipynb"], ["PyTorch: Automatic Differentiation with torch.autograd", "https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html"], ["TensorFlow: Introduction to gradients and automatic differentiation", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/guide/autodiff.ipynb"]],
  code: R`import numpy as np
from sklearn.datasets import make_moons
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(0)
X, y = make_moons(600, noise=0.2, random_state=0)
X_tr, X_te, y_tr, y_te = train_test_split(X, y[:, None].astype(float), random_state=0)

W1, b1 = rng.normal(0, 0.5, (2, 16)), np.zeros(16)          # small random start, not zeros
W2, b2 = rng.normal(0, 0.5, (16, 1)), np.zeros(1)
params = [W1, b1, W2, b2]

def forward(X):
    h = np.tanh(X @ W1 + b1)
    return h, 1 / (1 + np.exp(-(h @ W2 + b2)))

def loss(X, y):
    p = np.clip(forward(X)[1], 1e-12, 1 - 1e-12)
    return -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))

def backward(X, y):
    h, p = forward(X)
    d2 = (p - y) / len(X)                                   # error at the output
    d1 = (d2 @ W2.T) * (1 - h**2)                           # sent back through W2 and tanh
    return [X.T @ d1, d1.sum(0), h.T @ d2, d2.sum(0)]

# Gradient check: nudge one weight and compare slopes
g, eps = backward(X_tr, y_tr)[0][1, 3], 1e-5
W1[1, 3] += eps; up = loss(X_tr, y_tr)
W1[1, 3] -= 2 * eps; down = loss(X_tr, y_tr)
W1[1, 3] += eps
print(f"backprop {g:.8f}   numerical {(up - down) / (2 * eps):.8f}")

for epoch in range(3001):
    for p, g in zip(params, backward(X_tr, y_tr)):
        p -= 0.5 * g                                        # in place, so W1, b1, W2, b2 change
    if epoch % 1000 == 0:
        acc = ((forward(X_te)[1] > 0.5) == y_te).mean()
        print(f"epoch {epoch:4d}: training loss {loss(X_tr, y_tr):.3f}, test accuracy {acc:.3f}")`,
  docs: [["Dive into Deep Learning: backpropagation", "https://d2l.ai/chapter_multilayer-perceptrons/backprop.html"], ["PyTorch: automatic differentiation", "https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html"]],
},
{
  id: "activations-losses",
  title: "Activation & Loss Functions",
  category: "Neural Network Basics",
  tags: ["activation", "ReLU", "GELU", "sigmoid", "softmax", "tanh", "cross-entropy", "loss function", "logits"],
  summary: "Activations let layers bend; the loss defines what the network is trying to do. The output layer and the loss come in matched pairs.",
  when: ["Hidden layers → ReLU, or GELU in transformers.", "One number → no activation, with MSE, MAE or Huber.", "Yes/no → one output, binary cross-entropy.", "One of K classes → K outputs, softmax cross-entropy.", "Several labels at once → K outputs, binary cross-entropy on each."],
  params: [["Logits", "Raw outputs before sigmoid or softmax."], ["from_logits=True (Keras) / CrossEntropyLoss (PyTorch)", "Give the loss raw logits. It applies softmax itself, more accurately."], ["Huber", "Squared near zero, absolute further out. Less sensitive to outliers than MSE."], ["label_smoothing", "Softens targets to discourage overconfidence."]],
  pros: ["The right pair gives a clean gradient: prediction minus target."],
  cons: ["Sigmoid and tanh flatten at both ends, so deep stacks of them learn slowly."],
  gotchas: ["Applying softmax yourself and then CrossEntropyLoss applies it twice. Training still runs, just badly.", "PyTorch's CrossEntropyLoss takes class numbers (int64), not one-hot vectors, in the usual case.", "ReLU units stuck below zero output nothing and stop learning. A lower learning rate or leaky ReLU helps."],
  basics: [
    "A stack of linear layers with nothing between them is still one linear function. An activation such as ReLU, which simply cuts off negatives, is enough to let the network build curves out of straight pieces.",
    "The loss turns 'how wrong was that?' into a number with a slope. Cross-entropy is the usual choice for classes because it keeps pushing hard when the model is confidently wrong, where squared error goes flat.",
  ],
  math: [
    R`$$ \text{ReLU}(z) = \max(0,z) \qquad \sigma(z) = \frac1{1+e^{-z}} \qquad \text{softmax}(z)_k = \frac{e^{z_k}}{\sum_je^{z_j}} $$`,
    R`Slopes: ReLU 0 or 1; $\sigma'(z) = \sigma(z)(1-\sigma(z)) \le 0.25$. Ten sigmoid layers can shrink a gradient by $0.25^{10} \approx 10^{-6}$.`,
    R`$$ L = -\ln\text{softmax}(z)_y \qquad \frac{\partial L}{\partial z_k} = p_k-\mathbb 1[k=y] $$`,
    "## By hand",
    R`Logits $(2, 1, 0)$ give $e^z = (7.39, 2.72, 1)$ and $p = (0.665, 0.245, 0.090)$. If the first class is right, the loss is $-\ln0.665 = 0.408$ and the gradient is $(-0.335, 0.245, 0.090)$: push the first score up and the others down.`,
    "## A sanity check for any classifier",
    R`An untrained model with $K$ classes should start near $\ln K$: 2.30 for 10 classes.`,
  ],
  run: [["PyTorch: Optimizing Model Parameters", "https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html"], ["Keras: Training & evaluation with the built-in methods", "https://keras.io/guides/training_with_built_in_methods/"]],
  code: R`import numpy as np

z = np.array([-5.0, -1.0, 0.0, 1.0, 5.0])
sig = 1 / (1 + np.exp(-z))
print("z            ", z)
print("ReLU         ", np.maximum(0, z), " slope", (z > 0).astype(int))
print("sigmoid      ", sig.round(3), " slope", (sig * (1 - sig)).round(3))
print("tanh         ", np.tanh(z).round(3), " slope", (1 - np.tanh(z) ** 2).round(3))

def softmax(z):
    z = z - z.max(axis=-1, keepdims=True)                  # same answer, no overflow
    return np.exp(z) / np.exp(z).sum(axis=-1, keepdims=True)

logits, true = np.array([2.0, 1.0, 0.0]), 0
p = softmax(logits)
print("\nprobabilities", p.round(3), " loss", (-np.log(p[true])).round(3), " gradient", (p - np.eye(3)[true]).round(3))

# Confidently wrong: cross-entropy keeps pushing, squared error on a sigmoid gives up
print("\nlogit   P(yes)   cross-entropy slope   squared-error slope   (the true answer is yes)")
for z in (0.0, -3.0, -8.0):
    p = 1 / (1 + np.exp(-z))
    print(f"{z:5.1f} {p:8.4f} {p - 1:15.4f} {2 * (p - 1) * p * (1 - p):21.4f}")

print("\nsoftmax applied twice:", softmax(softmax(logits)).round(3), "<- flattened, so learning slows")`,
  docs: [["PyTorch: CrossEntropyLoss", "https://docs.pytorch.org/docs/stable/generated/torch.nn.CrossEntropyLoss.html"], ["Keras: losses", "https://keras.io/api/losses/"]],
},
{
  id: "optimizers",
  title: "Optimizers & Learning-Rate Schedules",
  category: "Neural Network Basics",
  tags: ["Adam", "AdamW", "SGD", "momentum", "learning rate schedule", "warmup", "cosine", "gradient clipping"],
  summary: "Refinements of gradient descent that adapt the step to each weight and to the stage of training. AdamW with warmup and a decaying rate is a safe default.",
  when: ["Default → AdamW, learning rate 1e-3 from scratch, around 1e-5 to 5e-5 when fine-tuning a transformer.", "Image models with a long budget → SGD with momentum 0.9 is still strong.", "Transformers → AdamW, warmup, cosine or linear decay, gradient clipping."],
  params: [["lr", "The most important number. Try 3e-4, 1e-3 and 3e-3 first."], ["betas (Adam)", "Memory of past gradients (0.9) and past squares (0.999). Rarely changed."], ["weight_decay", "Pulls weights toward zero; 0.01 to 0.1 for AdamW."], ["Warmup", "Raise the rate over the first few percent of steps."], ["clip_grad_norm_", "Caps the size of the whole gradient. 1.0 is typical."]],
  pros: ["Adam works reasonably with little tuning.", "A schedule usually improves the final score at no cost."],
  cons: ["More settings that interact with batch size and model."],
  gotchas: ["Changed the batch size? Retune the learning rate.", "In PyTorch, call scheduler.step() after optimizer.step(), and once per batch or per epoch to match how you set it up.", "Weight decay in plain Adam isn't the same as in AdamW. Use AdamW.", "Compare optimizers only after tuning each one's learning rate."],
  basics: [
    "Plain gradient descent uses one step size for every weight. Momentum averages recent gradients, so consistent directions speed up and zigzags cancel. Adam also tracks how large each weight's gradients usually are and divides by it, so every weight moves at a sensible pace.",
    "Large steps are useful early and harmful late. Schedules start small (warmup, while Adam's averages settle), go large, then shrink so the weights can settle.",
  ],
  math: [
    R`$$ m_t = \beta_1m_{t-1}+(1-\beta_1)g_t \qquad v_t = \beta_2v_{t-1}+(1-\beta_2)g_t^2 $$`,
    R`$$ \hat m = \frac{m_t}{1-\beta_1^t} \qquad \hat v = \frac{v_t}{1-\beta_2^t} \qquad w \leftarrow w-\eta\left(\frac{\hat m}{\sqrt{\hat v}+\epsilon}+\lambda w\right) $$`,
    R`The last term is AdamW's weight decay, kept out of the gradient averages.`,
    "## By hand: the first step",
    R`Gradient $g = 0.02$: $m = 0.002$ and $v = 4\times10^{-7}$. After correction $\hat m = 0.02$ and $\hat v = 0.0004$, so the ratio is $0.02/0.02 = 1$ and the step is $\eta$. With $g = 200$ the first step is also $\eta$: the size of the gradient cancels out.`,
    "## Cosine schedule",
    R`$$ \eta_t = \tfrac12\eta_{\max}\left(1+\cos\frac{\pi t}{T}\right) $$`,
    R`From 0.001: still 0.00085 a quarter of the way through, 0.0005 at half, 0.00015 at three quarters.`,
  ],
  run: [["PyTorch: Optimizing Model Parameters", "https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html"], ["TensorFlow: Optimizers with Core APIs", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/guide/core/optimizers_core.ipynb"], ["Training deep networks (Géron)", "https://colab.research.google.com/github/ageron/handson-ml3/blob/main/11_training_deep_neural_networks.ipynb"]],
  code: R`import math
import torch

# A narrow valley: steep in one direction, almost flat in the other
def loss_fn(w):
    return 0.5 * (w[0] ** 2 + 100 * w[1] ** 2)

makers = {
    "SGD":            lambda p: torch.optim.SGD(p, lr=0.015),
    "SGD + momentum": lambda p: torch.optim.SGD(p, lr=0.015, momentum=0.9),
    "Adam":           lambda p: torch.optim.Adam(p, lr=0.3),
}
print("loss after    10 steps    50 steps   200 steps")
for name, make in makers.items():
    w = torch.tensor([10.0, 1.0], requires_grad=True)
    opt, out = make([w]), []
    for step in range(1, 201):
        opt.zero_grad()
        loss_fn(w).backward()
        opt.step()
        if step in (10, 50, 200):
            out.append(loss_fn(w).item())
    print(f"{name:15s}" + "".join(f"{v:12.2e}" for v in out))

# Warmup, then cosine decay, with clipping: the usual transformer recipe
steps, warmup = 1000, 100
def factor(t):
    if t < warmup:
        return (t + 1) / warmup
    return 0.5 * (1 + math.cos(math.pi * (t - warmup) / (steps - warmup)))

model = torch.nn.Linear(10, 1)
opt = torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=0.01)
sched = torch.optim.lr_scheduler.LambdaLR(opt, factor)
rates = []
for t in range(steps):
    loss = model(torch.randn(32, 10)).pow(2).mean()
    opt.zero_grad(); loss.backward()
    torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
    rates.append(opt.param_groups[0]["lr"])
    opt.step(); sched.step()                                 # the scheduler goes after the optimizer
print("\nlearning rate at step", {t: float(f"{rates[t]:.1e}") for t in (0, 50, 100, 550, 999)})`,
  docs: [["PyTorch: torch.optim", "https://docs.pytorch.org/docs/stable/optim.html"], ["Adam (Kingma & Ba, 2014)", "https://arxiv.org/abs/1412.6980"], ["Decoupled weight decay, AdamW (Loshchilov & Hutter, 2017)", "https://arxiv.org/abs/1711.05101"]],
},

// ───────────────────────── Frameworks ─────────────────────────
{
  id: "ml-frameworks",
  title: "scikit-learn, PyTorch, Keras, TensorFlow or JAX?",
  category: "Frameworks",
  tags: ["scikit-learn", "PyTorch", "TensorFlow", "Keras", "JAX", "framework", "comparison", "library"],
  summary: "What each library is for, and the same classifier written in three of them so you can compare.",
  when: ["Tables → scikit-learn, plus XGBoost or LightGBM.", "Deep learning, research, LLMs → PyTorch. Most published models and Hugging Face code use it.", "Neural networks with the least code → Keras 3, which runs on TensorFlow, PyTorch or JAX.", "An existing TensorFlow system, or phones and small devices → TensorFlow with LiteRT.", "Large-scale research on TPUs, heavy numerical work → JAX."],
  params: [["scikit-learn", "fit / predict / transform. Classic ML, preprocessing, metrics. CPU first."], ["PyTorch", "You write the training loop. Runs line by line, so it's easy to debug."], ["Keras", "compile / fit / evaluate. The loop is written for you."], ["TensorFlow", "The engine under many Keras models. Graphs, data pipelines, deployment tools."], ["JAX", "NumPy plus automatic gradients and compilation. Functions without side effects."]],
  pros: ["The ideas transfer. After one, the others are mostly new names."],
  cons: ["Mixing them in one project means two large installs and conflicting versions."],
  gotchas: ["Don't start with a neural network on a small table. Try scikit-learn first.", "Keras picks its backend when it's imported. Set the KERAS_BACKEND environment variable before that.", "Old tutorials mix tf.keras and Keras 3, whose APIs differ in places. Check the date."],
  basics: [
    "All of them do three jobs: hold arrays, compute gradients (scikit-learn hides this) and run on faster hardware. They differ in how much they do for you and how much they let you change.",
    "A reasonable order to learn them: scikit-learn for the workflow, Keras for a first network, PyTorch when you need to change what happens inside.",
  ],
  run: [["PyTorch: Quickstart", "https://docs.pytorch.org/tutorials/beginner/basics/quickstart_tutorial.html"], ["TensorFlow: TensorFlow 2 quickstart for beginners", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/quickstart/beginner.ipynb"], ["Keras: Introduction to Keras for engineers", "https://keras.io/getting_started/intro_to_keras_for_engineers/"], ["scikit-learn: Compare Stochastic learning strategies for MLPClassifier", "https://scikit-learn.org/stable/auto_examples/neural_networks/plot_mlp_training_curves.html"]],
  code: R`# One problem, three libraries: classify 8x8 handwritten digits
import keras
import torch
from sklearn.datasets import load_digits
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

X, y = load_digits(return_X_y=True)
X = (X / 16.0).astype("float32")
X_tr, X_te, y_tr, y_te = train_test_split(X, y, stratify=y, random_state=0)

# scikit-learn: pick a model, call fit
clf = LogisticRegression(max_iter=1000).fit(X_tr, y_tr)
print("scikit-learn (logistic):", round(clf.score(X_te, y_te), 3))

# Keras: describe the layers, choose a loss, call fit
keras.utils.set_random_seed(0)
km = keras.Sequential([keras.Input(shape=(64,)), keras.layers.Dense(64, activation="relu"), keras.layers.Dense(10)])
km.compile(optimizer=keras.optimizers.Adam(3e-3),
           loss=keras.losses.SparseCategoricalCrossentropy(from_logits=True), metrics=["accuracy"])
km.fit(X_tr, y_tr, epochs=30, batch_size=64, verbose=0)
print("Keras (one hidden layer):", round(km.evaluate(X_te, y_te, verbose=0)[1], 3))

# PyTorch: same network, and the loop is yours
torch.manual_seed(0)
xt, yt = torch.from_numpy(X_tr), torch.from_numpy(y_tr)
pm = torch.nn.Sequential(torch.nn.Linear(64, 64), torch.nn.ReLU(), torch.nn.Linear(64, 10))
opt = torch.optim.Adam(pm.parameters(), lr=3e-3)
for epoch in range(30):
    for idx in torch.randperm(len(xt)).split(64):
        loss = torch.nn.functional.cross_entropy(pm(xt[idx]), yt[idx])
        opt.zero_grad(); loss.backward(); opt.step()
with torch.no_grad():
    acc = (pm(torch.from_numpy(X_te)).argmax(1) == torch.from_numpy(y_te)).float().mean()
print("PyTorch (same network): ", round(acc.item(), 3))`,
  docs: [["scikit-learn: getting started", "https://scikit-learn.org/stable/getting_started.html"], ["PyTorch: Learn the Basics", "https://docs.pytorch.org/tutorials/beginner/basics/intro.html"], ["Keras 3", "https://keras.io/keras_3/"], ["TensorFlow tutorials", "https://www.tensorflow.org/tutorials"], ["JAX documentation", "https://docs.jax.dev/en/latest/"]],
},
{
  id: "sklearn-api",
  title: "scikit-learn: How the API Works",
  category: "Frameworks",
  tags: ["scikit-learn", "sklearn", "estimator", "fit", "predict", "transform", "pipeline", "custom transformer"],
  summary: "Every scikit-learn object follows the same few rules. Learn them once and all of its models, scalers and search tools work the same way, including the ones you write.",
  when: ["Any classic ML on tables.", "Wrapping your own preprocessing so it works inside pipelines and cross-validation."],
  params: [["fit(X, y)", "Learn from data. Returns self."], ["predict / predict_proba", "Labels or numbers / class probabilities."], ["transform", "Changed features, using what fit learned."], ["name_ (trailing underscore)", "Something learned by fit: coef_, classes_, feature_importances_."], ["get_params / set_params", "How GridSearchCV reaches settings: step__param, with two underscores."]],
  pros: ["One interface for everything.", "Sensible defaults and excellent documentation."],
  cons: ["Data must fit in memory.", "Neural networks are basic and CPU only."],
  gotchas: ["fit_transform on training data, transform only on test data.", "In your own class, __init__ may only store its arguments. Checks and learning go in fit, or cloning breaks.", "X must be 2D: use X[['col']] or reshape(-1, 1) for a single feature."],
  basics: [
    "There are three kinds of object: transformers change the features, predictors make predictions, and meta-estimators (Pipeline, GridSearchCV, StackingClassifier) wrap the others and behave like a single model.",
    "Settings you choose go in the constructor; anything learned gets a trailing underscore. That separation is what lets cross-validation make a clean copy for each fold.",
  ],
  run: [["scikit-learn: Pipelining: chaining a PCA and a logistic regression", "https://scikit-learn.org/stable/auto_examples/compose/plot_digits_pipe.html"], ["scikit-learn: Displaying Pipelines", "https://scikit-learn.org/stable/auto_examples/miscellaneous/plot_pipeline_display.html"], ["Introducing scikit-learn", "https://colab.research.google.com/github/jakevdp/PythonDataScienceHandbook/blob/master/notebooks/05.02-Introducing-Scikit-Learn.ipynb"]],
  code: R`import numpy as np
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.datasets import load_diabetes
from sklearn.linear_model import Ridge
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

class ClipOutliers(TransformerMixin, BaseEstimator):
    """Limit each feature to a range learned from the training data."""
    def __init__(self, tail=0.01):
        self.tail = tail                                     # only store settings here
    def fit(self, X, y=None):
        self.low_, self.high_ = np.quantile(X, [self.tail, 1 - self.tail], axis=0)
        self.n_features_in_ = X.shape[1]
        return self
    def transform(self, X):
        return np.clip(X, self.low_, self.high_)

X, y = load_diabetes(return_X_y=True)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, random_state=0)

pipe = Pipeline([("clip", ClipOutliers()), ("scale", StandardScaler()), ("model", Ridge())])
search = GridSearchCV(pipe, {"clip__tail": [0.0, 0.01, 0.05],          # your own setting is tunable too
                             "model__alpha": [0.1, 1, 10, 100]}, cv=5).fit(X_tr, y_tr)
print("best settings:", search.best_params_)
print(f"test R²: {search.score(X_te, y_te):.3f}")
print("learned by fit (coef_):", search.best_estimator_["model"].coef_.round(1))`,
  docs: [["scikit-learn: getting started", "https://scikit-learn.org/stable/getting_started.html"], ["scikit-learn: developing estimators", "https://scikit-learn.org/stable/developers/develop.html"]],
},
{
  id: "pytorch-workflow",
  title: "PyTorch: A Complete Training Script",
  category: "Frameworks",
  tags: ["PyTorch", "training loop", "Dataset", "DataLoader", "checkpoint", "early stopping", "GPU", "device", "nn.Module"],
  summary: "A template with everything a real run needs: device selection, a Dataset, a module, validation, early stopping, and saving the best weights.",
  when: ["Starting any PyTorch project.", "You have a loop that works and need to make it dependable."],
  params: [["Dataset / DataLoader", "Dataset returns one item; DataLoader batches and shuffles them."], ["nn.Module", "Layers in __init__, computation in forward."], ["model.train() / model.eval()", "Turns dropout and batch-norm updates on / off."], ["torch.inference_mode()", "No gradient tracking: faster, less memory."], ["state_dict()", "The weights. Save this, not the whole model object."], ["torch.compile(model)", "Can speed up training. Add it once everything works."]],
  pros: ["Ordinary Python: print and debug anywhere.", "The largest collection of published models and examples."],
  cons: ["You write, and can get wrong, what Keras does for you."],
  gotchas: ["Forgetting zero_grad() adds up gradients from every batch.", "Model and data must be on the same device.", "loss.item() before storing a loss. Keeping the tensor keeps its whole graph in memory.", "On Apple silicon the device is 'mps'."],
  basics: [
    "Three objects do the work: a DataLoader hands out batches, a Module turns inputs into predictions, and an optimizer changes the module's weights. The loop connects them.",
    "Validate after each epoch, keep a copy of the best weights, and stop when they haven't improved for a while. Then load the best copy, not the last one, and touch the test set once.",
  ],
  run: [["PyTorch: Quickstart", "https://docs.pytorch.org/tutorials/beginner/basics/quickstart_tutorial.html"], ["PyTorch: Training with PyTorch", "https://docs.pytorch.org/tutorials/beginner/introyt/trainingyt.html"], ["PyTorch: Saving and Loading Models", "https://docs.pytorch.org/tutorials/beginner/saving_loading_models.html"]],
  code: R`import copy
import torch
from torch import nn
from torch.utils.data import DataLoader, Dataset
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split

torch.manual_seed(0)
device = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"

class Digits(Dataset):
    def __init__(self, X, y):
        self.X, self.y = torch.tensor(X / 16.0, dtype=torch.float32), torch.tensor(y)
    def __len__(self):
        return len(self.X)
    def __getitem__(self, i):
        return self.X[i], self.y[i]

class Net(nn.Module):
    def __init__(self, hidden=128, dropout=0.2):
        super().__init__()
        self.layers = nn.Sequential(nn.Linear(64, hidden), nn.ReLU(), nn.Dropout(dropout), nn.Linear(hidden, 10))
    def forward(self, x):
        return self.layers(x)

X, y = load_digits(return_X_y=True)
X_tr, X_rest, y_tr, y_rest = train_test_split(X, y, test_size=0.4, stratify=y, random_state=0)
X_va, X_te, y_va, y_te = train_test_split(X_rest, y_rest, test_size=0.5, stratify=y_rest, random_state=0)
train_dl = DataLoader(Digits(X_tr, y_tr), batch_size=64, shuffle=True)
val_dl, test_dl = (DataLoader(Digits(a, b), batch_size=256) for a, b in ((X_va, y_va), (X_te, y_te)))

model = Net().to(device)
opt = torch.optim.AdamW(model.parameters(), lr=3e-3)
loss_fn = nn.CrossEntropyLoss()

def evaluate(dl):
    model.eval()
    loss = correct = n = 0
    with torch.inference_mode():
        for xb, yb in dl:
            xb, yb = xb.to(device), yb.to(device)
            out = model(xb)
            loss += loss_fn(out, yb).item() * len(xb)
            correct += (out.argmax(1) == yb).sum().item()
            n += len(xb)
    return loss / n, correct / n

best_loss, best_state, best_epoch, patience = float("inf"), None, 0, 8
for epoch in range(1, 201):
    model.train()
    for xb, yb in train_dl:
        xb, yb = xb.to(device), yb.to(device)
        opt.zero_grad()
        loss_fn(model(xb), yb).backward()
        opt.step()
    val_loss, val_acc = evaluate(val_dl)
    if val_loss < best_loss:
        best_loss, best_epoch, best_state = val_loss, epoch, copy.deepcopy(model.state_dict())
    elif epoch - best_epoch >= patience:
        print(f"stopped at epoch {epoch}; best was {best_epoch}")
        break

torch.save({"weights": best_state, "hidden": 128, "epoch": best_epoch}, "best.pt")
ckpt = torch.load("best.pt", weights_only=True)               # weights_only: never run code from a file
model.load_state_dict(ckpt["weights"])
print(f"validation loss {best_loss:.3f}, test accuracy {evaluate(test_dl)[1]:.3f}")`,
  docs: [["PyTorch: Learn the Basics", "https://docs.pytorch.org/tutorials/beginner/basics/intro.html"], ["PyTorch: performance tuning guide", "https://docs.pytorch.org/tutorials/recipes/recipes/tuning_guide.html"]],
},
{
  id: "keras-workflow",
  title: "Keras: Build, Train, Save",
  category: "Frameworks",
  tags: ["Keras", "TensorFlow", "fit", "callbacks", "functional API", "EarlyStopping", "neural network"],
  summary: "Describe the layers, choose a loss, call fit. Callbacks add early stopping and checkpoints, and the functional API covers networks that aren't a straight line.",
  when: ["Standard networks with the least code.", "You want to be able to switch between TensorFlow, PyTorch and JAX."],
  params: [["Sequential / functional", "A plain stack / any graph: several inputs, branches, skip connections."], ["compile", "Optimizer, loss, metrics."], ["fit", "epochs, batch_size, validation_data, callbacks."], ["Normalization layer", "adapt() learns the mean and variance, and the scaling ships inside the model."], ["model.save('m.keras')", "One file with architecture and weights."]],
  pros: ["Short and readable.", "Good defaults, progress reporting and callbacks built in."],
  cons: ["Unusual training procedures need a custom train_step."],
  gotchas: ["validation_split takes the last rows without shuffling. Shuffle first or pass validation_data.", "EarlyStopping keeps the last weights unless restore_best_weights=True.", "If the last layer has no activation, the loss needs from_logits=True."],
  basics: [
    "Keras separates three decisions: the architecture (layers), the goal (loss and metrics) and the training run (epochs, batch size, callbacks). fit() is the PyTorch loop, already written.",
    "The functional API treats layers as functions you call on tensors: x = Dense(32)(x). That makes branches and skip connections easy to write.",
  ],
  run: [["Keras: The Functional API", "https://keras.io/guides/functional_api/"], ["Keras: Training & evaluation with the built-in methods", "https://keras.io/guides/training_with_built_in_methods/"], ["TensorFlow: Basic regression: Predict fuel efficiency", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/keras/regression.ipynb"], ["TensorFlow: Save and load models", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/keras/save_and_load.ipynb"]],
  code: R`import keras
import numpy as np
from keras import layers
from sklearn.datasets import load_diabetes
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split

keras.utils.set_random_seed(0)
X, y = load_diabetes(return_X_y=True, scaled=False)
X, y = X.astype("float32"), y.astype("float32")
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=0)
X_tr, X_va, y_tr, y_va = train_test_split(X_tr, y_tr, test_size=0.2, random_state=0)

norm = layers.Normalization()
norm.adapt(X_tr)                                             # learns the scaling; saved with the model

# Functional API, with a skip connection from the inputs to the output
inputs = keras.Input(shape=(X.shape[1],))
x = norm(inputs)
deep = layers.Dense(32, activation="relu", kernel_regularizer=keras.regularizers.L2(1e-3))(x)
deep = layers.Dropout(0.2)(deep)
deep = layers.Dense(16, activation="relu")(deep)
outputs = layers.Dense(1)(layers.Concatenate()([deep, x]))
model = keras.Model(inputs, outputs)

model.compile(optimizer=keras.optimizers.Adam(1e-2), loss="mse", metrics=["mae"])
history = model.fit(X_tr, y_tr, validation_data=(X_va, y_va), epochs=300, batch_size=32, verbose=0,
                    callbacks=[keras.callbacks.EarlyStopping(patience=20, restore_best_weights=True)])
print("epochs run:", len(history.history["loss"]), " parameters:", model.count_params())

model.save("diabetes.keras")
again = keras.saving.load_model("diabetes.keras")
pred = again.predict(X_te, verbose=0).ravel()
print(f"test MAE: {mean_absolute_error(y_te, pred):.1f}")
print(f"always predicting the mean: {np.abs(y_te - y_tr.mean()).mean():.1f}")`,
  docs: [["Keras: developer guides", "https://keras.io/guides/"], ["Keras: callbacks", "https://keras.io/api/callbacks/"]],
},
{
  id: "tensorflow-core",
  title: "TensorFlow: GradientTape, tf.function & tf.data",
  category: "Frameworks",
  tags: ["TensorFlow", "GradientTape", "tf.function", "tf.data", "graph", "custom training loop", "SavedModel"],
  summary: "The layer below Keras: record operations to get gradients, compile Python functions into graphs, and stream data efficiently.",
  when: ["Custom training loops or losses in TensorFlow.", "Datasets too big for memory (tf.data).", "Maintaining existing TensorFlow code."],
  params: [["tf.Variable / tf.constant", "Changeable (weights) / fixed (data)."], ["GradientTape", "Records what happens inside its block so you can ask for gradients."], ["@tf.function", "Traces the function once into a graph, then runs the graph."], ["tf.data", "Pipeline: shuffle, batch, map, cache, prefetch."]],
  pros: ["Graphs are fast and can be exported without Python.", "tf.data keeps an accelerator fed."],
  cons: ["Code inside @tf.function behaves differently from ordinary Python.", "Most new research code is published in PyTorch."],
  gotchas: ["print() inside @tf.function runs only while tracing. Use tf.print.", "Passing Python numbers that change causes a new trace each time. Pass tensors.", "Shuffle before batch; the other way round only shuffles whole batches."],
  basics: [
    "The tape is TensorFlow's version of backpropagation: it writes down each operation on the way forward and replays the list backwards to compute gradients.",
    "Ordinary TensorFlow runs line by line. @tf.function turns a function into a graph that can be optimized and run without Python in the way. Add it once the code works.",
  ],
  math: [
    "The tape applies the same chain rule as backpropagation. In the code, the slope is learned from:",
    R`$$ L = \frac1n\sum(wx_i+b-y_i)^2 \qquad \frac{\partial L}{\partial w} = \frac2n\sum(wx_i+b-y_i)\,x_i \qquad \frac{\partial L}{\partial b} = \frac2n\sum(wx_i+b-y_i) $$`,
    R`At $w = 0$, $b = 0$ with the single point $x = 2$, $y = 7$: $\partial L/\partial w = 2(-7)(2) = -28$ and $\partial L/\partial b = -14$.`,
  ],
  run: [["TensorFlow: Introduction to gradients and automatic differentiation", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/guide/autodiff.ipynb"], ["TensorFlow: Better performance with tf.function", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/guide/function.ipynb"], ["TensorFlow: tf.data: Build TensorFlow input pipelines", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/guide/data.ipynb"], ["TensorFlow: Custom training: walkthrough", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/customization/custom_training_walkthrough.ipynb"]],
  code: R`import tensorflow as tf

tf.random.set_seed(0)

# 1) Gradients: record, then ask
w, b = tf.Variable(0.0), tf.Variable(0.0)
with tf.GradientTape() as tape:
    loss = (w * 2.0 + b - 7.0) ** 2
print("dL/dw, dL/db =", [float(g) for g in tape.gradient(loss, [w, b])])

# 2) A streaming input pipeline
x = tf.random.normal([1000])
y = 3.0 * x + 1.0 + tf.random.normal([1000], stddev=0.2)
data = (tf.data.Dataset.from_tensor_slices((x, y))
        .shuffle(1000, seed=0).batch(50).prefetch(tf.data.AUTOTUNE))

# 3) A training step compiled into a graph
traces = 0

@tf.function
def train_step(xb, yb, lr):
    global traces
    traces += 1                                              # Python side effect: only happens while tracing
    with tf.GradientTape() as tape:
        loss = tf.reduce_mean((w * xb + b - yb) ** 2)
    dw, db = tape.gradient(loss, [w, b])
    w.assign_sub(lr * dw)
    b.assign_sub(lr * db)
    return loss

lr = tf.constant(0.05)
for epoch in range(5):
    for xb, yb in data:
        loss = train_step(xb, yb, lr)
print(f"learned y = {w.numpy():.2f} x + {b.numpy():.2f}   (true: 3 x + 1)")
print(f"steps run: 100, times traced: {traces}")`,
  docs: [["TensorFlow: guide", "https://www.tensorflow.org/guide"], ["TensorFlow: better performance with tf.function", "https://www.tensorflow.org/guide/function"]],
},

// ───────────────────────── Deep Learning ─────────────────────────
{
  id: "training-debugging",
  title: "Debugging Neural Network Training",
  category: "Deep Learning",
  tags: ["debugging", "training", "overfit one batch", "loss curve", "NaN", "gradients", "sanity checks"],
  summary: "Neural networks fail quietly: wrong code still runs and the loss may even fall. A fixed series of checks finds most bugs in minutes.",
  when: ["The loss doesn't fall, becomes NaN, or the model predicts one class.", "Before any long training run."],
  params: [["1. Look at the data", "Print a batch exactly as the model sees it: shapes, ranges, labels."], ["2. Starting loss", "Should be close to ln K for K balanced classes."], ["3. Overfit one batch", "Drive the loss to nearly zero on ~20 examples. If you can't, there's a bug."], ["4. Learning-rate sweep", "Try 1e-5 to 1 in steps of 10 for a few hundred steps each."], ["5. Add complexity one piece at a time", "Regularization and augmentation come last."]],
  pros: ["Step 3 alone catches most wiring mistakes."],
  cons: ["Passing every check shows that it can learn, not that it generalizes."],
  gotchas: ["Loss falls but accuracy is stuck: check that labels and inputs are shuffled together.", "Great in training, terrible in evaluation: model.eval() missing, or preprocessing differs.", "NaN: learning rate too high, log(0), division by zero, or NaN already in the data.", "Validation better than training is normal with dropout, which is off during evaluation."],
  basics: [
    "Work from simple to complex. Start with the smallest model and a handful of examples, make sure it behaves exactly as you predict, then add one thing at a time. When something breaks, you know what did it.",
    "Predict the number before you look. If you expected a starting loss of 2.3 and saw 9, stop and find out why.",
  ],
  math: [
    R`$$ \text{starting loss} \approx -\ln\frac1K = \ln K $$`,
    R`Two classes 0.693, ten 2.303, a vocabulary of 50,000 tokens 10.82. Much higher means a confidently wrong start, usually from large last-layer weights.`,
    "## Update-to-weight ratio",
    R`$$ \frac{\lVert\eta\,\nabla W\rVert}{\lVert W\rVert} \approx 10^{-3} $$`,
    "A rough guide: far below, learning is slow; far above, it's unstable.",
  ],
  run: [["PyTorch: Visualizing Gradients", "https://docs.pytorch.org/tutorials/intermediate/visualizing_gradients_tutorial.html"], ["Hugging Face LLM course: Debugging the training pipeline", "https://huggingface.co/learn/llm-course/chapter8/4"], ["PyTorch: Performance Tuning Guide", "https://docs.pytorch.org/tutorials/recipes/recipes/tuning_guide.html"]],
  code: R`import math
import torch
from torch import nn
from sklearn.datasets import load_digits

torch.manual_seed(0)
X, y = load_digits(return_X_y=True)
X, y = torch.tensor(X, dtype=torch.float32) / 16, torch.tensor(y)
make = lambda: nn.Sequential(nn.Linear(64, 64), nn.ReLU(), nn.Linear(64, 10))
loss_fn = nn.CrossEntropyLoss()

# 1) What the model really sees
print(f"inputs {tuple(X.shape)}, range {X.min():.1f} to {X.max():.1f}; labels per class {torch.bincount(y).tolist()}")

# 2) Starting loss
print(f"starting loss {loss_fn(make()(X), y).item():.2f}, expected ln(10) = {math.log(10):.2f}")

# 3) Can it memorize 20 examples?
def overfit(model, xb, yb, steps=300):
    opt = torch.optim.Adam(model.parameters(), lr=1e-2)
    for _ in range(steps):
        opt.zero_grad(); loss = loss_fn(model(xb), yb); loss.backward(); opt.step()
    return loss.item()
print(f"one batch, correct code:       loss {overfit(make(), X[:20], y[:20]):.4f}")
softmaxed = nn.Sequential(*make(), nn.Softmax(dim=1))         # a common bug: softmax before CrossEntropyLoss
print(f"one batch, softmax added twice: loss {overfit(softmaxed, X[:20], y[:20]):.4f}  <- can't reach zero: bug")

# 4) Learning-rate sweep
print("\nlearning rate   loss after 200 steps")
for lr in (1e-4, 1e-3, 1e-2, 1e-1, 1.0, 10.0):
    torch.manual_seed(0)
    model = make()
    opt = torch.optim.Adam(model.parameters(), lr=lr)
    for _ in range(200):
        i = torch.randint(0, len(X), (64,))
        opt.zero_grad(); loss_fn(model(X[i]), y[i]).backward(); opt.step()
    print(f"{lr:10} {loss_fn(model(X), y).item():16.3f}")`,
  docs: [["Karpathy: A Recipe for Training Neural Networks", "https://karpathy.github.io/2019/04/25/recipe/"], ["Google: Deep Learning Tuning Playbook", "https://github.com/google-research/tuning_playbook"]],
},
{
  id: "regularization-dl",
  title: "Regularizing Neural Networks",
  category: "Deep Learning",
  tags: ["dropout", "weight decay", "early stopping", "batch norm", "layer norm", "data augmentation", "overfitting"],
  summary: "Ways to stop a network memorizing: more or altered data, early stopping, weight decay and dropout. Normalization layers mainly make training faster and steadier.",
  when: ["Training loss keeps falling while validation loss rises.", "A big model with limited data."],
  params: [["More data / augmentation", "The strongest. Flip, crop, add noise: anything that doesn't change the label."], ["Early stopping", "Stop when validation stops improving. Free."], ["Weight decay", "0.01 to 0.1 with AdamW."], ["Dropout", "0.1 to 0.5. Randomly silences units while training."], ["Batch norm / layer norm", "Batch norm for CNNs with decent batch sizes; layer norm for transformers and small batches."]],
  pros: ["Early stopping and weight decay are nearly free."],
  cons: ["Too much causes underfitting.", "Every knob is one more thing to tune."],
  gotchas: ["Make the model overfit first, then regularize. If it can't overfit, regularization makes it worse.", "Augment only the training data.", "Dropout and batch norm act differently in training and evaluation, so set the mode.", "Batch norm with batches of 2 to 4 is unreliable; use group or layer norm.", "In the example below the loss improves clearly but accuracy moves by about a point, which is within run-to-run noise. Expect the same on easy problems."],
  basics: [
    "A network with more weights than examples can memorize everything. Regularization makes memorizing harder than finding the pattern: dropout stops units relying on one another, weight decay discourages extreme weights, and augmentation shows a slightly different example each time.",
    "Normalization rescales the values inside the network to a steady range so that later layers aren't chasing a moving target. It allows higher learning rates.",
  ],
  math: [
    R`$$ \text{dropout (training): } \tilde h = \frac{m\odot h}{1-p}, \quad m_i\sim\text{Bernoulli}(1-p) $$`,
    R`Dividing by $1-p$ keeps the average unchanged. With $p = 0.5$, $h = (2,4,6,8)$ and mask $(1,0,0,1)$: $\tilde h = (4,0,0,16)$, mean 5, the same as before here; in general it matches on average.`,
    R`$$ \text{normalization: } \hat x = \frac{x-\mu}{\sqrt{\sigma^2+\epsilon}}, \qquad y = \gamma\hat x+\beta $$`,
    R`Batch norm takes $\mu$ and $\sigma$ per feature across the batch; layer norm takes them per example across the features. $\gamma$ and $\beta$ are learned.`,
    R`Layer norm of $(1,2,3)$: mean 2, standard deviation 0.816, result $(-1.22,\ 0,\ 1.22)$.`,
  ],
  run: [["TensorFlow: Overfit and underfit", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/keras/overfit_and_underfit.ipynb"], ["TensorFlow: Data augmentation", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/images/data_augmentation.ipynb"], ["scikit-learn: Varying regularization in Multi-layer Perceptron", "https://scikit-learn.org/stable/auto_examples/neural_networks/plot_mlp_alpha.html"]],
  code: R`import copy
import torch
from torch import nn
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split

X, y = load_digits(return_X_y=True)
X, y = torch.tensor(X, dtype=torch.float32) / 16, torch.tensor(y)
i_tr, i_rest = train_test_split(range(len(y)), train_size=150, stratify=y, random_state=0)      # very little data
i_va, i_te = train_test_split(i_rest, test_size=0.7, random_state=0)
loss_fn = nn.CrossEntropyLoss()

def shift(xb):                                               # move the digit by up to one pixel
    img = xb.reshape(-1, 8, 8)
    dx, dy = torch.randint(-1, 2, (2,)).tolist()
    return torch.roll(img, (dy, dx), dims=(1, 2)).reshape(-1, 64)

def run(dropout=0.0, decay=0.0, augment=False, early=False, seed=0):
    torch.manual_seed(seed)
    net = nn.Sequential(nn.Linear(64, 256), nn.ReLU(), nn.Dropout(dropout), nn.Linear(256, 256), nn.ReLU(),
                        nn.Dropout(dropout), nn.Linear(256, 10))
    opt = torch.optim.AdamW(net.parameters(), lr=2e-3, weight_decay=decay)
    best, state = 9e9, None
    for epoch in range(150):
        net.train()
        for idx in torch.tensor(i_tr)[torch.randperm(len(i_tr))].split(32):
            xb = shift(X[idx]) if augment else X[idx]
            opt.zero_grad(); loss_fn(net(xb), y[idx]).backward(); opt.step()
        net.eval()
        with torch.no_grad():
            v = loss_fn(net(X[i_va]), y[i_va]).item()
        if early and v < best:
            best, state = v, copy.deepcopy(net.state_dict())
    if early:
        net.load_state_dict(state)
    with torch.no_grad():
        out = net(X[i_te])
        return loss_fn(out, y[i_te]).item(), (out.argmax(1) == y[i_te]).float().mean().item()

print(f"{'150 training images':20s} test loss  accuracy   (mean of 3 seeds)")
for name, kw in {"none": {}, "dropout 0.5": dict(dropout=0.5), "weight decay 0.5": dict(decay=0.5),
                 "early stopping": dict(early=True), "augmentation": dict(augment=True),
                 "augment + dropout": dict(augment=True, dropout=0.3)}.items():
    r = torch.tensor([run(seed=s, **kw) for s in range(3)]).mean(0)
    print(f"{name:20s} {r[0]:9.3f} {r[1]:9.3f}")`,
  docs: [["Dropout (Srivastava et al., 2014)", "https://jmlr.org/papers/v15/srivastava14a.html"], ["Batch normalization (Ioffe & Szegedy, 2015)", "https://arxiv.org/abs/1502.03167"], ["PyTorch: Dropout", "https://docs.pytorch.org/docs/stable/generated/torch.nn.Dropout.html"]],
},
{
  id: "transfer-learning",
  title: "Transfer Learning & Fine-Tuning",
  category: "Deep Learning",
  tags: ["transfer learning", "fine-tuning", "pretrained", "feature extraction", "freeze", "backbone", "torchvision"],
  summary: "Start from a network trained on a large dataset and adapt it to yours. With a few hundred examples, this is usually the difference between working and not working.",
  when: ["Images, audio or text with limited labels.", "Almost always, before training from scratch."],
  params: [["Freeze the backbone", "Train only a new last layer. Fast; right for very small data."], ["Fine-tune", "Train everything with a small learning rate (10 to 100 times lower than from scratch)."], ["Discriminative rates", "Lower rate for early layers, higher for the new head."], ["Gradual unfreezing", "Head first, then deeper layers."]],
  pros: ["Works with far less data and compute.", "Better starting point, faster training."],
  cons: ["Inherits the original data's biases and license terms.", "Less help when your data looks nothing like the original."],
  gotchas: ["Use the preprocessing the pretrained model expects: size, scaling, mean and standard deviation.", "Too high a learning rate wipes out what the model knew.", "A frozen backbone with batch norm should also stay in eval mode, or its statistics drift.", "Transfer can hurt (negative transfer) when the source task was too narrow. The example below shows one case of each, so always compare with training from scratch.", "Check the license of the weights before commercial use."],
  basics: [
    "Early layers learn general things (edges, textures, common word patterns) that are useful for almost any task. Only the last layers are specific to the original one. So keep the body and replace the head.",
    "Two stages work well: train the new head with the body frozen, then unfreeze and continue at a low learning rate.",
  ],
  math: [
    R`$$ \hat y = W_{\text{new}}\ \phi_\theta(x)+b_{\text{new}} $$`,
    R`$\phi_\theta$ is the pretrained body. Feature extraction learns only $W_{\text{new}}$ and $b_{\text{new}}$; fine-tuning also moves $\theta$, slowly.`,
    "## How much is left to train?",
    R`A ResNet-18 has about 11.7 million weights and outputs 512 features. A new head for 5 classes has $5\,(512+1) = 2{,}565$: about 0.02%.`,
  ],
  run: [["PyTorch: Transfer Learning for Computer Vision Tutorial", "https://docs.pytorch.org/tutorials/beginner/transfer_learning_tutorial.html"], ["TensorFlow: Transfer learning and fine-tuning", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/images/transfer_learning.ipynb"], ["Keras: Transfer learning & fine-tuning", "https://keras.io/guides/transfer_learning/"], ["Keras: Image classification via fine-tuning with EfficientNet", "https://keras.io/examples/vision/image_classification_efficientnet_fine_tuning/"]],
  code: R`# Offline demonstration with small digit images: when does a pretrained body help?
import copy
import torch
from torch import nn
from sklearn.datasets import load_digits

X, y = load_digits(return_X_y=True)
X, y = torch.tensor(X, dtype=torch.float32).reshape(-1, 1, 8, 8) / 16, torch.tensor(y)
loss_fn = nn.CrossEntropyLoss()

def body():
    return nn.Sequential(nn.Conv2d(1, 32, 3, padding=1), nn.ReLU(), nn.Conv2d(32, 64, 3, padding=1), nn.ReLU(),
                         nn.MaxPool2d(2), nn.Flatten(), nn.Linear(64 * 16, 64), nn.ReLU())

def fit(net, groups, X, y, steps):
    opt = torch.optim.Adam(groups)
    for _ in range(steps):
        i = torch.randint(0, len(X), (min(64, len(X)),))
        opt.zero_grad(); loss_fn(net(X[i]), y[i]).backward(); opt.step()

def compare(title, X_src, y_src, X_new, y_new, per_class=5):
    k_src, k = int(y_src.max()) + 1, int(y_new.max()) + 1
    torch.manual_seed(0)
    pre = nn.Sequential(body(), nn.Linear(64, k_src))
    fit(pre, [{"params": pre.parameters(), "lr": 1e-3}], X_src, y_src, 600)
    print(title)
    for mode in ("from scratch", "frozen body, new head", "fine-tuned"):
        acc = []
        for seed in range(5):
            torch.manual_seed(seed)
            few = torch.cat([torch.where(y_new == c)[0][torch.randperm(int((y_new == c).sum()))[:per_class]] for c in range(k)])
            test = torch.ones(len(y_new), dtype=bool); test[few] = False
            b = body() if mode == "from scratch" else copy.deepcopy(pre[0])
            net = nn.Sequential(b, nn.Linear(64, k))
            groups = [{"params": net[1].parameters(), "lr": 1e-3 if mode == "from scratch" else 1e-2}]
            if mode != "frozen body, new head":
                groups.append({"params": b.parameters(), "lr": 1e-3 if mode == "from scratch" else 1e-4})
            fit(net, groups, X_new[few], y_new[few], 200)
            with torch.no_grad():
                acc.append((net(X_new[test]).argmax(1) == y_new[test]).float().mean().item())
        print(f"  {mode:22s} accuracy {sum(acc) / 5:.3f}")

# Helps: a broad source task (all ten digits), then faint, noisy scans with 5 labeled examples per class
torch.manual_seed(1)
half = torch.rand(len(y)) < 0.5
faint = 0.5 * X[~half] + 0.25 * torch.randn_like(X[~half])
compare("clean digits -> faint noisy digits", X[half], y[half], faint, y[~half])

# Hurts: a narrow source task (only 0-4) that never needed the features which tell 5-9 apart
compare("digits 0-4 -> digits 5-9", X[y < 5], y[y < 5], X[y >= 5], y[y >= 5] - 5)

# With real images (downloads the weights):
# from torchvision.models import resnet18, ResNet18_Weights
# w = ResNet18_Weights.DEFAULT
# net = resnet18(weights=w); preprocess = w.transforms()     # the matching preprocessing
# for p in net.parameters(): p.requires_grad = False
# net.fc = nn.Linear(net.fc.in_features, n_classes)          # the new head is trainable`,
  docs: [["torchvision: models and pretrained weights", "https://docs.pytorch.org/vision/stable/models.html"], ["Keras: transfer learning & fine-tuning", "https://keras.io/guides/transfer_learning/"]],
},
{
  id: "autoencoder",
  title: "Autoencoders & Generative Models",
  category: "Deep Learning",
  tags: ["autoencoder", "VAE", "GAN", "diffusion", "latent space", "generative", "denoising", "anomaly detection"],
  summary: "Train a network to rebuild its input through a narrow middle. The middle becomes a compact code, useful for compression, denoising and spotting oddities, and the idea leads on to VAEs and diffusion.",
  when: ["Nonlinear dimensionality reduction.", "Anomaly detection: unusual inputs are rebuilt badly.", "Removing noise.", "Generating new data → VAE, GAN or diffusion."],
  params: [["Latent size", "Width of the middle. Too wide and it just copies."], ["Denoising", "Corrupt the input, rebuild the clean version. Learns more useful features."], ["VAE", "The code is a distribution, so you can sample from it."], ["Diffusion", "Learns to remove a little noise at a time. The method behind most image generators."]],
  pros: ["No labels needed.", "The same recipe works for images, signals and tables."],
  cons: ["Often no better than PCA on small tabular data.", "Low reconstruction error doesn't mean a useful code."],
  gotchas: ["Compare with PCA at the same number of dimensions.", "For anomaly detection, train on normal data only, and set the threshold on held-out normal data.", "Flexible autoencoders may rebuild anomalies well too."],
  basics: [
    "The encoder squeezes the input into a few numbers and the decoder tries to undo it. Since not everything fits, the network has to keep what matters. With no nonlinearities it would find the same space as PCA.",
    "Generative models start from the other end: turn random numbers into data. A VAE makes the code smooth enough to sample. A GAN trains a forger against a detective. Diffusion starts from noise and cleans it up step by step.",
  ],
  math: [
    R`$$ \min_{\theta,\phi}\ \frac1n\sum_i\lVert x_i-g_\theta(f_\phi(x_i))\rVert^2 $$`,
    "## VAE: add a price for messy codes",
    R`$$ L = \underbrace{\lVert x-\hat x\rVert^2}_{\text{rebuild}}+\beta\,\underbrace{\tfrac12\sum_j\left(\mu_j^2+\sigma_j^2-\ln\sigma_j^2-1\right)}_{\text{stay close to }\mathcal N(0,1)} \qquad z = \mu+\sigma\odot\varepsilon $$`,
    R`The penalty is zero when $\mu = 0$ and $\sigma = 1$. At $\mu = 1$, $\sigma = 1$ it's $0.5$.`,
    "## Diffusion: the noising step",
    R`$$ x_t = \sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\varepsilon $$`,
    R`The network is trained to predict $\varepsilon$ from $x_t$. $\bar\alpha_t$ falls from nearly 1 (clean) to nearly 0 (pure noise).`,
  ],
  run: [["TensorFlow: Intro to Autoencoders", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/generative/autoencoder.ipynb"], ["TensorFlow: Convolutional Variational Autoencoder", "https://colab.research.google.com/github/tensorflow/docs/blob/master/site/en/tutorials/generative/cvae.ipynb"], ["The annotated diffusion model", "https://colab.research.google.com/github/huggingface/notebooks/blob/main/examples/annotated_diffusion.ipynb"]],
  code: R`import torch
from torch import nn
from sklearn.datasets import load_digits
from sklearn.decomposition import PCA
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import train_test_split

torch.manual_seed(0)
X, y = load_digits(return_X_y=True)
X = torch.tensor(X, dtype=torch.float32) / 16
X_tr, X_te = train_test_split(X, test_size=0.3, random_state=0)

def autoencoder(X, code, epochs=300):
    net = nn.Sequential(nn.Linear(64, 128), nn.ReLU(), nn.Linear(128, code),           # encoder
                        nn.Linear(code, 128), nn.ReLU(), nn.Linear(128, 64), nn.Sigmoid())  # decoder
    opt = torch.optim.Adam(net.parameters(), lr=2e-3)
    for _ in range(epochs):
        for idx in torch.randperm(len(X)).split(128):
            opt.zero_grad(); (net(X[idx]) - X[idx]).pow(2).mean().backward(); opt.step()
    return net.eval()

print("average squared error per pixel on new digits")
for code in (2, 8):
    pca = PCA(code).fit(X_tr)
    err_pca = ((pca.inverse_transform(pca.transform(X_te)) - X_te.numpy()) ** 2).mean()
    net = autoencoder(X_tr, code)
    with torch.no_grad():
        err_ae = (net(X_te) - X_te).pow(2).mean().item()
    print(f"  {code} numbers per image: PCA {err_pca:.4f}   autoencoder {err_ae:.4f}")

# Anomaly detection: train on zeros only, then show it everything
y = torch.tensor(y)
zeros = X[y == 0]
net = autoencoder(zeros[:120], 4)
rest = torch.cat([zeros[120:], X[y != 0]])
is_odd = torch.cat([torch.zeros(len(zeros) - 120), torch.ones(int((y != 0).sum()))])
with torch.no_grad():
    error = (net(rest) - rest).pow(2).mean(1)
print(f"spotting digits that aren't zero, by rebuild error: AUC {roc_auc_score(is_odd, error):.3f}")`,
  docs: [["Auto-Encoding Variational Bayes (Kingma & Welling, 2013)", "https://arxiv.org/abs/1312.6114"], ["Denoising Diffusion Probabilistic Models (Ho et al., 2020)", "https://arxiv.org/abs/2006.11239"]],
},

// ───────────────────────── Transformers ─────────────────────────
{
  id: "tokenization",
  title: "Tokenization (BPE)",
  category: "Transformers",
  tags: ["token", "tokenizer", "BPE", "byte pair encoding", "vocabulary", "subword", "context window", "LLM"],
  summary: "Language models read numbers, not letters. A tokenizer cuts text into pieces from a fixed vocabulary, usually parts of words, and gives each one an ID.",
  when: ["Estimating the cost or context use of an LLM.", "Debugging odd model behavior with numbers, spelling or rare words.", "Training a model on unusual text (code, DNA, another language)."],
  params: [["Vocabulary size", "Tens of thousands to a few hundred thousand pieces."], ["Special tokens", "Markers for start, end, padding and chat roles."], ["Truncation / padding", "Cut to a maximum length / fill to equal lengths within a batch."], ["Attention mask", "Tells the model which tokens are padding."]],
  pros: ["Any text can be represented; unknown words fall apart into smaller pieces."],
  cons: ["Less common languages need more tokens for the same meaning, which costs more."],
  gotchas: ["Always use the tokenizer that belongs to the model. IDs mean nothing elsewhere.", "A leading space is usually part of the token: 'cat' and ' cat' differ.", "Roughly 4 characters per token is a rule of thumb for English only. Count with the real tokenizer.", "Chat models expect an exact template. Use apply_chat_template."],
  basics: [
    "Whole words make a vocabulary that's too big and still miss new ones. Single letters make sequences too long. Subwords are the compromise: common words stay whole and rare ones split.",
    "Byte pair encoding builds the vocabulary by counting: start from single characters, merge the most frequent neighboring pair into a new piece, and repeat until you have enough.",
  ],
  math: [
    R`$$ \text{next merge} = \arg\max_{(a,b)}\ \text{count}(ab) $$`,
    "## By hand",
    "Corpus: low ×5, lower ×2, newest ×6, widest ×3.",
    R`Pair counts: $es$ appears $6+3 = 9$ times, $st$ also 9, $we$ $2+6 = 8$, $lo$ $5+2 = 7$. Merge $es$ first (a tie, broken by order). Now $es{+}t$ appears 9 times, so $est$ comes next. The ending of "newest" and "widest" has become one piece.`,
    "## What it costs",
    R`Attention work grows with the square of the length, so text that needs twice the tokens costs about four times the attention.`,
  ],
  run: [["LLM course: byte pair encoding", "https://colab.research.google.com/github/huggingface/notebooks/blob/main/course/en/chapter6/section5.ipynb"], ["LLMs from scratch: working with text", "https://colab.research.google.com/github/rasbt/LLMs-from-scratch/blob/main/ch02/01_main-chapter-code/ch02.ipynb"], ["Hugging Face LLM course: Tokenizers", "https://huggingface.co/learn/llm-course/chapter2/4"]],
  code: R`from collections import Counter

words = {"low": 5, "lower": 2, "newest": 6, "widest": 3}
splits = {w: list(w) + ["_"] for w in words}                 # _ marks the end of a word

def merge(pieces, pair):
    out, i = [], 0
    while i < len(pieces):
        if tuple(pieces[i:i + 2]) == pair:
            out.append("".join(pair)); i += 2
        else:
            out.append(pieces[i]); i += 1
    return out

merges = []
for step in range(10):
    counts = Counter()
    for w, n in words.items():
        for pair in zip(splits[w], splits[w][1:]):
            counts[pair] += n
    best = max(counts, key=counts.get)
    merges.append(best)
    splits = {w: merge(p, best) for w, p in splits.items()}
    print(f"merge {step + 1:2d}: {best[0]!r} + {best[1]!r}  (seen {counts[best]} times)")
print("\nvocabulary words:", splits)

def tokenize(word):
    pieces = list(word) + ["_"]
    for pair in merges:                                      # replay the merges in order
        pieces = merge(pieces, pair)
    return pieces

for w in ("lowest", "newer", "slow"):                        # words it never saw
    print(f"{w:7s} ->", tokenize(w))

# A real tokenizer (downloads its vocabulary):
# from transformers import AutoTokenizer
# tok = AutoTokenizer.from_pretrained("gpt2"); print(tok.tokenize("Tokenization isn't magic."))`,
  docs: [["Hugging Face: summary of the tokenizers", "https://huggingface.co/docs/transformers/tokenizer_summary"], ["Neural Machine Translation of Rare Words with Subword Units (BPE)", "https://arxiv.org/abs/1508.07909"]],
},
{
  id: "attention",
  title: "Attention & the Transformer",
  category: "Transformers",
  tags: ["attention", "transformer", "self-attention", "query key value", "multi-head", "positional encoding", "softmax", "BERT", "GPT"],
  summary: "Attention lets every token look at the others and take what it needs. Stacked with small feed-forward networks, it makes the transformer, the design behind nearly all modern language models.",
  when: ["Understanding any LLM, BERT, vision transformer or speech model.", "Relationships between distant parts of a sequence matter."],
  params: [["d_model", "Size of each token's vector."], ["n_heads", "Parallel attentions, each with d_model / n_heads dimensions."], ["n_layers", "Number of stacked blocks."], ["Causal mask", "Hides the future. Used for text generation, not for BERT-style models."], ["Position information", "Attention ignores order on its own, so position is added (learned, sinusoidal or rotary)."]],
  pros: ["Any two tokens are one step apart.", "The whole sequence is processed in parallel."],
  cons: ["Work and memory grow with the square of the sequence length.", "Needs more data than recurrent or convolutional models to do well from scratch."],
  gotchas: ["Mask before the softmax, by setting scores to −∞. Zeroing afterwards leaves rows that don't sum to 1.", "Forgetting the causal mask gives a wonderful training loss and a useless generator.", "Attention weights show where the model looked, not reliably why it answered.", "Use PyTorch's scaled_dot_product_attention in real code. It's the same math, much faster."],
  basics: [
    "Each token makes three vectors. The query says what it's looking for, the key says what it offers, and the value is what it hands over. Compare a token's query with every key, turn the scores into weights that sum to 1, and take the weighted average of the values.",
    "In 'the cat sat because it was tired', the query from 'it' can match the key from 'cat', so 'it' absorbs information about the cat.",
    "A transformer block is attention (tokens exchange information), then a small network applied to each token (think about it), each wrapped in a skip connection and a normalization. Several heads let the model track different relationships at once.",
  ],
  math: [
    R`$$ \text{Attention}(Q,K,V) = \text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}+M\right)V, \qquad Q = XW_Q,\ K = XW_K,\ V = XW_V $$`,
    R`$M$ is 0 where looking is allowed and $-\infty$ where it isn't. $\sqrt{d_k}$ keeps the scores from growing with the vector size, which would push softmax to all-or-nothing.`,
    "## By hand",
    R`One query and three tokens with raw scores $(2, 0, 1)$ and $d_k = 4$. Scaled: $(1, 0, 0.5)$. Exponentials: $2.72, 1, 1.65$, sum $5.37$. Weights: $(0.506,\ 0.186,\ 0.307)$.`,
    R`With values 10, 20 and 30 the output is $5.06+3.72+9.21 = 18.0$.`,
    "## One block",
    R`$$ x \leftarrow x+\text{Attention}(\text{Norm}(x)) \qquad x \leftarrow x+\text{MLP}(\text{Norm}(x)) $$`,
    "## Size",
    R`Attention has about $4d^2$ weights and an MLP four times as wide about $8d^2$. With $d = 768$ and 12 blocks: $12\times12\times768^2 \approx 85$ million, plus the embeddings.`,
  ],
  run: [["LLMs from scratch: attention", "https://colab.research.google.com/github/rasbt/LLMs-from-scratch/blob/main/ch03/01_main-chapter-code/ch03.ipynb"], ["PyTorch: Implementing High-Performance Transformers with Scaled Dot Product Attention (SDPA)", "https://docs.pytorch.org/tutorials/intermediate/scaled_dot_product_attention_tutorial.html"], ["Hugging Face LLM course: How do Transformers work?", "https://huggingface.co/learn/llm-course/chapter1/4"], ["Keras: Text classification with Transformer", "https://keras.io/examples/nlp/text_classification_with_transformer/"]],
  code: R`import numpy as np

def softmax(z):
    z = z - z.max(-1, keepdims=True)
    return np.exp(z) / np.exp(z).sum(-1, keepdims=True)

def attention(Q, K, V, causal=False):
    scores = Q @ K.T / np.sqrt(K.shape[-1])                  # (tokens, tokens): how well each query fits each key
    if causal:
        scores = np.where(np.tri(len(Q), dtype=bool), scores, -np.inf)   # hide the future, before the softmax
    weights = softmax(scores)
    return weights @ V, weights

# The worked example: one query, three keys chosen to give raw scores 2, 0, 1
Q, K = np.array([[1.0, 0, 0, 0]]), np.array([[2.0, 0, 0, 0], [0, 1, 0, 0], [1, 0, 1, 0]])
out, w = attention(Q, K, np.array([[10.0], [20.0], [30.0]]))
print("weights", w.round(3), " output", out.round(2))

# Self-attention on a sentence. Hand-made vectors: [is an animal, is a pronoun, is an action]
tokens = ["the", "cat", "sat", "because", "it", "slept"]
X = np.array([[0, 0, 0], [3, 0, 0], [0, 0, 3], [0, 0, 0], [0, 3, 0], [0, 0, 3.0]])
W_K = np.eye(3)
W_Q = np.array([[0, 0, 0], [1, 0, 0], [0, 0, 0.0]])          # a pronoun's query asks for an animal
_, w = attention(X @ W_Q, X @ W_K, X, causal=True)
print("\nwhat 'it' attends to:", {t: round(float(v), 2) for t, v in zip(tokens, w[4])})
print("causal mask: row 'cat' sees", w[1].round(2))

# Several heads: split the vector, attend separately, join
rng = np.random.default_rng(0)
d, heads, X = 8, 2, rng.normal(size=(6, 8))
Wq, Wk, Wv, Wo = (rng.normal(size=(d, d)) / np.sqrt(d) for _ in range(4))
parts = [attention(q, k, v)[0] for q, k, v in
         zip(*(np.split(X @ M, heads, axis=1) for M in (Wq, Wk, Wv)))]
print("\nmulti-head output shape:", (np.concatenate(parts, axis=1) @ Wo).shape)`,
  docs: [["Attention Is All You Need (Vaswani et al., 2017)", "https://arxiv.org/abs/1706.03762"], ["The Illustrated Transformer (Jay Alammar)", "https://jalammar.github.io/illustrated-transformer/"], ["PyTorch: scaled_dot_product_attention", "https://docs.pytorch.org/docs/stable/generated/torch.nn.functional.scaled_dot_product_attention.html"]],
},
{
  id: "tiny-gpt",
  title: "Build a Tiny GPT",
  category: "Transformers",
  tags: ["GPT", "language model", "from scratch", "PyTorch", "text generation", "sampling", "temperature", "perplexity"],
  summary: "A working GPT in about 60 lines of PyTorch. It trains in under a minute on a laptop CPU, and full-size models follow the same design with more of everything.",
  when: ["You want to understand LLMs rather than only call them.", "A starting point for experiments with sequence data."],
  params: [["block_size", "Context length: how many tokens it can look back."], ["n_embd, n_head, n_layer", "Width, number of heads, depth."], ["temperature", "Below 1 is safer, above 1 more random. 0 always takes the likeliest token."], ["top_k / top_p", "Sample only from the k likeliest tokens, or the smallest set covering probability p."]],
  pros: ["Small enough to read in one sitting."],
  cons: ["Character-level and tiny: it learns patterns, not meaning."],
  gotchas: ["Targets are the inputs shifted by one. Getting that wrong trains it to copy.", "Crop the context to block_size when generating.", "A small training loss on a small text means memorizing. Watch validation loss."],
  basics: [
    "The task is only this: given the text so far, predict the next token. Every position in a batch is a training example, so a line of 32 characters gives 32 of them.",
    "To generate, predict a distribution for the next token, sample one, append it and repeat. Everything an LLM writes comes out of this loop. Later training stages (instruction tuning, preference tuning) change what it prefers to say, not how it works.",
  ],
  math: [
    R`$$ L = -\frac1T\sum_{t=1}^{T}\ln p(x_{t+1}\mid x_1,\dots,x_t) \qquad \text{perplexity} = e^{L} $$`,
    R`The text below uses 21 characters, so guessing blindly gives $\ln21 = 3.04$ (perplexity 21). A loss of 0.7 means perplexity 2: as unsure as a coin flip per character.`,
    "## Temperature",
    R`$$ p_k = \frac{e^{z_k/T}}{\sum_je^{z_j/T}} $$`,
    R`Logits $(2, 1)$: $T = 1$ gives $(0.73, 0.27)$, $T = 0.5$ gives $(0.88, 0.12)$, $T = 2$ gives $(0.62, 0.38)$.`,
  ],
  run: [["LLMs from scratch: a GPT model", "https://colab.research.google.com/github/rasbt/LLMs-from-scratch/blob/main/ch04/01_main-chapter-code/ch04.ipynb"], ["LLMs from scratch: pretraining", "https://colab.research.google.com/github/rasbt/LLMs-from-scratch/blob/main/ch05/01_main-chapter-code/ch05.ipynb"], ["nanoGPT (code)", "https://github.com/karpathy/nanoGPT"], ["Keras: Text generation with a miniature GPT", "https://keras.io/examples/generative/text_generation_with_miniature_gpt/"]],
  code: R`import torch
from torch import nn
from torch.nn import functional as F

torch.manual_seed(0)
# Simple made-up sentences, so a tiny model can learn the grammar
import random
random.seed(0)
animals, verbs, places = ["the cat", "a dog", "the bird", "a fox"], ["sat", "slept", "played"], ["mat", "hill", "roof"]
text = " ".join(f"{random.choice(animals)} {random.choice(verbs)} on the {random.choice(places)}." for _ in range(3000))
chars = sorted(set(text))
to_id = {c: i for i, c in enumerate(chars)}
data = torch.tensor([to_id[c] for c in text])
train, val = data[: int(0.9 * len(data))], data[int(0.9 * len(data)):]

block, width, heads, depth = 32, 64, 4, 2

class Block(nn.Module):
    def __init__(self):
        super().__init__()
        self.n1, self.n2 = nn.LayerNorm(width), nn.LayerNorm(width)
        self.qkv, self.out = nn.Linear(width, 3 * width), nn.Linear(width, width)
        self.mlp = nn.Sequential(nn.Linear(width, 4 * width), nn.GELU(), nn.Linear(4 * width, width))
    def forward(self, x):
        B, T, C = x.shape
        q, k, v = (t.view(B, T, heads, C // heads).transpose(1, 2) for t in self.qkv(self.n1(x)).chunk(3, dim=-1))
        a = F.scaled_dot_product_attention(q, k, v, is_causal=True)          # tokens exchange information
        x = x + self.out(a.transpose(1, 2).reshape(B, T, C))
        return x + self.mlp(self.n2(x))                                      # each token on its own

class GPT(nn.Module):
    def __init__(self):
        super().__init__()
        self.tok, self.pos = nn.Embedding(len(chars), width), nn.Embedding(block, width)
        self.blocks = nn.Sequential(*[Block() for _ in range(depth)])
        self.norm, self.head = nn.LayerNorm(width), nn.Linear(width, len(chars))
    def forward(self, idx):
        x = self.tok(idx) + self.pos(torch.arange(idx.shape[1]))
        return self.head(self.norm(self.blocks(x)))                          # (batch, time, vocabulary)
    @torch.no_grad()
    def generate(self, prompt, n, temperature=1.0):
        idx = torch.tensor([[to_id[c] for c in prompt]])
        for _ in range(n):
            logits = self(idx[:, -block:])[:, -1] / temperature
            idx = torch.cat([idx, torch.multinomial(F.softmax(logits, -1), 1)], dim=1)
        return "".join(chars[i] for i in idx[0])

def batch(src, size=32):
    i = torch.randint(len(src) - block - 1, (size,))
    return torch.stack([src[j:j + block] for j in i]), torch.stack([src[j + 1:j + block + 1] for j in i])

def loss_on(xy):
    return F.cross_entropy(model(xy[0]).flatten(0, 1), xy[1].flatten())

model = GPT()
print(f"{sum(p.numel() for p in model.parameters()):,} parameters, {len(chars)} characters")
opt = torch.optim.AdamW(model.parameters(), lr=3e-3)
for step in range(401):
    if step % 100 == 0:
        with torch.no_grad():
            print(f"step {step:3d}: validation loss {loss_on(batch(val, 200)).item():.3f}")
    loss = loss_on(batch(train))
    opt.zero_grad(); loss.backward(); opt.step()
print("\n" + model.generate("the fox", 90, temperature=0.8))`,
  docs: [["Karpathy: Neural Networks: Zero to Hero", "https://karpathy.ai/zero-to-hero.html"], ["nanoGPT", "https://github.com/karpathy/nanoGPT"]],
}
);
})();
