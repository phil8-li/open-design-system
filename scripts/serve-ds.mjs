import { createReadStream } from "node:fs"
import { stat } from "node:fs/promises"
import { createServer } from "node:http"
import { extname, join, resolve, sep } from "node:path"

const root = resolve(import.meta.dirname, "../.catalog-build")
const media = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".mjs":"text/javascript; charset=utf-8",
  ".js":"text/javascript; charset=utf-8", ".svg":"image/svg+xml", ".png":"image/png", ".json":"application/json" }
const port = Number(process.env.DS_PORT ?? 8093)
createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname)
    if (path === "/") { response.writeHead(308, { location: "/ds" }).end(); return }
    let file = resolve(root, "." + path)
    if (!file.startsWith(root + sep)) throw new Error("Outside catalog")
    if ((await stat(file)).isDirectory()) file = join(file, "index.html")
    if (!(await stat(file)).isFile()) throw new Error("Not a file")
    response.writeHead(200, { "content-type": media[extname(file)] ?? "text/plain; charset=utf-8", "x-content-type-options":"nosniff" })
    if (request.method === "HEAD") response.end()
    else createReadStream(file).pipe(response)
  } catch { response.writeHead(404, { "content-type":"text/plain; charset=utf-8" }).end("Page not found") }
}).listen(port, "127.0.0.1", () => console.log(`Open Design System · http://localhost:${port}/ds`))
