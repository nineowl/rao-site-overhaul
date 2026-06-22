import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const srcDir = path.join(root, "src");
const dataPath = path.join(srcDir, "_data", "site.json");
const port = Number(process.env.ADMIN_PORT || 3340);
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const commands = {
  build: ["run", "build"],
  deployDryRun: ["run", "deploy:dry-run"],
  deploy: ["run", "deploy"]
};

function readData() {
  return JSON.parse(readFileSync(dataPath, "utf8"));
}

function writeData(data) {
  writeFileSync(dataPath, `${JSON.stringify(data, null, 2)}\n`);
}

function slugify(value) {
  return String(value || "image")
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "image";
}

function send(res, status, payload, type = "application/json") {
  const body = typeof payload === "string" ? payload : JSON.stringify(payload, null, 2);
  res.writeHead(status, {
    "Content-Type": `${type}; charset=utf-8`,
    "Cache-Control": "no-store"
  });
  res.end(body);
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function runNpmScript(name) {
  return new Promise((resolve, reject) => {
    const args = commands[name];
    if (!args) {
      reject(new Error("Unknown command"));
      return;
    }
    const child = spawn(npmCommand, args, {
      cwd: root,
      shell: true,
      windowsHide: true
    });
    const output = [];
    child.stdout.on("data", (data) => output.push(data.toString()));
    child.stderr.on("data", (data) => output.push(data.toString()));
    child.on("error", (error) => {
      error.output = output.join("").trim();
      reject(error);
    });
    child.on("exit", (code) => {
      const text = output.join("").trim();
      if (code) {
        reject(new Error(text || `Command failed with exit code ${code}`));
        return;
      }
      resolve(text || "Done.");
    });
  });
}

function html() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>RAO Admin</title>
  <style>
    :root { --bg:#090b0d; --panel:#101417; --text:#d8f6ff; --muted:#7fa8b7; --cyan:#6cc2e4; --line:rgba(108,194,228,.28); }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); color: var(--text); font: 15px/1.45 Arial, Helvetica, sans-serif; }
    a { color: var(--cyan); }
    button, input, textarea, select { font: inherit; }
    .app { width: min(1180px, calc(100% - 24px)); margin: 0 auto; padding: 18px 0 48px; }
    header { display: flex; justify-content: space-between; gap: 18px; align-items: center; border-bottom: 1px solid var(--line); padding-bottom: 16px; margin-bottom: 18px; }
    h1, h2, h3 { margin: 0; color: var(--cyan); text-transform: uppercase; }
    h1 { font-size: clamp(2.2rem, 8vw, 5.4rem); line-height: .86; }
    h2 { margin-bottom: 12px; }
    h3 { font-size: .9rem; letter-spacing: .12em; }
    .tabs, .row { display: flex; flex-wrap: wrap; gap: 8px; }
    button { min-height: 38px; border: 1px solid var(--cyan); background: transparent; color: var(--cyan); padding: 0 12px; cursor: pointer; text-transform: uppercase; font-weight: 700; }
    button:hover, button[aria-pressed="true"] { background: var(--cyan); color: var(--bg); }
    .panel { border: 1px solid var(--line); background: var(--panel); padding: 14px; margin-bottom: 14px; }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    label { display: grid; gap: 5px; color: var(--muted); font-size: .78rem; letter-spacing: .1em; text-transform: uppercase; }
    input, textarea, select { width: 100%; border: 1px solid var(--line); background: #050708; color: var(--text); padding: 10px; }
    textarea { min-height: 120px; resize: vertical; }
    .hidden { display: none; }
    .item { display: grid; gap: 10px; border-top: 1px solid var(--line); padding-top: 12px; margin-top: 12px; }
    .item-actions { display:flex; justify-content:flex-end; }
    .muted { color: var(--muted); }
    .command-output { min-height: 120px; max-height: 260px; overflow: auto; white-space: pre-wrap; border: 1px solid var(--line); background: #050708; padding: 12px; color: var(--muted); }
    .danger { border-color: #ff8f73; color: #ff8f73; }
    .danger:hover { background: #ff8f73; color: var(--bg); }
    @media (max-width: 760px) { .grid { grid-template-columns: 1fr; } header { align-items:flex-start; flex-direction:column; } }
  </style>
</head>
<body>
  <div class="app">
    <header>
      <div>
        <h1>RAO Admin</h1>
        <p class="muted">Edits src/_data/site.json in this copied folder.</p>
      </div>
      <a href="http://localhost:8090/" target="_blank">Preview Site</a>
    </header>

    <nav class="tabs">
      <button data-tab="basics" aria-pressed="true">Basics</button>
      <button data-tab="shows">Events</button>
      <button data-tab="people">People</button>
      <button data-tab="videos">Videos</button>
      <button data-tab="links">Links</button>
    </nav>

    <main>
      <section id="basicsTab" class="panel">
        <h2>Basics</h2>
        <div class="grid">
          <label>Site Title<input id="siteTitle"></label>
          <label>Short Title<input id="shortTitle"></label>
          <label>Favicon URL<input id="favicon"></label>
          <label>Tagline<input id="tagline"></label>
          <label>Contact Email<input id="contactEmail"></label>
          <label>Mailing List URL<input id="mailingListUrl"></label>
          <label>No Events Text<input id="emptyShowsText"></label>
          <label>Hero Image<input id="heroImage"></label>
        </div>
        <label>Hero Text<textarea id="heroText"></textarea></label>
        <label>About Text<textarea id="aboutText"></textarea></label>
        <div class="panel">
          <h3>Upload Image</h3>
          <div class="grid">
            <label>Destination
              <select id="uploadTarget">
                <option value="uploads">Profile / page image</option>
                <option value="gallery">Gallery image</option>
              </select>
            </label>
            <label>Image File<input id="imageUpload" type="file" accept="image/*,.ico"></label>
          </div>
          <button id="uploadImage">Upload Image</button>
          <button id="uploadFavicon">Upload As Favicon</button>
          <p class="muted" id="uploadResult"></p>
        </div>
      </section>

      <section id="showsTab" class="panel hidden">
        <h2>Events / Shows</h2>
        <div id="showsList"></div>
        <button id="addShow">Add Event</button>
      </section>

      <section id="peopleTab" class="panel hidden">
        <h2>Members</h2>
        <div id="membersList"></div>
        <button id="addMember">Add Member</button>
        <h2>Collaborators</h2>
        <div id="collaboratorsList"></div>
        <button id="addCollaborator">Add Collaborator</button>
      </section>

      <section id="videosTab" class="panel hidden">
        <h2>Videos</h2>
        <div id="videosList"></div>
        <button id="addVideo">Add Video</button>
      </section>

      <section id="linksTab" class="panel hidden">
        <h2>Social Links</h2>
        <div id="linksList"></div>
        <button id="addLink">Add Link</button>
      </section>

      <div class="row">
        <button id="save">Save</button>
        <button id="reload">Reload</button>
      </div>

      <section class="panel">
        <h2>Build / Deploy</h2>
        <p class="muted">Build checks the generated site. Deploy uploads it to DreamHost using this folder's .env.</p>
        <div class="row">
          <button id="buildSite">Build</button>
          <button id="dryRunDeploy">Deploy Dry Run</button>
          <button id="deploySite" class="danger">Deploy Live</button>
        </div>
        <pre id="commandOutput" class="command-output">No command run yet.</pre>
      </section>
    </main>
  </div>

  <script>
    let data = null;
    const $ = (id) => document.getElementById(id);

    async function api(path, options = {}) {
      const response = await fetch(path, { ...options, headers: { "Content-Type": "application/json", ...(options.headers || {}) } });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Request failed");
      return payload;
    }

    function escapeHtml(value) {
      return String(value || "").replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
    }

    function showTab(name) {
      document.querySelectorAll("[data-tab]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.tab === name)));
      ["basics", "shows", "people", "videos", "links"].forEach((tab) => $(tab + "Tab").classList.toggle("hidden", tab !== name));
    }

    function itemFields(collection, index, fields) {
      return '<div class="item">' + fields.map((field) => '<label>' + field.label + '<input data-collection="' + collection + '" data-index="' + index + '" data-key="' + field.key + '" value="' + escapeHtml(field.value) + '"></label>').join("") + '<div class="item-actions"><button data-remove="' + collection + '" data-index="' + index + '">Remove</button></div></div>';
    }

    function renderCollection(id, collection, fields) {
      $(id).innerHTML = (data[collection] || []).map((item, index) => itemFields(collection, index, fields(item))).join("");
    }

    function render() {
      $("siteTitle").value = data.siteTitle || "";
      $("shortTitle").value = data.shortTitle || "";
      $("favicon").value = data.favicon || "";
      $("tagline").value = data.tagline || "";
      $("contactEmail").value = data.contactEmail || "";
      $("mailingListUrl").value = data.mailingListUrl || "";
      $("emptyShowsText").value = data.emptyShowsText || "";
      $("heroImage").value = data.hero?.image || "";
      $("heroText").value = data.hero?.text || "";
      $("aboutText").value = data.about?.text || "";

      renderCollection("showsList", "shows", (show) => [
        { key: "title", label: "Event Title", value: show.title },
        { key: "date", label: "Date", value: show.date },
        { key: "time", label: "Time", value: show.time },
        { key: "venue", label: "Venue", value: show.venue },
        { key: "location", label: "Location", value: show.location },
        { key: "url", label: "URL", value: show.url }
      ]);
      renderCollection("membersList", "members", (person) => [
        { key: "name", label: "Name", value: person.name },
        { key: "role", label: "Role", value: person.role },
        { key: "group", label: "Group", value: person.group || "main" },
        { key: "image", label: "Image URL", value: person.image },
        { key: "bio", label: "Mini Bio", value: person.bio }
      ]);
      renderCollection("collaboratorsList", "collaborators", (person) => [
        { key: "name", label: "Name", value: person.name },
        { key: "role", label: "Role", value: person.role },
        { key: "image", label: "Image URL", value: person.image },
        { key: "bio", label: "Mini Bio", value: person.bio }
      ]);
      renderCollection("videosList", "videos", (video) => [
        { key: "title", label: "Title", value: video.title },
        { key: "youtubeId", label: "YouTube ID", value: video.youtubeId }
      ]);
      renderCollection("linksList", "socialLinks", (link) => [
        { key: "label", label: "Label", value: link.label },
        { key: "url", label: "URL", value: link.url }
      ]);
    }

    function collectForm() {
      data.siteTitle = $("siteTitle").value;
      data.shortTitle = $("shortTitle").value;
      data.favicon = $("favicon").value;
      data.tagline = $("tagline").value;
      data.contactEmail = $("contactEmail").value;
      data.mailingListUrl = $("mailingListUrl").value;
      data.emptyShowsText = $("emptyShowsText").value;
      data.hero = { ...(data.hero || {}), image: $("heroImage").value, text: $("heroText").value };
      data.about = { ...(data.about || {}), text: $("aboutText").value };
      document.querySelectorAll("[data-collection]").forEach((input) => {
        const collection = input.dataset.collection;
        const index = Number(input.dataset.index);
        const key = input.dataset.key;
        data[collection][index][key] = input.value;
      });
    }

    async function load() {
      data = await api("/api/data");
      render();
    }

    async function save() {
      collectForm();
      await api("/api/data", { method: "POST", body: JSON.stringify(data) });
      alert("Saved.");
    }

    async function uploadImage() {
      const file = $("imageUpload").files[0];
      if (!file) {
        alert("Choose an image first.");
        return;
      }
      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(file);
      });
      const result = await api("/api/upload", {
        method: "POST",
        body: JSON.stringify({
          target: $("uploadTarget").value,
          name: file.name,
          dataUrl
        })
      });
      $("uploadResult").textContent = "Uploaded: " + result.url + "  (paste this into an image field)";
      $("heroImage").value = $("uploadTarget").value === "uploads" ? result.url : $("heroImage").value;
    }

    async function uploadFavicon() {
      const file = $("imageUpload").files[0];
      if (!file) {
        alert("Choose an image first.");
        return;
      }
      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(file);
      });
      const result = await api("/api/upload", {
        method: "POST",
        body: JSON.stringify({ target: "uploads", name: file.name, dataUrl })
      });
      $("favicon").value = result.url;
      $("uploadResult").textContent = "Favicon uploaded: " + result.url;
    }

    async function runCommand(name) {
      $("commandOutput").textContent = "Running " + name + "...";
      try {
        const result = await api("/api/run", { method: "POST", body: JSON.stringify({ command: name }) });
        $("commandOutput").textContent = result.output || "Done.";
      } catch (error) {
        $("commandOutput").textContent = error.message;
      }
    }

    document.querySelectorAll("[data-tab]").forEach((button) => button.addEventListener("click", () => showTab(button.dataset.tab)));
    document.body.addEventListener("click", (event) => {
      const remove = event.target.closest("[data-remove]");
      if (remove) {
        data[remove.dataset.remove].splice(Number(remove.dataset.index), 1);
        render();
      }
    });
    $("addShow").addEventListener("click", () => { data.shows.push({ title: "", date: "", time: "", venue: "", location: "", url: "" }); render(); });
    $("addMember").addEventListener("click", () => { data.members.push({ name: "", role: "", group: "main", image: "", bio: "" }); render(); });
    $("addCollaborator").addEventListener("click", () => { data.collaborators.push({ name: "", role: "", image: "", bio: "" }); render(); });
    $("addVideo").addEventListener("click", () => { data.videos.push({ title: "", youtubeId: "" }); render(); });
    $("addLink").addEventListener("click", () => { data.socialLinks.push({ label: "", url: "" }); render(); });
    $("save").addEventListener("click", save);
    $("reload").addEventListener("click", load);
    $("uploadImage").addEventListener("click", uploadImage);
    $("uploadFavicon").addEventListener("click", uploadFavicon);
    $("buildSite").addEventListener("click", () => runCommand("build"));
    $("dryRunDeploy").addEventListener("click", () => runCommand("deployDryRun"));
    $("deploySite").addEventListener("click", () => runCommand("deploy"));
    load().catch((error) => alert(error.message));
  </script>
</body>
</html>`;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname === "/" || url.pathname === "/admin") {
      send(res, 200, html(), "text/html");
      return;
    }
    if (req.method === "GET" && url.pathname === "/api/data") {
      send(res, 200, readData());
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/data") {
      writeData(await readBody(req));
      send(res, 200, { ok: true });
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/upload") {
      const body = await readBody(req);
      const match = String(body.dataUrl || "").match(/^data:([^;]+);base64,(.+)$/);
      if (!match) throw new Error("Invalid image data");
      const ext = path.extname(body.name || "").toLowerCase() || ".png";
      const filename = `${slugify(path.basename(body.name || "image", ext))}-${Date.now()}${ext}`;
      const target = body.target === "gallery" ? "gallery" : "uploads";
      const dir = path.join(srcDir, "images", target);
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, filename), Buffer.from(match[2], "base64"));
      send(res, 200, { ok: true, url: `/images/${target}/${filename}` });
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/run") {
      const body = await readBody(req);
      const output = await runNpmScript(body.command);
      send(res, 200, { ok: true, output });
      return;
    }
    send(res, 404, { error: "Not found" });
  } catch (error) {
    send(res, 500, { error: error.message });
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log(`RAO admin running at http://localhost:${port}/admin`);
});
