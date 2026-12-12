import io
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd


def draw(o, fmt):
    df = pd.read_csv(io.StringIO(o["csv"]), dtype=float)
    a = df.to_numpy()
    if (
        any(len(str(c)) > 100 for c in df.columns)
        or not a.size
        or not np.isfinite(a).all()
        or a.size > 50000
        or a.shape[1] > 100
    ):
        raise ValueError("Use up to 50,000 finite numbers and 100 columns")
    w, h = float(o["width"]), float(o["height"])
    dpi = 110 if fmt == "Preview" else int(o["dpi"])
    if not (
        1 <= w <= 10
        and 1 <= h <= 10
        and dpi in (110, 300, 600, 1200)
        and w * h * dpi * dpi <= 42000000
    ):
        raise ValueError("Use 1–10 inches and at most 42 megapixels")
    plt.rcParams.update({"font.family": o["font"], "text.parse_math": False})
    fig, ax = plt.subplots(figsize=(w, h), layout="constrained")
    k = o["kind"]
    colors = [
        "#0072B2",
        "#D55E00",
        "#009E73",
        "#CC79A7",
        "#E69F00",
        "#56B4E9",
        "#000000",
    ]
    cmap = "cividis" if o["palette"] == "Okabe-Ito" else o["palette"].lower()
    if o["palette"] != "Okabe-Ito":
        colors = plt.get_cmap(cmap)(np.linspace(0.15, 0.85, len(df.columns)))
    if k not in ("Bar", "Line", "Scatter") and o["error"] != "None":
        raise ValueError("Select no intervals for this chart type")
    if k in ("Heatmap", "Confusion matrix"):
        if k != "Heatmap" and (
            a.shape[0] != a.shape[1] or a.size > 400 or (a < 0).any() or (a % 1).any()
        ):
            raise ValueError("Use square counts up to 20 classes")
        fig.colorbar(ax.imshow(a, cmap=cmap), ax=ax)
        ax.set_xticks(range(len(df.columns)), df.columns, rotation=45)
        if k != "Heatmap":
            ax.set_yticks(range(len(df.columns)), df.columns)
            for (i, j), v in np.ndenumerate(a):
                ax.text(
                    j,
                    i,
                    str(int(v)),
                    ha="center",
                    va="center",
                    color="white" if v <= (a.min() + a.max()) / 2 else "black",
                )
    elif k in ("Box", "Violin"):
        if k == "Box":
            for p, c in zip(
                ax.boxplot(a, patch_artist=True)["boxes"],
                colors * 1 if isinstance(colors, list) else colors,
            ):
                p.set_facecolor(c)
        else:
            for p in ax.violinplot(a)["bodies"]:
                p.set_facecolor(colors[0])
        ax.set_xticks(range(1, a.shape[1] + 1), df.columns)
    elif k == "Histogram":
        for j, name in enumerate(df):
            ax.hist(df[name], alpha=0.65, label=name, color=colors[j % len(colors)])
    else:
        x = a[:, 0]
        n = a.shape[1] - 1
        err = None
        if o["error"] != "None":
            if n != (2 if o["error"] == "Error" else 3):
                raise ValueError("Check error columns")
            err = (
                a[:, 2] if n == 2 else np.array([a[:, 1] - a[:, 2], a[:, 3] - a[:, 1]])
            )
            n = 1
        if not n or (k == "Bar" and a.size > 4000):
            raise ValueError("Check series count or reduce bar count")
        for j in range(n):
            kw = dict(
                label=df.columns[j + 1],
                color=colors[j % len(colors)],
                yerr=err,
                capsize=3,
            )
            if k == "Bar":
                ax.bar(
                    x + (j - (n - 1) / 2) * 0.8 / n, a[:, j + 1], width=0.8 / n, **kw
                )
            else:
                ax.errorbar(x, a[:, j + 1], fmt="o-" if k == "Line" else "o", **kw)
    if ax.get_legend_handles_labels()[0] and o["legend"] == "Show":
        ax.legend()
    ax.set(xlabel=o["x"], ylabel=o["y"])
    out = io.BytesIO()
    fig.savefig(out, format="png" if fmt == "Preview" else fmt.lower(), dpi=dpi)
    return out.getvalue()
