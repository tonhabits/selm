import { resolveMaterial } from "./materials.js";
import { solidsBounds } from "./solids.js";

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function hexToRgb(hex) {
  const h = String(hex || "#cccccc").replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "c").slice(0, 6);
  return [parseInt(n.slice(0, 2), 16) / 255, parseInt(n.slice(2, 4), 16) / 255, parseInt(n.slice(4, 6), 16) / 255];
}

function mixHex(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const c = ca.map((v, i) => Math.round((v * (1 - t) + cb[i] * t) * 255));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
}

export function buildWalkthroughScene(design) {
  const walls = [];
  const colliders = [];
  const doors = [];
  const floors = [];
  const solids = [];
  const labels = [];
  const rooms = [];
  const wallDefs = [];
  const doorGaps = [];

  const pushSolid = (kind, color, opacity, solid) => {
    if (!solid || !solid.vertices || !solid.faces) return;
    solids.push({ kind, color, opacity, vertices: solid.vertices, faces: solid.faces });
  };

  for (const el of design.elements || []) {
    if (el.type !== "wall") continue;
    const p = el.params || {};
    const [x1, y1] = p.start;
    const [x2, y2] = p.end;
    const L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 1e-6) continue;
    const dx = (x2 - x1) / L;
    const dy = (y2 - y1) / L;
    const thickness = p.thickness ?? 150;
    const height = p.height ?? 2800;
    const base = p.base ?? 0;
    const ops = (p.openings || []).slice().sort((a, b) => a.offset - b.offset);
    const def = { el, x1, y1, x2, y2, L, dx, dy, thickness, height, base, ops, wallIndex: walls.length };
    walls.push({ x1, y1, x2, y2, thickness, height, base, openings: ops });
    wallDefs.push(def);
    for (const o of ops) {
      if (o.kind === "door" && (o.sill ?? 0) <= 0) {
        const oStart = Math.max(0, Math.min(L, o.offset));
        const oEnd = Math.max(oStart, Math.min(L, o.offset + o.width));
        doorGaps.push({ x1: x1 + dx * oStart, y1: y1 + dy * oStart, x2: x1 + dx * oEnd, y2: y1 + dy * oEnd, dx, dy });
      }
    }
  }

  const subtractGaps = (x1, y1, dx, dy, t0, t1) => {
    let intervals = [[t0, t1]];
    for (const g of doorGaps) {
      const gx = g.x2 - g.x1;
      const gy = g.y2 - g.y1;
      const gl = Math.hypot(gx, gy);
      if (gl < 1e-6) continue;
      const parallel = Math.abs((gx * dx + gy * dy) / gl) > 0.999;
      if (!parallel) continue;
      const nx = -dy;
      const ny = dx;
      const d1 = Math.abs((g.x1 - x1) * nx + (g.y1 - y1) * ny);
      const d2 = Math.abs((g.x2 - x1) * nx + (g.y2 - y1) * ny);
      if (d1 > 120 || d2 > 120) continue;
      const g0 = (g.x1 - x1) * dx + (g.y1 - y1) * dy;
      const g1 = (g.x2 - x1) * dx + (g.y2 - y1) * dy;
      const a = Math.min(g0, g1);
      const b = Math.max(g0, g1);
      const next = [];
      for (const [s, e] of intervals) {
        if (b <= s + 1e-6 || a >= e - 1e-6) { next.push([s, e]); continue; }
        if (a > s + 1e-6) next.push([s, a]);
        if (b < e - 1e-6) next.push([b, e]);
      }
      intervals = next;
    }
    return intervals;
  };

  for (const def of wallDefs) {
    const { el, x1, y1, x2, y2, L, dx, dy, thickness, height, base, ops } = def;
    const solidIntervals = [];
    let cursor = 0;
    for (const o of ops) {
      const oStart = Math.max(0, Math.min(L, o.offset));
      const oEnd = Math.max(oStart, Math.min(L, o.offset + o.width));
      if (oStart > cursor + 1e-6) solidIntervals.push([cursor, oStart]);
      const sill = Math.max(0, o.sill ?? 0);
      const oh = Math.min(o.height ?? 2100, Math.max(0, height - sill));
      if (o.kind === "door" && sill <= 0) {
        const hx = x1 + dx * oStart;
        const hy = y1 + dy * oStart;
        const lx = x1 + dx * oEnd;
        const ly = y1 + dy * oEnd;
        const cx = (hx + lx) / 2;
        const cy = (hy + ly) / 2;
        if (!doors.some((d) => Math.hypot(d.cx - cx, d.cy - cy) < 60)) {
          doors.push({
            wall: def.wallIndex, label: o.label || "door",
            x1: hx, y1: hy, x2: lx, y2: ly,
            cx, cy, width: oEnd - oStart, height: oh || 2100, dx, dy,
          });
        }
      } else {
        solidIntervals.push([oStart, oEnd]);
        if (o.kind === "window") {
          const gx1 = x1 + dx * oStart;
          const gy1 = y1 + dy * oStart;
          const gx2 = x1 + dx * oEnd;
          const gy2 = y1 + dy * oEnd;
          const top = base + sill + oh;
          pushSolid("glass", "#8fc7e8", 0.32, {
            vertices: [[gx1, gy1, base + sill], [gx2, gy2, base + sill], [gx2, gy2, top], [gx1, gy1, top]],
            faces: [[0, 1, 2, 3]],
          });
        }
      }
      cursor = Math.max(cursor, oEnd);
    }
    if (cursor < L - 1e-6) solidIntervals.push([cursor, L]);
    for (const [s, e] of solidIntervals) {
      for (const [a, b] of subtractGaps(x1, y1, dx, dy, s, e)) {
        if (b - a < 1) continue;
        colliders.push({ x1: x1 + dx * a, y1: y1 + dy * a, x2: x1 + dx * b, y2: y1 + dy * b, thickness });
      }
    }
    const mat = resolveMaterial(design, el.material);
    const wallColor = mixHex(mat.color, "#ece5d8", 0.62);
    for (const s of el.solids || []) pushSolid("wall", wallColor, 1, s);
  }

  for (const el of design.elements || []) {
    if (el.type === "wall") continue;
    if (el.type === "floor") {
      const p = el.params || {};
      const mat = resolveMaterial(design, el.material);
      const floorColor = mixHex(mat.color, "#d6cfc2", 0.4);
      floors.push({ polygon: p.polygon || [], z: p.z ?? 0, color: floorColor, name: el.name || "Floor" });
      for (const s of el.solids || []) pushSolid("floor", floorColor, 1, s);
    } else if (el.type === "label") {
      const p = el.params || {};
      labels.push({ text: p.text || "", x: p.x ?? 0, y: p.y ?? 0, z: p.z ?? 0, room: p.room || p.text || "" });
    } else if (el.type === "roof") {
      for (const s of el.solids || []) pushSolid("roof", "#d9d2c5", 1, s);
    } else if (el.type === "road") {
      const mat = resolveMaterial(design, el.material);
      for (const s of el.solids || []) pushSolid("road", mat.color, 1, s);
    } else if (["asset", "column", "beam", "stair", "door", "window"].includes(el.type)) {
      const mat = resolveMaterial(design, el.material);
      for (const s of el.solids || []) pushSolid(el.type, mat.color, mat.opacity ?? 1, s);
      if (el.type === "asset" || el.type === "column") {
        const b = solidsBounds(el.solids || []);
        if (Number.isFinite(b.min[0])) {
          const w = b.max[0] - b.min[0];
          const d = b.max[1] - b.min[1];
          if (w > 120 && d > 120) colliders.push({ aabb: true, x1: b.min[0], y1: b.min[1], x2: b.max[0], y2: b.max[1] });
        }
      }
    }
  }

  for (const l of labels) rooms.push({ name: l.room || l.text, x: l.x, y: l.y });

  const b = solidsBounds(design.elements.flatMap((e) => e.solids || []));
  let bounds;
  if (Number.isFinite(b.min[0])) {
    bounds = { minX: b.min[0], minY: b.min[1], maxX: b.max[0], maxY: b.max[1] };
  } else {
    bounds = { minX: 0, minY: 0, maxX: 10000, maxY: 8000 };
  }
  for (const f of floors) {
    for (const [x, y] of f.polygon) {
      bounds.minX = Math.min(bounds.minX, x);
      bounds.minY = Math.min(bounds.minY, y);
      bounds.maxX = Math.max(bounds.maxX, x);
      bounds.maxY = Math.max(bounds.maxY, y);
    }
  }
  return {
    name: design.name || "SELM Walkthrough",
    units: "mm",
    bounds,
    walls,
    colliders,
    doors,
    floors,
    solids,
    labels,
    rooms,
  };
}

