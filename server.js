// server.js — the whole back end. No packages to install: run `node server.js`.
// It does two jobs:
//   1. serves the page in /public
//   2. takes one idea at POST /api/repurpose and asks Gemini for a post per platform
// The API key stays here on the server. The browser never sees it.

const http = require("http");
const fs = require("fs");
const path = require("path");
const { buildPrompt, PLATFORMS, demoPosts } = require("./prompt");

// ---- 1. Read settings from .env (tiny loader, so we need no packages) ----
loadEnv(path.join(__dirname, ".env"));
const API_KEY = process.env.GEMINI_API_KEY || "";
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const PORT = process.env.PORT || 3000;

// ---- 2. Ask Gemini ----
async function askGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      // JSON mode: Gemini escapes line breaks inside the posts properly
      generationConfig: { responseMimeType: "application/json" },
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `Gemini said ${res.status}`);
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
}

// The model is asked for JSON, but sometimes wraps it in ```json fences. Strip them.
function readJson(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("The AI did not send back JSON. Try again.");
  return JSON.parse(escapeLineBreaks(text.slice(start, end + 1)));
}

// Posts have paragraphs. If the AI puts a real line break inside a "string",
// JSON.parse fails ("Bad control character"). Turn those into \n escapes.
function escapeLineBreaks(json) {
  let out = "";
  let inString = false;
  for (let i = 0; i < json.length; i++) {
    const c = json[i];
    if (inString && c === "\\") { out += c + json[++i]; continue; } // keep existing escapes
    if (c === '"') inString = !inString;
    if (inString && c === "\n") out += "\\n";
    else if (inString && c === "\r") out += "\\r";
    else if (inString && c === "\t") out += "\\t";
    else out += c;
  }
  return out;
}

// ---- 3. The /api/repurpose route ----
async function repurpose(body) {
  const idea = String(body.idea || "").trim().slice(0, 1500);
  const tone = String(body.tone || "friendly").slice(0, 40);
  const platforms = (body.platforms || []).filter((p) => PLATFORMS[p]);
  if (!idea) throw new Error("Type an idea first.");
  if (!platforms.length) throw new Error("Pick at least one platform.");

  // No key yet? Send sample posts so the page still works in class.
  if (!API_KEY) return { demo: true, posts: demoPosts(idea, platforms) };

  const text = await askGemini(buildPrompt(idea, tone, platforms));
  const answer = readJson(text);

  // Keep only the platforms we asked for, and make sure each post is plain text
  const posts = {};
  for (const p of platforms) {
    const post = answer[p];
    if (post) posts[p] = typeof post === "string" ? post : Object.values(post).join("\n");
  }
  return { demo: false, posts };
}

// ---- 4. A plain Node web server ----
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };

http
  .createServer(async (req, res) => {
    if (req.method === "POST" && req.url === "/api/repurpose") {
      try {
        const body = JSON.parse(await readBody(req));
        sendJson(res, 200, await repurpose(body));
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
      return;
    }

    // Anything else: a file from /public
    const name = req.url === "/" ? "index.html" : req.url.split("?")[0].slice(1);
    const file = path.join(__dirname, "public", path.normalize(name));
    if (!file.startsWith(path.join(__dirname, "public"))) return res.writeHead(403).end();
    fs.readFile(file, (err, content) => {
      if (err) return res.writeHead(404).end("Not found");
      res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "text/plain" });
      res.end(content);
    });
  })
  .listen(PORT, () => {
    console.log(`Repurposer running at http://localhost:${PORT}`);
    console.log(API_KEY ? `Using ${MODEL}` : "No GEMINI_API_KEY yet: running in demo mode");
  });

// ---- helpers ----
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 20000) req.destroy(); // nobody needs a 20 KB idea
    });
    req.on("end", () => resolve(data || "{}"));
    req.on("error", reject);
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
}

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
}
