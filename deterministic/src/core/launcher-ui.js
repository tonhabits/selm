export function renderLauncherHTML() {
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SELM Launcher — manager aplikasi & versi</title>
<style>
*{box-sizing:border-box}body{margin:0;font:14px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0b0f14;color:#e6edf3}
header{padding:18px 24px;border-bottom:1px solid #22303d;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between}
h1{margin:0;font-size:20px}.meta{color:#8b9bb0;font-size:12px;font-family:ui-monospace,Menlo,Consolas,monospace}
main{padding:20px 24px;max-width:1180px;margin:0 auto}
section{background:#121a23;border:1px solid #22303d;border-radius:10px;padding:14px 16px;margin-bottom:16px}
h2{margin:0 0 10px;font-size:14px;color:#c9d1d9}
table{width:100%;border-collapse:collapse;font-size:13px}th,td{padding:6px 8px;border-bottom:1px solid #1c2733;text-align:left;vertical-align:top}
th{color:#8b9bb0;font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:.04em}
button{background:#1c2733;color:#e6edf3;border:1px solid #2d3f50;border-radius:7px;padding:5px 10px;font-size:12px;cursor:pointer;margin:2px}
button:hover{border-color:#4cc2ff}button.primary{background:#1f6feb;border-color:#1f6feb}button.danger{border-color:#f85149;color:#f85149}
.badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;border:1px solid #2d3f50}
.badge.online{color:#3fb950;border-color:#3fb95066}.badge.offline{color:#8b9bb0}.badge.incompatible{color:#d29922;border-color:#d2992266}
.badge.active{color:#4cc2ff;border-color:#4cc2ff66}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:900px){.grid{grid-template-columns:1fr}}
.note{color:#d29922;font-size:12px;margin-top:8px}
.kv{display:flex;gap:8px;font-size:12px;padding:3px 0}.kv span{color:#8b9bb0;min-width:120px}
.doc-list{max-height:260px;overflow:auto;border:1px solid #22303d;border-radius:8px;padding:6px}
.doc-item{padding:4px 6px;border-radius:6px;cursor:pointer;font-size:12px}.doc-item:hover{background:#1c2733}.doc-item.sel{background:#1f6feb33;color:#4cc2ff}
pre{white-space:pre-wrap;word-break:break-word;background:#0b0f14;border:1px solid #22303d;border-radius:8px;padding:12px;max-height:420px;overflow:auto;font-size:12px}
.previews{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}
.pv{border:1px solid #22303d;border-radius:8px;overflow:hidden;background:#0b0f14}.pv img{display:block;width:100%;height:auto}.pv .cap{padding:6px 8px;font-size:11px;color:#8b9bb0}
#msg{font-size:12px;color:#4cc2ff;margin-left:8px}
</style>
</head>
<body>
<header>
  <div>
    <h1>SELM Launcher <span class="meta">manager aplikasi &amp; versi</span></h1>
    <div class="meta" id="l-meta">memuat…</div>
  </div>
  <div><span id="l-server" class="badge offline">server: …</span> <button id="l-refresh">Refresh</button><span id="msg"></span></div>
</header>
<main>
  <section>
    <h2>Versi &amp; aplikasi</h2>
    <table>
      <thead><tr><th>Versi</th><th>Status</th><th>Channel</th><th>Data schema</th><th>Rilis</th><th>Aksi</th></tr></thead>
      <tbody id="l-versions"></tbody>
    </table>
    <div class="note">Install / reinstall / switch hanya menulis <code>versions/&lt;versi&gt;</code> dan <code>active.json</code>; data pengguna di <code>~/.selm/data</code> dan <code>account.json</code> tidak disentuh. Uninstall versi tidak menghapus data.</div>
  </section>
  <div class="grid">
    <section>
      <h2>Server official</h2>
      <div id="l-server-info"></div>
      <div class="note">Server official SELM adalah server lokal/self-hosted (<code>/api/health</code>, apiVersion v1, minClient). Tidak ada cloud proprietary; bila offline, fitur lokal tetap jalan.</div>
    </section>
    <section>
      <h2>Data &amp; akun</h2>
      <div id="l-data"></div>
      <div style="margin-top:8px">
        <button id="l-backup">Backup data</button>
        <button id="l-logout">Logout</button>
        <button id="l-delete" class="danger">Hapus akun…</button>
      </div>
      <div class="note">Data hanya dihapus lewat aksi eksplisit logout / hapus akun (konfirmasi dua langkah).</div>
    </section>
  </div>
  <div class="grid">
    <section>
      <h2>Dokumentasi in-app (lokal, tanpa GitHub)</h2>
      <div class="doc-list" id="l-docs"></div>
      <pre id="l-doc-view">Pilih dokumen…</pre>
    </section>
    <section>
      <h2>Preview</h2>
      <div class="previews" id="l-previews"></div>
      <div class="note">Preview lokal dari <code>deterministic/benchmarks/rust/</code>; halaman demo web ada di <a href="/" style="color:#4cc2ff">/</a>.</div>
    </section>
  </div>
</main>
<script>
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
let STATE = null;
function msg(t){ $("msg").textContent = t || ""; setTimeout(()=>{ if($("msg").textContent===t) $("msg").textContent=""; }, 4000); }
async function post(path, body){
  const r = await fetch(path, { method:"POST", headers:{"content-type":"application/json"}, body: JSON.stringify(body||{}) });
  return r.json();
}
async function load(){
  const res = await fetch("/api/launcher/state").then(r=>r.json());
  STATE = res;
  $("l-meta").textContent = "active " + (res.active || "(belum ada)") + " · latest " + (res.manifest?.latest || "?") + " · client " + (res.currentVersion || "?");
  const sb = $("l-server");
  sb.textContent = "server: " + res.server.status;
  sb.className = "badge " + res.server.status;
  $("l-server-info").innerHTML = "<div class='kv'><span>Status</span><b>" + esc(res.server.status) + "</b></div>" +
    (res.server.health ? "<div class='kv'><span>Version</span><b>" + esc(res.server.health.version) + "</b></div><div class='kv'><span>API</span><b>" + esc(res.server.health.apiVersion) + " · minClient " + esc(res.server.health.minClient) + "</b></div><div class='kv'><span>Data schema</span><b>" + esc(res.server.health.dataSchema) + "</b></div>" : "<div class='kv'><span>Error</span><b>" + esc(res.server.error || "-") + "</b></div>");
  $("l-versions").innerHTML = (res.versions||[]).map(v => "<tr><td><b>" + esc(v.version) + "</b>" + (v.active ? " <span class='badge active'>active</span>" : "") + "<div class='meta'>" + esc(v.tag||"") + "</div></td><td>" + (v.installed ? "terpasang" : "tersedia") + "</td><td>" + esc(v.channel||"-") + "</td><td>" + esc(v.dataSchema ?? 1) + "</td><td class='meta'>" + esc(v.releasedAt||"-") + "</td><td>" +
    (!v.installed ? "<button data-install='"+esc(v.version)+"'>Install</button>" : "") +
    (v.installed && !v.active ? "<button class='primary' data-switch='"+esc(v.version)+"'>Switch</button>" : "") +
    (v.installed ? "<button data-reinstall='"+esc(v.version)+"'>Reinstall</button>" : "") +
    (v.installed ? "<button class='danger' data-uninstall='"+esc(v.version)+"'>Uninstall</button>" : "") +
    "</td></tr>").join("");
  const d = res.data || {};
  $("l-data").innerHTML = "<div class='kv'><span>Home</span><b>" + esc(d.home) + "</b></div><div class='kv'><span>Data</span><b>" + esc(d.dataDir) + "</b></div><div class='kv'><span>Schema</span><b>" + esc(d.schema) + "</b></div><div class='kv'><span>Projects</span><b>" + esc(d.projects) + "</b></div><div class='kv'><span>Ukuran</span><b>" + esc(d.bytes) + " B</b></div><div class='kv'><span>Backups</span><b>" + esc(d.backups) + "</b></div><div class='kv'><span>Akun</span><b>" + (d.account?.exists ? (d.account.loggedIn ? "login (" + esc(d.account.user||"user") + ")" : "logout") : "belum login") + "</b></div>";
  $("l-docs").innerHTML = (res.docs||[]).map(x => "<div class='doc-item' data-doc='"+esc(x.path)+"'>" + esc(x.title) + " <span class='meta'>" + esc(x.path) + "</span></div>").join("");
  $("l-previews").innerHTML = (res.previews||[]).map(p => "<div class='pv'><img src='/api/launcher/preview/" + encodeURIComponent(p.name) + "' alt='" + esc(p.title) + "' loading='lazy'><div class='cap'>" + esc(p.title) + "</div></div>").join("") || "<div class='note'>Tidak ada preview lokal.</div>";
}
document.addEventListener("click", async (e) => {
  const t = e.target.closest?.("button, .doc-item");
  if (!t) return;
  try {
    if (t.dataset.install) { const r = await post("/api/launcher/install", { version: t.dataset.install }); msg(r.ok ? "Installed " + t.dataset.install : "Install: " + (r.error||r.result?.error)); await load(); }
    else if (t.dataset.reinstall) { const r = await post("/api/launcher/reinstall", { version: t.dataset.reinstall }); msg(r.ok ? "Reinstalled " + t.dataset.reinstall : "Reinstall: " + (r.error||r.result?.error)); await load(); }
    else if (t.dataset.switch) { const r = await post("/api/launcher/switch", { version: t.dataset.switch }); msg(r.ok ? "Switched to " + t.dataset.switch : "Switch: " + (r.error||r.result?.error)); await load(); }
    else if (t.dataset.uninstall) { const active = STATE?.active === t.dataset.uninstall; if (!window.confirm("Uninstall versi " + t.dataset.uninstall + "? Data pengguna tidak dihapus.")) return; const r = await post("/api/launcher/uninstall", { version: t.dataset.uninstall, confirm: active }); msg(r.ok ? "Uninstalled " + t.dataset.uninstall : "Uninstall: " + (r.error||r.result?.error)); await load(); }
    else if (t.dataset.doc) { document.querySelectorAll(".doc-item").forEach(x=>x.classList.remove("sel")); t.classList.add("sel"); const r = await fetch("/api/launcher/docs?path=" + encodeURIComponent(t.dataset.doc)).then(x=>x.json()); $("l-doc-view").textContent = r.ok ? r.content : ("Error: " + r.error); }
  } catch (err) { msg(String(err.message || err)); }
});
$("l-refresh").addEventListener("click", load);
$("l-backup").addEventListener("click", async () => { const r = await post("/api/launcher/data/backup", {}); msg(r.ok ? "Backup: " + r.path : "Backup gagal"); await load(); });
$("l-logout").addEventListener("click", async () => { const r = await post("/api/launcher/account/logout", {}); msg(r.ok ? "Logout (data tetap aman)" : "Logout gagal"); await load(); });
$("l-delete").addEventListener("click", async () => { if (!window.confirm("Hapus akun dan data pengguna? Tindakan ini tidak bisa dibatalkan.")) return; if (!window.confirm("Konfirmasi kedua: yakin hapus SEMUA data di ~/.selm/data?")) return; const r = await post("/api/launcher/account/delete", { confirm: true }); msg(r.ok ? "Akun & data dihapus" : "Hapus akun: " + (r.error||"")); await load(); });
load().catch(e => { $("l-meta").textContent = "Error: " + e.message; });
</script>
</body>
</html>`;
}
