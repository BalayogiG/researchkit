from fastapi.testclient import TestClient
from server import app

client = TestClient(app)
options = dict(
    csv="A,B,C\n1,2,3\n2,4,5\n3,5,6",
    width="3.5",
    height="3",
    legend="Show",
    palette="Viridis",
    font="serif",
    x="x",
    y="y",
    dpi="300",
    error="None",
)


def test_plot():
    for kind in [
        "Line",
        "Bar",
        "Scatter",
        "Box",
        "Violin",
        "Histogram",
        "Heatmap",
        "Confusion matrix",
    ]:
        r = client.post("/api/figure", json=dict(options, kind=kind, format="SVG"))
        assert b"<svg" in r.content, r.content[:100]
    for f, s in [("PDF", b"%PDF"), ("TIFF", b"II"), ("PNG", b"\x89PNG")]:
        assert client.post(
            "/api/figure", json=dict(options, kind="Bar", format=f)
        ).content.startswith(s)
    assert (
        client.post(
            "/api/figure", json=dict(options, kind="Bar", format="PNG", csv="broken")
        ).status_code
        == 422
    )


def test_calculations():
    from analysis_tools import calculate
    from scipy.stats import ttest_ind
    import numpy as np

    data = "1,2\n2,4\n3,5\n4,8\n6,9"
    expected = ttest_ind([1, 2, 3, 4, 6], [2, 4, 5, 8, 9], equal_var=False)
    for k in [
        "Welch t",
        "Paired t",
        "Pearson",
        "Spearman",
        "Chi-square",
        "ANOVA",
        "Mann–Whitney",
        "Descriptive",
    ]:
        r = client.post("/api/analysis", json={"csv": data, "test": k})
        assert r.status_code == 200, r.text
        if k == "Welch t":
            assert f"{expected.pvalue:.8g}" in r.json()["text"]
    assert "385" in calculate(
        dict(mode="Proportion", confidence=95, p=0.5, margin=5, population=0)
    )
    assert "63" in calculate(
        dict(mode="Two means", confidence=95, effect=0.5, power=80)
    )
    assert (
        client.post("/api/analysis", json={"csv": "bad", "test": "Pearson"}).status_code
        == 422
    )
    assert client.post("/api/figure", json={"format": "pickle"}).status_code == 422
    assert client.post("/api/analysis", content="a" * 1000001).status_code == 413


def test_reproducible_calculations():
    from analysis_tools import calculate
    from scipy.stats import pearsonr
    data = "2,3\n4,7\n6,8\n8,12"
    r = calculate(dict(test="Pearson", csv=data))
    reference = pearsonr([2, 4, 6, 8], [3, 7, 8, 12])
    assert f"{reference.statistic:.8g}" in r and "95% CI" in r
    code = client.post("/api/analysis", json={"csv":data, "test":"Pearson"}).json()["code"]
    compile(code, "analysis.py", "exec")
    plot = client.post("/api/figure", json=dict(options,kind="Line",format="Python"))
    compile(plot.content, "figure.py", "exec")
