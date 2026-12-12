import math
import io
import numpy as np
import pandas as pd
from scipy import stats


def calculate(o):
    if o.get("mode"):
        z = stats.norm.ppf(0.5 + float(o["confidence"]) / 200)
        if not 0 < z < 8:
            raise ValueError("Check confidence percentage")
        if o["mode"] == "Proportion":
            p = float(o["p"])
            m = float(o["margin"]) / 100
            N = int(o["population"] or 0)
            if not (0 < p < 1 and 0 < m < 1 and 0 <= N <= 10**12):
                raise ValueError("Check proportion, margin and population")
            n = z * z * p * (1 - p) / m**2
            return f"Sample size = {math.ceil(n / (1 + (n - 1) / N) if N else n)}\nSimple random sample, normal approximation. n₀ = z²p(1−p)/m². For finite N use n₀/(1+(n₀−1)/N). Check expected counts for rare events."
        d = float(o["effect"])
        power = float(o["power"]) / 100
        if not (0 < d < 100 and 0.5 < power < 1):
            raise ValueError("Use positive d and power between 50 and 100%.")
        return f"Per group = {math.ceil(2 * ((z + stats.norm.ppf(power)) / d) ** 2)}\nTwo independent equal groups, common known variance, two-sided normal approximation. n = 2(zα/₂ + zpower)²/d². Allow for attrition separately."
    a = pd.read_csv(io.StringIO(o["csv"]), header=None, dtype=float).to_numpy()
    if (
        not np.isfinite(a).all()
        or a.size > 100000
        or min(a.shape) < 2
        or a.shape[1] > 50
    ):
        raise ValueError(
            "Use 2–50 complete numeric columns, at least two rows and up to 100,000 cells"
        )
    k = o["test"]
    if k == "Descriptive":
        return "\n".join(
            f"{i + 1}. n={len(x)}, mean={x.mean():.6g}, sample SD={x.std(ddof=1):.6g}, median={np.median(x):.6g}"
            for i, x in enumerate(a.T)
        )
    if k not in ("ANOVA", "Chi-square") and a.shape[1] != 2:
        raise ValueError("Use two columns")
    x, y = a.T[:2]
    if k == "Chi-square":
        if (a < 0).any() or (a % 1).any():
            raise ValueError("Use nonnegative counts")
        r = stats.chi2_contingency(a, correction=False)
        effect = f"Cramér V = {np.sqrt(r.statistic / (a.sum() * (min(a.shape) - 1))):.6g}. Independent counts. Minimum expected count {r.expected_freq.min():.4g}, check for sparse cells."
    elif k == "ANOVA":
        r = stats.f_oneway(*a.T)
        eta = len(a) * np.sum((a.mean(0) - a.mean()) ** 2) / np.sum((a - a.mean()) ** 2)
        effect = (
            f"η² = {eta:.6g}. Independent groups, normal residuals and equal variances."
        )
    elif k == "Mann–Whitney":
        r = stats.mannwhitneyu(x, y, method="asymptotic")
        effect = f"Rank biserial = {2 * r.statistic / (len(x) * len(y)) - 1:.6g}. Independent ordinal samples. Similar shapes needed for a location interpretation."
    elif k in ("Pearson", "Spearman"):
        if len(x) < 4:
            raise ValueError("Use at least four pairs")
        r = stats.pearsonr(x, y) if k == "Pearson" else stats.spearmanr(x, y)
        effect = "Coefficient is the effect. Independent pairs. " + (
            "Linear, bivariate normal. 95%% CI %.6g to %.6g"
            % tuple(r.confidence_interval())
            if k == "Pearson"
            else "Monotone relationship. Asymptotic p may be inaccurate in small samples."
        )
    elif k in ("Welch t", "Paired t"):
        r = (
            stats.ttest_rel(x, y)
            if k == "Paired t"
            else stats.ttest_ind(x, y, equal_var=False)
        )
        effect = (
            (
                "Independent pairs with normal differences."
                if k == "Paired t"
                else "Independent samples, approximately normal within groups."
            )
            + f" Mean difference = {x.mean() - y.mean():.6g}, 95%% CI %.6g to %.6g"
            % tuple(r.confidence_interval())
        )
    else:
        raise ValueError("Unknown test")
    if not np.isfinite([r.statistic, r.pvalue]).all():
        raise ValueError("Undefined statistic. Check sample variation.")
    return f"{k}\nStatistic = {r.statistic:.8g}\np = {r.pvalue:.8g}\n{effect}"
