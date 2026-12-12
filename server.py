import base64, time, threading
from pathlib import Path
from collections import deque
from fastapi import FastAPI, HTTPException, Response
from fastapi.staticfiles import StaticFiles
from plot import draw, plt

app = FastAPI()
lock = threading.Lock()
hits = deque()


@app.middleware("http")
async def limit(request, call_next):
    if request.url.path.startswith("/api/"):
        now = time.monotonic()
        while hits and hits[0] < now - 60:
            hits.popleft()
        if len(hits) >= 90:
            return Response(status_code=429)
        hits.append(now)
        if (
            not request.headers.get("content-length", "").isdigit()
            or int(request.headers["content-length"]) > 1000000
        ):
            return Response(status_code=413)
    res = await call_next(request)
    res.headers["Referrer-Policy"] = "no-referrer"
    res.headers["X-Frame-Options"] = "DENY"
    res.headers["X-Content-Type-Options"] = "nosniff"
    if request.url.path.startswith("/api/"):
        res.headers["Cache-Control"] = "no-store"
    return res


@app.post("/api/figure")
def figure(o: dict):
    fmt = o.pop("format", None)
    if fmt not in ["Preview", "PNG", "TIFF", "PDF", "SVG", "Python"] or any(
        not isinstance(v, str) or len(v) > (500000 if k == "csv" else 120)
        for k, v in o.items()
    ):
        raise HTTPException(422, "Check plot options")
    if (
        o.get("kind")
        not in [
            "Bar",
            "Line",
            "Scatter",
            "Violin",
            "Box",
            "Histogram",
            "Confusion matrix",
            "Heatmap",
        ]
        or o.get("palette") not in ["Okabe-Ito", "Viridis", "Plasma"]
        or o.get("font") not in ["sans-serif", "serif", "monospace"]
    ):
        raise HTTPException(422, "Invalid plot configuration")
    with lock:
        try:
            if fmt == "Python":
                return Response(
                    Path("plot.py").read_text()
                    + f"\nopen('figure.png','wb').write(draw({o!r},'PNG'))"
                )
            b = draw(o, fmt)
            return Response(base64.b64encode(b) if fmt == "Preview" else b)
        except Exception as e:
            raise HTTPException(422, str(e)[:180])
        finally:
            plt.close("all")


from analysis_tools import calculate


@app.post("/api/analysis")
def analysis(o: dict):
    try:
        if any(
            not isinstance(v, str) or len(v) > (600000 if k == "csv" else 120)
            for k, v in o.items()
        ):
            raise ValueError("Check field lengths")
        return {
            "text": calculate(o),
            "code": Path("analysis_tools.py").read_text()
            + f"\nprint(calculate({o!r}))",
        }
    except Exception as e:
        raise HTTPException(422, str(e)[:150])


app.mount("/", StaticFiles(directory="out", html=True, check_dir=False))
