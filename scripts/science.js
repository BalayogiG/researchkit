// Requests are JSON data only. Python source is fixed at build time.
importScripts("./pyodide.js");
const runtime = loadPyodide({
  indexURL: new URL("./", self.location.href).href,
});
self.onmessage = async ({ data: { path, data } }) => {
  try {
    const py = await runtime;
    const figure = path === "figure";
    await py.loadPackage(
      figure ? ["pandas", "matplotlib"] : ["pandas", "scipy"],
    );
    const source = await (
      await fetch(figure ? "plot.py" : "analysis_tools.py")
    ).text();
    py.globals.set("payload", JSON.stringify(data));
    py.globals.set("source", source);
    const result = py.runPython(
      source +
        "\n" +
        `
import base64,json
request=json.loads(payload)
fmt=request.pop("format",None)
if fmt:
    try:
        if fmt=="Python":
            result=source+f"\\nopen('figure.png','wb').write(draw({request!r},'PNG'))"
        else:
            raw=draw(request,fmt)
            result=base64.b64encode(raw).decode() if fmt=='Preview' else raw
    finally:
        plt.close('all')
else:
    result=json.dumps(dict(text=calculate(request),code=source+f"\\nprint(calculate({request!r}))"))
result
`,
    );
    self.postMessage({
      result: typeof result === "string" ? result : result.toJs().slice(),
    });
    if (typeof result !== "string") result.destroy();
  } catch (e) {
    self.postMessage({ error: e.message.trim().split("\n").pop() });
  }
};
