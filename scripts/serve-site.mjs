#!/usr/bin/env node
// Zero-dependency, no-cache, root-jailed static server for local landing and staged Pages preview.
// Usage: node scripts/serve-site.mjs [--root .pages-build] [--subpath /open-design-system] [--port 4321] [--host 127.0.0.1]

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".vtt": "text/vtt; charset=utf-8",
  ".wav": "audio/wav",
  ".webmanifest": "application/manifest+json",
};

export function startServer({ root = ".pages-build", subpath = "/", port = 4321, host = "127.0.0.1" } = {}) {
  const realRoot = fs.realpathSync(path.resolve(root));
  const cleanSub = String(subpath || "").trim().replace(/^\/+|\/+$/g, "");
  const prefix = cleanSub ? `/${cleanSub}/` : "/";

  return new Promise((resolvePromise, rejectPromise) => {
    const server = http.createServer((req, res) => {
      if (req.method !== "GET" && req.method !== "HEAD") {
        res.writeHead(405, { allow: "GET, HEAD" }).end();
        return;
      }
      let pathname;
      try {
        pathname = decodeURIComponent(new URL(req.url || "/", `http://${host}`).pathname);
      } catch {
        res.writeHead(400).end("Bad request");
        return;
      }
      if (pathname.includes("\0")) {
        res.writeHead(400).end("Bad request");
        return;
      }
      if (prefix !== "/") {
        if (pathname === `/${cleanSub}`) {
          res.writeHead(308, { location: prefix }).end();
          return;
        }
        if (!pathname.startsWith(prefix)) {
          res.writeHead(404).end("Not found");
          return;
        }
        pathname = pathname.slice(prefix.length - 1);
      }
      const segs = pathname.split("/").filter(Boolean);
      if (segs.some((s) => s === ".." || s.startsWith("."))) {
        res.writeHead(403).end("Forbidden");
        return;
      }
      let candidate = path.join(realRoot, ...segs);
      try {
        if (fs.statSync(candidate).isDirectory()) candidate = path.join(candidate, "index.html");
        const real = fs.realpathSync(candidate);
        if (real !== realRoot && !real.startsWith(realRoot + path.sep)) {
          res.writeHead(403).end("Forbidden");
          return;
        }
        const data = fs.readFileSync(real);
        const ext = path.extname(real).toLowerCase();
        res.writeHead(200, {
          "content-type": MIME[ext] || "application/octet-stream",
          "cache-control": "no-cache",
          "content-length": String(data.length),
          "x-content-type-options": "nosniff",
        });
        res.end(req.method === "HEAD" ? undefined : data);
      } catch {
        res.writeHead(404).end("Not found");
      }
    });
    server.once("error", rejectPromise);
    server.listen(port, host, () => {
      const addr = server.address();
      resolvePromise({ server, url: `http://${host}:${addr.port}${prefix}` });
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const get = (name, def) => {
    const i = argv.indexOf(name);
    if (i >= 0 && argv[i + 1] !== undefined) return argv[i + 1];
    const p = argv.find((a) => a.startsWith(name + "="));
    return p ? p.slice(name.length + 1) : def;
  };
  const { url } = await startServer({
    root: get("--root", ".pages-build"),
    subpath: get("--subpath", "/open-design-system"),
    port: Number(get("--port", "4321")),
    host: get("--host", "127.0.0.1"),
  });
  console.log(`Serving Open Design System at ${url}`);
}
