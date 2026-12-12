import fs from "node:fs";
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const files = fs
  .readdirSync("out", { recursive: true })
  .filter(
    (x) =>
      /\.(html|js|mjs|css|woff2|png|webmanifest|txt)$/.test(x) && x !== "sw.js",
  )
  .map((x) => base + "/" + encodeURI(x).replace(/index.html$/, ""));
if (base) {
  fs.writeFileSync("out/.nojekyll", "");
  fs.cpSync(".pages-python", "out/runtime", { recursive: true });
  for (const src of ["plot.py", "analysis_tools.py", "scripts/science.js"])
    fs.copyFileSync(src, "out/runtime/" + src.split("/").pop());
}
fs.writeFileSync(
  "out/sw.js",
  `const prefix="rk${base}-",version=prefix+"${Date.now()}"
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(${JSON.stringify(files)})).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(a=>Promise.all(a.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{
 const req=e.request
 if(req.method!=="GET"||!req.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
 const cache=await caches.open(version)
 const hit=await cache.match(req,{ignoreSearch:true})
 if(hit)return hit
 try{
 const response=await fetch(req)
 if(response.ok&&req.url.startsWith(self.registration.scope+"runtime/"))await cache.put(req,response.clone())
 return response
 }catch(err){if(req.mode==="navigate")return cache.match("${base}/");throw err}
 })())
}`,
);
// PDF.js embeds an absolute build path in its Node-only fallback.
if (base) {
  const dir = "out/_next/static/chunks/";
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".js"))) {
    const js = fs.readFileSync(dir + file, "utf8");
    const prefix = "file://" + process.cwd() + "/";
    if (js.includes(prefix))
      fs.writeFileSync(dir + file, js.replaceAll(prefix, "file:///app/"));
  }
}