export function walkthroughHTML(design, opts = {}) {
  const scene = buildWalkthroughScene(design);
  const data = JSON.stringify(scene).replace(/</g, "\\u003c");
  const title = esc(opts.title || design.name || "SELM Walkthrough");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} — SELM First-Person Walkthrough</title>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#0b0f14;color:#e6edf3;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
#gl{display:block;width:100vw;height:100vh;cursor:crosshair}
.hud{position:fixed;left:14px;top:12px;padding:10px 12px;background:rgba(13,17,23,.78);border:1px solid rgba(230,237,243,.16);border-radius:10px;font-size:12px;line-height:1.55;pointer-events:none;backdrop-filter:blur(6px);max-width:340px}
.hud b{color:#7ee787;font-weight:600}
.hud .room{color:#ffd479;font-weight:600}
.hud .keys{color:#8b949e;font-size:11px;margin-top:4px}
#minimap{position:fixed;right:14px;top:12px;width:230px;height:230px;background:rgba(13,17,23,.82);border:1px solid rgba(230,237,243,.16);border-radius:10px}
.bar{position:fixed;left:14px;right:14px;bottom:12px;display:flex;gap:10px;align-items:center;padding:8px 12px;background:rgba(13,17,23,.8);border:1px solid rgba(230,237,243,.16);border-radius:10px;font-size:12px;backdrop-filter:blur(6px)}
.bar button{background:#21262d;color:#e6edf3;border:1px solid rgba(230,237,243,.2);border-radius:7px;padding:6px 10px;font:inherit;cursor:pointer}
.bar button:hover{background:#30363d}
.bar button.on{background:#1f6feb;border-color:#388bfd}
.bar input[type=range]{flex:1;accent-color:#1f6feb}
.bar .stat{color:#8b949e;min-width:120px;text-align:right}
#hint{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);padding:10px 16px;background:rgba(13,17,23,.85);border:1px solid rgba(230,237,243,.2);border-radius:10px;font-size:13px;pointer-events:none;transition:opacity .3s}
#hint.hide{opacity:0}
.room-jump{position:fixed;left:14px;bottom:64px;display:flex;flex-wrap:wrap;gap:6px;max-width:52vw;z-index:5}
.room-jump button{padding:5px 10px;border-radius:8px;border:1px solid rgba(230,237,243,.25);background:rgba(13,17,23,.72);color:#e6edf3;font-size:12px;cursor:pointer}
.room-jump button:hover{border-color:#4cc2ff;color:#4cc2ff}
</style></head>
<body>
<canvas id="gl"></canvas>
<canvas id="minimap" width="460" height="460"></canvas>
<div class="hud">
  <div><b>SELM</b> first-person walkthrough · ${title}</div>
  <div>Room: <span class="room" id="hud-room">—</span></div>
  <div>Pos: <span id="hud-pos">—</span> · Yaw: <span id="hud-yaw">—</span></div>
  <div class="keys">WASD / arrows move · mouse look (click canvas) · Shift run · E doors · T auto-tour · R reset</div>
</div>
<div class="bar">
  <button id="btn-tour">Auto tour (T)</button>
  <button id="btn-doors">Doors open (E)</button>
  <button id="btn-reset">Reset (R)</button>
  <input id="speed" type="range" min="0.4" max="2.4" step="0.05" value="1">
  <span id="speed-val">1.00×</span>
  <span class="stat" id="stat">—</span>
</div>
<div class="room-jump" id="room-jump" title="Jump to room"></div>
<div id="hint">Click the view to capture the mouse · WASD to walk · T for the auto tour</div>
<script>
(function(){
"use strict";
var SCENE = ${data};
var S = 0.001;
var canvas = document.getElementById("gl");
var gl = canvas.getContext("webgl2", {antialias:true}) || canvas.getContext("webgl", {antialias:true});
if (!gl) { document.body.innerHTML = '<div style="padding:40px;font-size:18px">WebGL is not available in this browser.</div>'; return; }
var mini = document.getElementById("minimap");
var mctx = mini.getContext("2d");
var hudRoom = document.getElementById("hud-room"), hudPos = document.getElementById("hud-pos"), hudYaw = document.getElementById("hud-yaw"), statEl = document.getElementById("stat");
var hintEl = document.getElementById("hint");
var btnTour = document.getElementById("btn-tour"), btnDoors = document.getElementById("btn-doors"), btnReset = document.getElementById("btn-reset");
var speedEl = document.getElementById("speed"), speedVal = document.getElementById("speed-val");

function hexRgb(hex){ var h=String(hex||"#cccccc").replace("#",""); if(h.length===3) h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2]; return [parseInt(h.slice(0,2),16)/255, parseInt(h.slice(2,4),16)/255, parseInt(h.slice(4,6),16)/255]; }
function mat4Identity(){ return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]); }
function mat4Mul(a,b){ var o=new Float32Array(16); for(var c=0;c<4;c++){ for(var r=0;r<4;r++){ o[c*4+r]=a[0*4+r]*b[c*4+0]+a[1*4+r]*b[c*4+1]+a[2*4+r]*b[c*4+2]+a[3*4+r]*b[c*4+3]; } } return o; }
function mat4Perspective(fovy, aspect, near, far){ var f=1/Math.tan(fovy/2), nf=1/(near-far); return new Float32Array([f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)*nf,-1, 0,0,2*far*near*nf,0]); }
function mat4LookAt(eye, target, up){
  var zx=eye[0]-target[0], zy=eye[1]-target[1], zz=eye[2]-target[2];
  var zl=Math.hypot(zx,zy,zz)||1; zx/=zl; zy/=zl; zz/=zl;
  var xx=up[1]*zz-up[2]*zy, xy=up[2]*zx-up[0]*zz, xz=up[0]*zy-up[1]*zx;
  var xl=Math.hypot(xx,xy,xz)||1; xx/=xl; xy/=xl; xz/=xl;
  var yx=zy*xz-zz*xy, yy=zz*xx-zx*xz, yz=zx*xy-zy*xx;
  return new Float32Array([xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0, -(xx*eye[0]+xy*eye[1]+xz*eye[2]), -(yx*eye[0]+yy*eye[1]+yz*eye[2]), -(zx*eye[0]+zy*eye[1]+zz*eye[2]), 1]);
}
function mat4Translate(x,y,z){ var m=mat4Identity(); m[12]=x; m[13]=y; m[14]=z; return m; }
function mat4RotateY(a){ var c=Math.cos(a), s=Math.sin(a); var m=mat4Identity(); m[0]=c; m[2]=-s; m[8]=s; m[10]=c; return m; }

var VS = "attribute vec3 aPos; attribute vec3 aNormal; attribute vec3 aColor; uniform mat4 uMVP; uniform mat4 uModel; varying vec3 vNormal; varying vec3 vColor; varying vec3 vWorld; void main(){ vec4 w = uModel * vec4(aPos,1.0); vWorld = w.xyz; vNormal = mat3(uModel) * aNormal; vColor = aColor; gl_Position = uMVP * w; }";
var FS = "precision mediump float; varying vec3 vNormal; varying vec3 vColor; varying vec3 vWorld; uniform vec3 uEye; uniform float uAlpha; uniform float uFog; void main(){ vec3 n = normalize(vNormal); vec3 l = normalize(vec3(0.45,0.82,0.36)); float d = max(dot(n,l),0.0); vec3 v = normalize(uEye - vWorld); float head = max(dot(n,v),0.0); float hemi = 0.5 + 0.5*n.y; vec3 c = vColor * (0.34 + 0.22*hemi + 0.62*d + 0.16*head); float dist = length(uEye - vWorld); float f = clamp((dist - 14.0) / 46.0, 0.0, 1.0) * uFog; c = mix(c, vec3(0.72,0.80,0.88), f); gl_FragColor = vec4(c, uAlpha); }";
var SKY_VS = "attribute vec2 aPos; varying vec2 vPos; void main(){ vPos = aPos; gl_Position = vec4(aPos,0.999,1.0); }";
var SKY_FS = "precision mediump float; varying vec2 vPos; void main(){ float t = clamp(vPos.y*0.5+0.5,0.0,1.0); vec3 top = vec3(0.30,0.52,0.78); vec3 bot = vec3(0.86,0.91,0.95); gl_FragColor = vec4(mix(bot, top, pow(t,0.8)), 1.0); }";

function compile(vsSrc, fsSrc){ var vs=gl.createShader(gl.VERTEX_SHADER); gl.shaderSource(vs,vsSrc); gl.compileShader(vs); var fs=gl.createShader(gl.FRAGMENT_SHADER); gl.shaderSource(fs,fsSrc); gl.compileShader(fs); var p=gl.createProgram(); gl.attachShader(p,vs); gl.attachShader(p,fs); gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
var prog = compile(VS, FS), skyProg = compile(SKY_VS, SKY_FS);
var loc = { aPos:gl.getAttribLocation(prog,"aPos"), aNormal:gl.getAttribLocation(prog,"aNormal"), aColor:gl.getAttribLocation(prog,"aColor"), uMVP:gl.getUniformLocation(prog,"uMVP"), uModel:gl.getUniformLocation(prog,"uModel"), uEye:gl.getUniformLocation(prog,"uEye"), uAlpha:gl.getUniformLocation(prog,"uAlpha"), uFog:gl.getUniformLocation(prog,"uFog") };
var skyLoc = { aPos:gl.getAttribLocation(skyProg,"aPos") };

function buildMesh(solids, extra){
  var pos=[], nor=[], col=[];
  function addTri(a,b,c,color){
    var ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2];
    var vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2];
    var nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
    var nl=Math.hypot(nx,ny,nz)||1; nx/=nl; ny/=nl; nz/=nl;
    pos.push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2]);
    nor.push(nx,ny,nz, nx,ny,nz, nx,ny,nz);
    col.push(color[0],color[1],color[2], color[0],color[1],color[2], color[0],color[1],color[2]);
  }
  function addSolid(s){
    var color = hexRgb(s.color);
    for(var fi=0; fi<s.faces.length; fi++){
      var f=s.faces[fi];
      for(var i=1;i<f.length-1;i++){
        var a=s.vertices[f[0]], b=s.vertices[f[i]], c=s.vertices[f[i+1]];
        addTri([a[0]*S,a[2]*S,-a[1]*S],[b[0]*S,b[2]*S,-b[1]*S],[c[0]*S,c[2]*S,-c[1]*S], color);
      }
    }
  }
  for(var i=0;i<solids.length;i++) addSolid(solids[i]);
  if(extra) for(var j=0;j<extra.length;j++) addSolid(extra[j]);
  return { pos:new Float32Array(pos), nor:new Float32Array(nor), col:new Float32Array(col), count:pos.length/3 };
}
function makeBuffer(data){ var b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW); return b; }
function uploadMesh(m){ return { pos:makeBuffer(m.pos), nor:makeBuffer(m.nor), col:makeBuffer(m.col), count:m.count }; }

var opaqueSolids = [], glassSolids = [];
for(var si=0; si<SCENE.solids.length; si++){ var s=SCENE.solids[si]; if((s.opacity||1) < 0.99) glassSolids.push(s); else opaqueSolids.push(s); }
var b = SCENE.bounds;
var groundY = -0.06;
var ground = { color:"#5d8a55", vertices:[[b.minX-6000,b.minY-6000,-60],[b.maxX+6000,b.minY-6000,-60],[b.maxX+6000,b.maxY+6000,-60],[b.minX-6000,b.maxY+6000,-60]], faces:[[0,1,2,3]] };
var opaqueMesh = uploadMesh(buildMesh(opaqueSolids, [ground]));
var glassMesh = uploadMesh(buildMesh(glassSolids, []));
var skyBuf = makeBuffer(new Float32Array([-1,-1, 1,-1, -1,1, 1,1]));
var doorMesh = uploadMesh(buildMesh([{ color:"#8b5a2b", vertices:[[0,0,-20],[1000,0,-20],[1000,0,20],[0,0,20],[0,2100,-20],[1000,2100,-20],[1000,2100,20],[0,2100,20]], faces:[[0,1,2,3],[4,7,6,5],[0,4,5,1],[3,2,6,7],[2,1,5,6],[0,3,7,4]] }], []));

function drawMesh(mesh, mvp, model, alpha, fog){
  gl.uniformMatrix4fv(loc.uMVP, false, mvp);
  gl.uniformMatrix4fv(loc.uModel, false, model);
  gl.uniform1f(loc.uAlpha, alpha);
  gl.uniform1f(loc.uFog, fog);
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.pos); gl.enableVertexAttribArray(loc.aPos); gl.vertexAttribPointer(loc.aPos,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.nor); gl.enableVertexAttribArray(loc.aNormal); gl.vertexAttribPointer(loc.aNormal,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.col); gl.enableVertexAttribArray(loc.aColor); gl.vertexAttribPointer(loc.aColor,3,gl.FLOAT,false,0,0);
  gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
}

var player = { x:0, y:0, yaw:0, pitch:-0.04, eye:1.62, radius:0.24 };
var keys = {};
var autoTour = true, tourTime = 0, tourDuration = 1, tourPath = [], tourSegs = [], tourPauses = [], tourSpeed = 1150;
var doorsOpen = false;
var doorAngles = SCENE.doors.map(function(){ return 0; });
var doorSwing = SCENE.doors.map(function(){ return 1; });
var lastT = performance.now(), fps = 0, frames = 0, fpsT = 0;

function pointInPoly(x, y, poly){
  var inside=false;
  for(var i=0,j=poly.length-1;i<poly.length;j=i++){
    var xi=poly[i][0], yi=poly[i][1], xj=poly[j][0], yj=poly[j][1];
    if(((yi>y)!==(yj>y)) && (x < (xj-xi)*(y-yi)/(yj-yi)+xi)) inside=!inside;
  }
  return inside;
}
function roomAt(x, y){
  for(var i=0;i<SCENE.floors.length;i++){
    var f=SCENE.floors[i];
    if(f.polygon && f.polygon.length>2 && pointInPoly(x,y,f.polygon)){
      var nm=(f.name||"").replace(/^Floor\\s+/,"");
      for(var j=0;j<SCENE.labels.length;j++){ if(SCENE.labels[j].room===nm) return SCENE.labels[j].text || nm; }
      return nm || "Room";
    }
  }
  var best=null, bd=1e9;
  for(var k=0;k<SCENE.labels.length;k++){ var l=SCENE.labels[k]; var d=Math.hypot(l.x-x,l.y-y); if(d<bd){ bd=d; best=l; } }
  if(best && bd < 2500) return best.text || best.room;
  return "Outside";
}

function collides(x, y, r){
  for(var i=0;i<SCENE.colliders.length;i++){
    var c=SCENE.colliders[i];
    if(c.aabb){
      var cx=Math.max(c.x1, Math.min(x, c.x2)), cy=Math.max(c.y1, Math.min(y, c.y2));
      var dx=x-cx, dy=y-cy;
      if(dx*dx+dy*dy < r*r) return true;
    } else {
      var vx=c.x2-c.x1, vy=c.y2-c.y1, L2=vx*vx+vy*vy;
      var t=L2>0 ? Math.max(0, Math.min(1, ((x-c.x1)*vx+(y-c.y1)*vy)/L2)) : 0;
      var px=c.x1+vx*t, py=c.y1+vy*t;
      var ddx=x-px, ddy=y-py;
      var rr=r + (c.thickness||150)/2;
      if(ddx*ddx+ddy*ddy < rr*rr) return true;
    }
  }
  return false;
}
function resolveMove(nx, ny){
  var r=player.radius;
  for(var pass=0; pass<4; pass++){
    var moved=false;
    for(var i=0;i<SCENE.colliders.length;i++){
      var c=SCENE.colliders[i];
      if(c.aabb){
        var cx=Math.max(c.x1, Math.min(nx, c.x2)), cy=Math.max(c.y1, Math.min(ny, c.y2));
        var dx=nx-cx, dy=ny-cy, d=Math.hypot(dx,dy);
        if(d < r){
          if(d < 1e-6){ dx = nx - (c.x1+c.x2)/2; dy = ny - (c.y1+c.y2)/2; d = Math.hypot(dx,dy)||1; }
          nx = cx + dx/d*r; ny = cy + dy/d*r; moved=true;
        }
      } else {
        var vx=c.x2-c.x1, vy=c.y2-c.y1, L2=vx*vx+vy*vy;
        var t=L2>0 ? Math.max(0, Math.min(1, ((nx-c.x1)*vx+(ny-c.y1)*vy)/L2)) : 0;
        var px=c.x1+vx*t, py=c.y1+vy*t;
        var ddx=nx-px, ddy=ny-py, dd=Math.hypot(ddx,ddy);
        var rr=r + (c.thickness||150)/2;
        if(dd < rr){
          if(dd < 1e-6){ ddx = -vy; ddy = vx; dd = Math.hypot(ddx,ddy)||1; }
          nx = px + ddx/dd*rr; ny = py + ddy/dd*rr; moved=true;
        }
      }
    }
    if(!moved) break;
  }
  return [nx, ny];
}

function buildTour(){
  var cell = 80;
  var pad = 600;
  var minX = b.minX - pad, minY = b.minY - pad, maxX = b.maxX + pad, maxY = b.maxY + pad;
  var cols = Math.ceil((maxX-minX)/cell), rows = Math.ceil((maxY-minY)/cell);
  var blocked = new Uint8Array(cols*rows);
  for(var r=0;r<rows;r++) for(var c=0;c<cols;c++){
    var x = minX + (c+0.5)*cell, y = minY + (r+0.5)*cell;
    blocked[r*cols+c] = collides(x, y, 200) ? 1 : 0;
  }
  function toCell(x,y){ return [Math.max(0,Math.min(cols-1, Math.floor((x-minX)/cell))), Math.max(0,Math.min(rows-1, Math.floor((y-minY)/cell)))]; }
  function cellCenter(c,r){ return [minX+(c+0.5)*cell, minY+(r+0.5)*cell]; }
  function nearestFree(c,r){
    if(!blocked[r*cols+c]) return [c,r];
    for(var rad=1; rad<25; rad++){
      for(var dr=-rad; dr<=rad; dr++) for(var dc=-rad; dc<=rad; dc++){
        if(Math.abs(dr)!==rad && Math.abs(dc)!==rad) continue;
        var nc=c+dc, nr=r+dr;
        if(nc<0||nr<0||nc>=cols||nr>=rows) continue;
        if(!blocked[nr*cols+nc]) return [nc,nr];
      }
    }
    return null;
  }
  function astar(sx, sy, gx, gy){
    var s=nearestFree.apply(null, toCell(sx,sy)), g=nearestFree.apply(null, toCell(gx,gy));
    if(!s || !g) return null;
    var start=s[1]*cols+s[0], goal=g[1]*cols+g[0];
    if(start===goal) return [[gx,gy]];
    var open=[start], came=new Int32Array(cols*rows).fill(-1), gScore=new Float32Array(cols*rows).fill(1e9), fScore=new Float32Array(cols*rows).fill(1e9);
    gScore[start]=0; fScore[start]=Math.hypot(s[0]-g[0], s[1]-g[1]);
    var closed=new Uint8Array(cols*rows);
    while(open.length){
      var best=0; for(var i=1;i<open.length;i++) if(fScore[open[i]] < fScore[open[best]]) best=i;
      var cur=open.splice(best,1)[0];
      if(cur===goal){
        var path=[]; var node=cur;
        while(node!==-1){ var cc=node%cols, rr=Math.floor(node/cols); path.push(cellCenter(cc,rr)); node=came[node]; }
        path.reverse(); path[0]=[sx,sy]; path[path.length-1]=[gx,gy];
        return path;
      }
      closed[cur]=1;
      var cx=cur%cols, cy=Math.floor(cur/cols);
      for(var dy=-1; dy<=1; dy++) for(var dx=-1; dx<=1; dx++){
        if(!dx && !dy) continue;
        var nx=cx+dx, ny=cy+dy;
        if(nx<0||ny<0||nx>=cols||ny>=rows) continue;
        var ni=ny*cols+nx;
        if(blocked[ni] || closed[ni]) continue;
        if(dx && dy && (blocked[cy*cols+nx] || blocked[ny*cols+cx])) continue;
        var step=(dx&&dy)?1.4142:1;
        var tg=gScore[cur]+step;
        if(tg < gScore[ni]){ came[ni]=cur; gScore[ni]=tg; fScore[ni]=tg+Math.hypot(nx-g[0], ny-g[1]); if(open.indexOf(ni)===-1) open.push(ni); }
      }
    }
    return null;
  }
  function clearLine(ax, ay, bx, by){
    var d=Math.hypot(bx-ax, by-ay), n=Math.max(1, Math.ceil(d/60));
    for(var i=1;i<n;i++){ var t=i/n; if(collides(ax+(bx-ax)*t, ay+(by-ay)*t, 200)) return false; }
    return true;
  }
  function simplify(pts){
    if(pts.length<=2) return pts;
    var out=[pts[0]], i=0;
    while(i < pts.length-1){
      var j=pts.length-1;
      while(j > i+1 && !clearLine(pts[i][0],pts[i][1],pts[j][0],pts[j][1])) j--;
      out.push(pts[j]); i=j;
    }
    return out;
  }
  var order = SCENE.labels.slice().sort(function(a,c){
    var rank=function(n){ n=String(n||"").toLowerCase(); if(n.indexOf("living")>=0) return 0; if(n.indexOf("dining")>=0) return 1; if(n.indexOf("kitchen")>=0) return 2; if(n.indexOf("bed")>=0) return 3; if(n.indexOf("bath")>=0) return 4; return 5; };
    return rank(a.room)-rank(c.room);
  });
  var start = order.length ? [order[0].x, order[0].y] : [(b.minX+b.maxX)/2, (b.minY+b.maxY)/2];
  var cur = start, full=[start], pauses=[{x:start[0], y:start[1], name:order.length?order[0].room:"start"}];
  for(var oi=1; oi<order.length; oi++){
    var target=[order[oi].x, order[oi].y];
    if(Math.hypot(target[0]-cur[0], target[1]-cur[1]) < 150) continue;
    var seg=astar(cur[0], cur[1], target[0], target[1]);
    if(!seg) continue;
    seg=simplify(seg);
    for(var k=1;k<seg.length;k++) full.push(seg[k]);
    pauses.push({x:target[0], y:target[1], name:order[oi].room});
    cur=target;
  }
  if(order.length && Math.hypot(cur[0]-start[0], cur[1]-start[1]) > 150){
    var back=astar(cur[0], cur[1], start[0], start[1]);
    if(back){ back=simplify(back); for(var k2=1;k2<back.length;k2++) full.push(back[k2]); }
  }
  tourPath = full;
  tourSegs = [];
  var total=0;
  for(var i=1;i<full.length;i++){
    var len=Math.hypot(full[i][0]-full[i-1][0], full[i][1]-full[i-1][1]);
    if(len < 1) continue;
    tourSegs.push({ a:full[i-1], b:full[i], len:len, d0:total, d1:total+len });
    total += len;
  }
  tourPauses = [];
  var pauseTime = 1.2;
  for(var p=0;p<pauses.length;p++){
    var pt=pauses[p];
    var dAt = -1;
    for(var s3=0;s3<tourSegs.length;s3++){
      var sg3=tourSegs[s3];
      var dd=Math.hypot(sg3.b[0]-pt.x, sg3.b[1]-pt.y);
      if(dd < 500){ dAt = sg3.d1; break; }
    }
    if(dAt < 0 && p === 0) dAt = 0;
    if(dAt >= 0) tourPauses.push({ d:dAt, name:pt.name, dur:pauseTime });
  }
  tourPauses.sort(function(a,c){ return a.d-c.d; });
  var tAcc = 0, lastD = 0;
  for(var q=0;q<tourPauses.length;q++){
    var pd=tourPauses[q].d;
    tAcc += (pd-lastD)/tourSpeed;
    tourPauses[q].t0 = tAcc;
    tourPauses[q].t1 = tAcc + tourPauses[q].dur;
    tAcc += tourPauses[q].dur;
    lastD = pd;
  }
  tourDuration = Math.max(4, tAcc + (total-lastD)/tourSpeed + 0.4);
}

function poseAt(t){
  if(!tourSegs.length) return { x:player.x, y:player.y, yaw:player.yaw, pitch:-0.04 };
  var total = tourSegs[tourSegs.length-1].d1;
  var pauseAcc = 0;
  for(var i=0;i<tourPauses.length;i++){
    var p = tourPauses[i];
    if(t >= p.t0 && t < p.t1){
      var seg = null;
      for(var s=0;s<tourSegs.length;s++){ if(tourSegs[s].d1 >= p.d - 1){ seg = tourSegs[s]; break; } }
      var pos = seg ? seg.b : [player.x, player.y];
      var nextSeg = null;
      for(var s2=0;s2<tourSegs.length;s2++){ if(tourSegs[s2].d1 > p.d + 1){ nextSeg = tourSegs[s2]; break; } }
      var yaw = nextSeg ? Math.atan2(nextSeg.b[0]-nextSeg.a[0], nextSeg.b[1]-nextSeg.a[1]) : player.yaw;
      var frac = (t - p.t0) / Math.max(0.001, p.dur);
      yaw += Math.sin(frac * Math.PI * 2) * 0.55;
      return { x:pos[0], y:pos[1], yaw:yaw, pitch:-0.05 };
    }
    if(t >= p.t1){ pauseAcc += p.dur; }
  }
  var dist = Math.max(0, Math.min(total, (t - pauseAcc) * tourSpeed));
  var seg2 = tourSegs[tourSegs.length-1];
  for(var j=0;j<tourSegs.length;j++){ if(dist <= tourSegs[j].d1){ seg2 = tourSegs[j]; break; } }
  var f = seg2.len > 0 ? Math.max(0, Math.min(1, (dist - seg2.d0)/seg2.len)) : 0;
  var x = seg2.a[0] + (seg2.b[0]-seg2.a[0])*f;
  var y = seg2.a[1] + (seg2.b[1]-seg2.a[1])*f;
  var lookAhead = Math.min(total, dist + 900);
  var seg3 = tourSegs[tourSegs.length-1];
  for(var k=0;k<tourSegs.length;k++){ if(lookAhead <= tourSegs[k].d1){ seg3 = tourSegs[k]; break; } }
  var f3 = seg3.len > 0 ? Math.max(0, Math.min(1, (lookAhead - seg3.d0)/seg3.len)) : 0;
  var lx = seg3.a[0] + (seg3.b[0]-seg3.a[0])*f3;
  var ly = seg3.a[1] + (seg3.b[1]-seg3.a[1])*f3;
  var yaw2 = Math.atan2(lx - x, ly - y);
  return { x:x, y:y, yaw:yaw2, pitch:-0.05 };
}

function updateDoors(dt){
  for(var i=0;i<SCENE.doors.length;i++){
    var d=SCENE.doors[i];
    var dist=Math.hypot(player.x-d.cx, player.y-d.cy);
    var target = (doorsOpen || dist < 1700) ? 1 : 0;
    doorAngles[i] += (target - doorAngles[i]) * Math.min(1, dt*7);
  }
}

function resize(){
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var w = Math.floor(innerWidth * dpr), h = Math.floor(innerHeight * dpr);
  if(canvas.width !== w || canvas.height !== h){ canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, canvas.width, canvas.height);
}
addEventListener("resize", resize); resize();

function render(){
  var aspect = canvas.width / Math.max(1, canvas.height);
  var eye = [player.x*S, player.eye, -player.y*S];
  var cp = Math.cos(player.pitch), sp = Math.sin(player.pitch);
  var fx = Math.sin(player.yaw)*cp, fy = sp, fz = -Math.cos(player.yaw)*cp;
  var target = [eye[0]+fx, eye[1]+fy, eye[2]+fz];
  var view = mat4LookAt(eye, target, [0,1,0]);
  var proj = mat4Perspective(70*Math.PI/180, aspect, 0.05, 300);
  var vp = mat4Mul(proj, view);
  gl.clearColor(0.72, 0.80, 0.88, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  gl.useProgram(skyProg);
  gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf); gl.enableVertexAttribArray(skyLoc.aPos); gl.vertexAttribPointer(skyLoc.aPos,2,gl.FLOAT,false,0,0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
  gl.useProgram(prog);
  gl.uniform3f(loc.uEye, eye[0], eye[1], eye[2]);
  var ident = mat4Identity();
  drawMesh(opaqueMesh, vp, ident, 1.0, 1.0);
  for(var i=0;i<SCENE.doors.length;i++){
    var d=SCENE.doors[i];
    var theta = Math.atan2(d.dy, d.dx) + doorSwing[i] * doorAngles[i] * 1.62;
    var model = mat4Mul(mat4Translate(d.x1*S, 0, -d.y1*S), mat4RotateY(theta));
    var scaleM = mat4Identity(); scaleM[0] = d.width/1000; scaleM[5] = d.height/2100; scaleM[10] = 1;
    model = mat4Mul(model, scaleM);
    drawMesh(doorMesh, vp, model, 1.0, 1.0);
  }
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  drawMesh(glassMesh, vp, ident, 0.42, 1.0);
  gl.depthMask(true); gl.disable(gl.BLEND);
}

function drawMinimap(){
  var W = mini.width, H = mini.height;
  mctx.clearRect(0,0,W,H);
  var pad = 26;
  var bw = Math.max(1, b.maxX-b.minX), bh = Math.max(1, b.maxY-b.minY);
  var sc = Math.min((W-pad*2)/bw, (H-pad*2)/bh);
  var ox = (W - bw*sc)/2, oy = (H - bh*sc)/2;
  function mx(x){ return ox + (x-b.minX)*sc; }
  function my(y){ return H - oy - (y-b.minY)*sc; }
  for(var i=0;i<SCENE.floors.length;i++){
    var f=SCENE.floors[i]; if(!f.polygon || f.polygon.length<3) continue;
    mctx.beginPath(); mctx.moveTo(mx(f.polygon[0][0]), my(f.polygon[0][1]));
    for(var j=1;j<f.polygon.length;j++) mctx.lineTo(mx(f.polygon[j][0]), my(f.polygon[j][1]));
    mctx.closePath(); mctx.fillStyle="rgba(88,166,255,0.16)"; mctx.fill();
    mctx.strokeStyle="rgba(88,166,255,0.35)"; mctx.lineWidth=1; mctx.stroke();
  }
  if(tourPath.length>1){
    mctx.beginPath(); mctx.moveTo(mx(tourPath[0][0]), my(tourPath[0][1]));
    for(var t=1;t<tourPath.length;t++) mctx.lineTo(mx(tourPath[t][0]), my(tourPath[t][1]));
    mctx.strokeStyle="rgba(126,231,135,0.55)"; mctx.lineWidth=2; mctx.setLineDash([6,5]); mctx.stroke(); mctx.setLineDash([]);
  }
  for(var c=0;c<SCENE.colliders.length;c++){
    var col=SCENE.colliders[c];
    if(col.aabb){
      mctx.strokeStyle="rgba(201,209,217,0.75)"; mctx.lineWidth=1.5;
      mctx.strokeRect(mx(col.x1), my(col.y2), (col.x2-col.x1)*sc, (col.y2-col.y1)*sc);
    } else {
      mctx.strokeStyle="rgba(230,237,243,0.9)"; mctx.lineWidth=Math.max(1.5, (col.thickness||150)*sc);
      mctx.beginPath(); mctx.moveTo(mx(col.x1), my(col.y1)); mctx.lineTo(mx(col.x2), my(col.y2)); mctx.stroke();
    }
  }
  for(var d=0;d<SCENE.doors.length;d++){
    var dr=SCENE.doors[d];
    mctx.fillStyle="rgba(255,180,84,0.9)";
    mctx.beginPath(); mctx.arc(mx(dr.cx), my(dr.cy), 3.2, 0, Math.PI*2); mctx.fill();
  }
  mctx.font="11px ui-monospace,monospace"; mctx.textAlign="center"; mctx.textBaseline="middle";
  for(var l=0;l<SCENE.labels.length;l++){
    var lb=SCENE.labels[l];
    mctx.fillStyle="rgba(230,237,243,0.85)";
    mctx.fillText(String(lb.text||"").slice(0,14), mx(lb.x), my(lb.y));
  }
  var px=mx(player.x), py=my(player.y);
  mctx.save(); mctx.translate(px,py); mctx.rotate(-player.yaw);
  mctx.fillStyle="#ff6b6b"; mctx.beginPath(); mctx.moveTo(0,-9); mctx.lineTo(6,7); mctx.lineTo(0,3); mctx.lineTo(-6,7); mctx.closePath(); mctx.fill();
  mctx.restore();
  mctx.fillStyle="rgba(230,237,243,0.55)"; mctx.font="10px ui-monospace,monospace"; mctx.textAlign="left"; mctx.textBaseline="top";
  mctx.fillText("MINIMAP · " + SCENE.doors.length + " doors · " + SCENE.labels.length + " rooms", 10, 8);
}

function updateHud(){
  hudRoom.textContent = roomAt(player.x, player.y);
  hudPos.textContent = (player.x/1000).toFixed(2) + ", " + (player.y/1000).toFixed(2) + " m";
  var deg = ((player.yaw*180/Math.PI)%360+360)%360;
  hudYaw.textContent = deg.toFixed(0) + "°";
  statEl.textContent = (autoTour ? "tour " + tourTime.toFixed(1) + "/" + tourDuration.toFixed(1) + "s" : "manual") + " · " + fps.toFixed(0) + " fps";
}

function step(dt){
  if(autoTour){
    tourTime += dt * (Number(speedEl.value)||1);
    if(tourTime > tourDuration) tourTime = 0;
    var pose = poseAt(tourTime);
    player.x = pose.x; player.y = pose.y; player.yaw = pose.yaw; player.pitch = pose.pitch;
  } else {
    var speed = (keys.ShiftLeft || keys.ShiftRight ? 3.2 : 1.65) * 1000;
    var fwd = 0, strafe = 0;
    if(keys.KeyW || keys.ArrowUp) fwd += 1;
    if(keys.KeyS || keys.ArrowDown) fwd -= 1;
    if(keys.KeyD || keys.ArrowRight) strafe += 1;
    if(keys.KeyA || keys.ArrowLeft) strafe -= 1;
    if(fwd || strafe){
      var len = Math.hypot(fwd, strafe) || 1;
      var fx = Math.sin(player.yaw), fy = Math.cos(player.yaw);
      var rx = Math.cos(player.yaw), ry = -Math.sin(player.yaw);
      var dx = (fx*fwd + rx*strafe)/len * speed * dt;
      var dy = (fy*fwd + ry*strafe)/len * speed * dt;
      var res = resolveMove(player.x + dx, player.y + dy);
      player.x = res[0]; player.y = res[1];
    }
  }
  updateDoors(dt);
}

function frame(now){
  var dt = Math.min(0.05, (now - lastT)/1000);
  lastT = now;
  frames++; fpsT += dt;
  if(fpsT > 0.5){ fps = frames/fpsT; frames = 0; fpsT = 0; }
  step(dt);
  render();
  drawMinimap();
  updateHud();
  requestAnimationFrame(frame);
}

function resetPose(){
  var start = tourPath.length ? tourPath[0] : [(b.minX+b.maxX)/2, (b.minY+b.maxY)/2];
  player.x = start[0]; player.y = start[1];
  var next = tourPath.length > 1 ? tourPath[1] : [start[0]+1000, start[1]];
  player.yaw = Math.atan2(next[0]-start[0], next[1]-start[1]);
  player.pitch = -0.04;
  tourTime = 0;
}

function setAutoTour(v){
  autoTour = !!v;
  btnTour.classList.toggle("on", autoTour);
  if(autoTour) hintEl.classList.add("hide");
  if(autoTour && tourTime === 0) resetPose();
}
function setDoors(v){ doorsOpen = !!v; btnDoors.classList.toggle("on", doorsOpen); }

addEventListener("keydown", function(e){
  keys[e.code] = true;
  if(e.code === "KeyT"){ setAutoTour(!autoTour); }
  if(e.code === "KeyE"){ setDoors(!doorsOpen); }
  if(e.code === "KeyR"){ resetPose(); }
  if(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].indexOf(e.code) >= 0){ if(autoTour) setAutoTour(false); e.preventDefault(); }
});
addEventListener("keyup", function(e){ keys[e.code] = false; });
canvas.addEventListener("click", function(){ if(canvas.requestPointerLock) canvas.requestPointerLock(); });
document.addEventListener("pointerlockchange", function(){ hintEl.classList.toggle("hide", document.pointerLockElement === canvas); });
addEventListener("mousemove", function(e){
  if(document.pointerLockElement !== canvas) return;
  if(autoTour) setAutoTour(false);
  player.yaw += (e.movementX || 0) * 0.0022;
  player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch - (e.movementY || 0) * 0.0022));
});
btnTour.addEventListener("click", function(){ setAutoTour(!autoTour); });
btnDoors.addEventListener("click", function(){ setDoors(!doorsOpen); });
btnReset.addEventListener("click", function(){ resetPose(); });
speedEl.addEventListener("input", function(){ speedVal.textContent = (Number(speedEl.value)||1).toFixed(2) + "×"; });
(function(){
  var host = document.getElementById("room-jump");
  if (!host || !SCENE.rooms || !SCENE.rooms.length) return;
  var seen = {};
  for (var ri = 0; ri < SCENE.rooms.length; ri++) {
    var rr = SCENE.rooms[ri];
    if (!rr || !rr.name || seen[rr.name]) continue;
    seen[rr.name] = true;
    (function(room){
      var b = document.createElement("button");
      b.textContent = room.name;
      b.addEventListener("click", function(){
        if (autoTour) setAutoTour(false);
        player.x = room.x; player.y = room.y; player.pitch = -0.04;
      });
      host.appendChild(b);
    })(rr);
  }
})();

buildTour();
for(var di=0; di<SCENE.doors.length; di++){
  var dd=SCENE.doors[di];
  var nx=-dd.dy, ny=dd.dx;
  var bestFloor=null, bestDist=1e9;
  for(var fi=0; fi<SCENE.floors.length; fi++){
    var fl=SCENE.floors[fi]; if(!fl.polygon || fl.polygon.length<3) continue;
    var cx=0, cy=0; for(var pi=0; pi<fl.polygon.length; pi++){ cx+=fl.polygon[pi][0]; cy+=fl.polygon[pi][1]; }
    cx/=fl.polygon.length; cy/=fl.polygon.length;
    var dist=Math.hypot(cx-dd.cx, cy-dd.cy);
    if(dist < bestDist){ bestDist=dist; bestFloor=[cx,cy]; }
  }
  if(bestFloor){ var tx=bestFloor[0]-dd.cx, ty=bestFloor[1]-dd.cy; doorSwing[di] = (nx*tx + ny*ty) >= 0 ? 1 : -1; }
}
resetPose();
setAutoTour(true);
(function(){
  try {
    var params = new URLSearchParams(location.search || "");
    var want = params.get("room") || params.get("start");
    if (!want || !SCENE.rooms) return;
    for (var i = 0; i < SCENE.rooms.length; i++) {
      var r = SCENE.rooms[i];
      if (r && r.name === want) { if (autoTour) setAutoTour(false); player.x = r.x; player.y = r.y; break; }
    }
  } catch (e) {}
})();
setTimeout(function(){ hintEl.classList.add("hide"); }, 3500);
requestAnimationFrame(function(t){ lastT = t; frame(t); });

window.__walkthrough = {
  ready: true,
  get duration(){ return tourDuration; },
  get path(){ return tourPath; },
  get doors(){ return SCENE.doors.map(function(d,i){ return { label:d.label, cx:d.cx, cy:d.cy, angle:doorAngles[i] }; }); },
  setTime: function(t){ autoTour = true; tourTime = Math.max(0, Math.min(tourDuration, Number(t)||0)); var p=poseAt(tourTime); player.x=p.x; player.y=p.y; player.yaw=p.yaw; player.pitch=p.pitch; updateDoors(0.016); render(); drawMinimap(); updateHud(); return this.getState(); },
  setPose: function(x,y,yaw,pitch){ autoTour=false; player.x=x; player.y=y; player.yaw=yaw||0; player.pitch=pitch||0; updateDoors(0.016); render(); drawMinimap(); updateHud(); return this.getState(); },
  press: function(code, down){ keys[code] = !!down; if(down && autoTour) setAutoTour(false); },
  setAutoTour: setAutoTour,
  setDoors: setDoors,
  reset: resetPose,
  render: function(){ render(); drawMinimap(); updateHud(); },
  getState: function(){ return { x:player.x, y:player.y, yaw:player.yaw, pitch:player.pitch, room:roomAt(player.x,player.y), autoTour:autoTour, tourTime:tourTime, duration:tourDuration, doorsOpen:doorsOpen, doorAngles:doorAngles.slice(), path:tourPath.length }; },
  scene: SCENE
};
})();
</script>
</body></html>`;
}
