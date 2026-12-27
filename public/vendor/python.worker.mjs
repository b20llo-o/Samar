// بايثون عبر Pyodide. ملف ثابت لأن Pyodide لا يعمل إلا في عامل من نوع module.
const PY = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/", post = (type, text) => self.postMessage({ type, text });
self.onmessage = async ({ data: { code, input } }) => {
  try {
    post("status", "load"); const { loadPyodide } = await import(`${PY}pyodide.mjs`), py = await loadPyodide({ indexURL: PY }), lines = input.split("\n");
    py.setStdout({ batched: (s) => post("out", `${s}\n`) }); py.setStderr({ batched: (s) => post("out", `${s}\n`) }); py.setStdin({ stdin: () => lines.shift() ?? null });
    await py.loadPackagesFromImports(code); post("status", "run"); const r = await py.runPythonAsync(code); if (r !== undefined && r !== null) post("out", `${String(r)}\n`);
  } catch (e) { post("err", e?.message ?? String(e)); }
  self.postMessage({ type: "end" });
};
