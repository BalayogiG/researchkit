"""Fetch the pinned Pyodide distribution subset for GitHub Pages."""
from pathlib import Path
import hashlib, subprocess,json,concurrent.futures

folder=Path('.pages-python')
folder.mkdir(exist_ok=True)
def download(file,sha=None):
    target=folder/file
    if not target.exists() or (sha and hashlib.sha256(target.read_bytes()).hexdigest()!=sha):
        subprocess.run(['curl','-fsSL','--retry','3','https://cdn.jsdelivr.net/pyodide/v0.27.7/full/'+file,'-o',str(target)+'.tmp'], check=True)
        Path(str(target)+'.tmp').replace(target)
    if sha and hashlib.sha256(target.read_bytes()).hexdigest()!=sha:
        raise ValueError(file)
    return target
db=json.loads(download('pyodide-lock.json').read_text())['packages']
files=dict.fromkeys(['pyodide.js','pyodide.asm.js','pyodide.asm.wasm','python_stdlib.zip'])
def add(k):
    item=db[k]
    if item['file_name'] in files:return
    files[item['file_name']]=item['sha256']
    for dep in item['depends']:add(dep)
for name in ['matplotlib','scipy','pandas']:add(name)
with concurrent.futures.ThreadPoolExecutor(6) as pool:
    for file in pool.map(download,files,files.values()):print(file)
