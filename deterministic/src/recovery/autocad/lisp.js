import * as acad from "@node-projects/acad-ts";

const { Line, LwPolyline, LwPolylineVertex, Circle, Arc, TextEntity, XYZ, XY } = acad;

export function tokenizeLisp(src) {
  const tokens = [];
  const s = String(src ?? "");
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === ";") { while (i < s.length && s[i] !== "\n") i++; continue; }
    if (c === "(" || c === ")" || c === "'") { tokens.push(c); i++; continue; }
    if (c === '"') {
      let j = i + 1, out = "";
      while (j < s.length && s[j] !== '"') {
        if (s[j] === "\\" && j + 1 < s.length) { out += s[j + 1]; j += 2; }
        else { out += s[j]; j++; }
      }
      if (j >= s.length) throw new Error("Unterminated string in LISP");
      tokens.push({ str: out });
      i = j + 1;
      continue;
    }
    let j = i;
    while (j < s.length && !/[\s()'";]/.test(s[j])) j++;
    const word = s.slice(i, j);
    if (/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(word)) tokens.push(Number(word));
    else tokens.push(word);
    i = j;
  }
  return tokens;
}

export function parseLisp(src) {
  const tokens = tokenizeLisp(src);
  let pos = 0;
  const parseOne = () => {
    if (pos >= tokens.length) throw new Error("Unexpected end of LISP input");
    const t = tokens[pos++];
    if (t === "(") {
      const list = [];
      while (pos < tokens.length && tokens[pos] !== ")") {
        if (tokens[pos] === ".") {
          pos++;
          const cdr = parseOne();
          const car = list.pop();
          const pair = { dot: true, car, cdr };
          if (list.length === 0) {
            if (tokens[pos] !== ")") throw new Error("Missing ) in LISP");
            pos++;
            return pair;
          }
          list.push(pair);
        } else {
          list.push(parseOne());
        }
      }
      if (tokens[pos] !== ")") throw new Error("Missing ) in LISP");
      pos++;
      return list;
    }
    if (t === ")") throw new Error("Unexpected ) in LISP");
    if (t === "'") return ["quote", parseOne()];
    if (t && typeof t === "object" && "str" in t) return t.str;
    return t;
  };
  const out = [];
  while (pos < tokens.length) out.push(parseOne());
  return out;
}

function isSym(v) { return typeof v === "string"; }
function truthy(v) { return v !== null && v !== undefined && v !== false && !(Array.isArray(v) && v.length === 0); }
function num(v) { const n = Number(v); if (!Number.isFinite(n)) throw new Error(`Expected number, got ${JSON.stringify(v)}`); return n; }
function fmt(v) {
  if (v === null || v === undefined) return "nil";
  if (typeof v === "number") return String(Number.isInteger(v) ? v : Number(v.toFixed(6)));
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return "(" + v.map(fmt).join(" ") + ")";
  if (v && v.dot) return `(${fmt(v.car)} . ${fmt(v.cdr)})`;
  return String(v);
}

export function createLispEnv(session) {
  const env = {
    session,
    vars: new Map(),
    functions: new Map(),
    builtins: new Map(),
    input: [],
    loadFile: null,
  };
  const def = (name, fn) => env.builtins.set(name, fn);
  const bin = (name, fn) => def(name, (args) => fn(...args.map(num)));
  bin("+", (...a) => a.reduce((s, v) => s + v, 0));
  bin("-", (...a) => a.length === 1 ? -a[0] : a.slice(1).reduce((s, v) => s - v, a[0]));
  bin("*", (...a) => a.reduce((s, v) => s * v, 1));
  bin("/", (...a) => a.length === 1 ? 1 / a[0] : a.slice(1).reduce((s, v) => s / v, a[0]));
  bin("rem", (a, b) => a % b);
  bin("min", (...a) => Math.min(...a));
  bin("max", (...a) => Math.max(...a));
  bin("abs", Math.abs);
  bin("sqrt", Math.sqrt);
  bin("sin", Math.sin);
  bin("cos", Math.cos);
  bin("tan", Math.tan);
  bin("atan", Math.atan);
  bin("expt", Math.pow);
  bin("fix", (v) => Math.trunc(v));
  bin("float", (v) => v);
  def("1+", (a) => num(a[0]) + 1);
  def("1-", (a) => num(a[0]) - 1);
  def("=", (a) => num(a[0]) === num(a[1]));
  def("/=", (a) => num(a[0]) !== num(a[1]));
  def("<", (a) => num(a[0]) < num(a[1]));
  def("<=", (a) => num(a[0]) <= num(a[1]));
  def(">", (a) => num(a[0]) > num(a[1]));
  def(">=", (a) => num(a[0]) >= num(a[1]));
  def("eq", (a) => a[0] === a[1]);
  def("equal", (a) => JSON.stringify(a[0]) === JSON.stringify(a[1]));
  def("not", (a) => !truthy(a[0]));
  def("null", (a) => !truthy(a[0]));
  def("list", (a) => a);
  def("car", (a) => (Array.isArray(a[0]) ? a[0][0] ?? null : a[0]?.dot ? a[0].car : null));
  def("cdr", (a) => (Array.isArray(a[0]) ? a[0].slice(1) : a[0]?.dot ? a[0].cdr : null));
  def("cadr", (a) => (Array.isArray(a[0]) ? a[0][1] ?? null : null));
  def("caddr", (a) => (Array.isArray(a[0]) ? a[0][2] ?? null : null));
  def("cadddr", (a) => (Array.isArray(a[0]) ? a[0][3] ?? null : null));
  def("cons", (a) => [a[0], ...(Array.isArray(a[1]) ? a[1] : [a[1]])]);
  def("append", (a) => a.flatMap((x) => (Array.isArray(x) ? x : [x])));
  def("length", (a) => (Array.isArray(a[0]) ? a[0].length : 0));
  def("nth", (a) => (Array.isArray(a[1]) ? a[1][num(a[0])] ?? null : null));
  def("reverse", (a) => (Array.isArray(a[0]) ? [...a[0]].reverse() : []));
  def("last", (a) => (Array.isArray(a[0]) ? a[0][a[0].length - 1] ?? null : null));
  def("member", (a) => { const l = Array.isArray(a[1]) ? a[1] : []; const i = l.findIndex((x) => JSON.stringify(x) === JSON.stringify(a[0])); return i < 0 ? null : l.slice(i); });
  def("assoc", (a) => { const l = Array.isArray(a[1]) ? a[1] : []; const hit = l.find((x) => (x?.dot ? x.car : Array.isArray(x) ? x[0] : null) === a[0]); return hit ?? null; });
  def("mapcar", (a) => {
    const fn = a[0], lists = a.slice(1).map((l) => Array.isArray(l) ? l : []);
    const n = Math.min(...lists.map((l) => l.length));
    const out = [];
    for (let i = 0; i < n; i++) out.push(applyLisp(env, fn, lists.map((l) => l[i])));
    return out;
  });
  def("strcat", (a) => a.map((v) => v === null || v === undefined ? "" : String(v)).join(""));
  def("strlen", (a) => String(a[0] ?? "").length);
  def("substr", (a) => { const s = String(a[0] ?? ""); const start = Math.max(0, num(a[1]) - 1); return a.length > 2 ? s.slice(start, start + num(a[2])) : s.slice(start); });
  def("itoa", (a) => String(Math.trunc(num(a[0]))));
  def("atoi", (a) => parseInt(String(a[0] ?? "0"), 10) || 0);
  def("atof", (a) => parseFloat(String(a[0] ?? "0")) || 0);
  def("rtos", (a) => { const v = num(a[0]); const p = a[1] !== undefined ? num(a[1]) : 4; return v.toFixed(p); });
  def("angtos", (a) => { const v = num(a[0]); return (v * 180 / Math.PI).toFixed(a[1] !== undefined ? num(a[1]) : 2); });
  def("vl-string-search", (a) => String(a[1] ?? "").indexOf(String(a[0] ?? "")));
  def("princ", (a) => { const s = a.map(fmt).join(""); env.session.log(s); return a[a.length - 1] ?? null; });
  def("prin1", (a) => { const s = a.map(fmt).join(" "); env.session.log(s); return a[a.length - 1] ?? null; });
  def("print", (a) => { const s = a.map(fmt).join(" "); env.session.log(s); return a[a.length - 1] ?? null; });
  def("prompt", (a) => { env.session.log(String(a[0] ?? "")); return null; });
  def("setvar", (a) => { const k = String(a[0]).toUpperCase(); env.session.vars[k] = a[1]; if (k === "CLAYER") env.session.currentLayer = String(a[1]); return a[1]; });
  def("getvar", (a) => env.session.vars[String(a[0]).toUpperCase()] ?? null);
  def("vl-load-com", () => null);
  def("getpoint", (a) => env.input.length ? env.input.shift() : (a[0] ?? null));
  def("getreal", (a) => env.input.length ? num(env.input.shift()) : (a[0] !== undefined ? num(a[0]) : 0));
  def("getint", (a) => env.input.length ? Math.trunc(num(env.input.shift())) : (a[0] !== undefined ? Math.trunc(num(a[0])) : 0));
  def("getstring", (a) => env.input.length ? String(env.input.shift()) : (a[0] ?? ""));
  def("entlast", () => env.session.lastEntity || null);
  def("entdel", (a) => { const e = a[0] || env.session.lastEntity; if (e) env.session.removeEntity(e); return null; });
  def("ssget", (a) => {
    const mode = String(a[0] ?? "ALL").toUpperCase();
    if (mode === "X" || mode === "ALL") return env.session.allEntities();
    return env.session.allEntities();
  });
  def("sslength", (a) => (Array.isArray(a[0]) ? a[0].length : 0));
  def("ssname", (a) => (Array.isArray(a[0]) ? a[0][num(a[1])] ?? null : null));
  def("entmake", (a) => entmake(env, a[0]));
  def("entget", (a) => entget(env, a[0] || env.session.lastEntity));
  def("command", (a) => lispCommand(env, a));
  def("vla-get-modelspace", () => ({ __modelspace: true }));
  def("vla-addline", (a) => { const ms = a[0], p1 = a[1], p2 = a[2]; return env.session.addLine(pointOf(p1), pointOf(p2)); });
  def("vla-addcircle", (a) => { const c = pointOf(a[1]); return env.session.addCircle(c, num(a[2])); });
  def("vla-addtext", (a) => env.session.addText(pointOf(a[1]), 200, 0, String(a[0] ?? "")));
  return env;
}

function pointOf(v) {
  if (Array.isArray(v) && v.length >= 2) return [num(v[0]), num(v[1]), v[2] !== undefined ? num(v[2]) : 0];
  if (v && typeof v === "object" && "x" in v) return [v.x, v.y, v.z || 0];
  throw new Error("Expected point");
}

function entmake(env, data) {
  const pairs = Array.isArray(data) ? data : [];
  const get = (code) => {
    for (const p of pairs) {
      const k = p?.dot ? p.car : Array.isArray(p) ? p[0] : null;
      if (Number(k) === code) return p?.dot ? [p.cdr] : p.slice(1);
    }
    return null;
  };
  const type = String((get(0) || [""])[0] || "").toUpperCase();
  const layer = String((get(8) || ["0"])[0] || "0");
  const p10 = get(10), p11 = get(11);
  if (type === "LINE") {
    const a = p10 ? p10.map(num) : [0, 0, 0], b = p11 ? p11.map(num) : [0, 0, 0];
    return env.session.addLine(a, b, layer);
  }
  if (type === "CIRCLE") {
    const c = p10 ? p10.map(num) : [0, 0, 0];
    return env.session.addCircle(c, num((get(40) || [0])[0]), layer);
  }
  if (type === "TEXT") {
    const p = p10 ? p10.map(num) : [0, 0, 0];
    return env.session.addText(p, num((get(40) || [200])[0]), 0, String((get(1) || [""])[0]), layer);
  }
  if (type === "LWPOLYLINE") {
    const pts = [];
    for (const p of pairs) {
      if (p?.dot && Number(p.car) === 10) pts.push([num(p.cdr), 0]);
      if (Array.isArray(p) && Number(p[0]) === 10) pts.push([num(p[1]), num(p[2] ?? 0)]);
    }
    return env.session.addPolyline(pts, Boolean(num((get(70) || [0])[0]) & 1), layer);
  }
  throw new Error(`entmake: unsupported entity type ${type}`);
}

function entget(env, entity) {
  if (!entity) return null;
  const n = entity.constructor.name;
  const layer = entity.layer?.name || "0";
  const out = [{ dot: true, car: 0, cdr: n === "Line" ? "LINE" : n === "Circle" ? "CIRCLE" : n === "TextEntity" ? "TEXT" : n === "LwPolyline" ? "LWPOLYLINE" : n.toUpperCase() }, { dot: true, car: 8, cdr: layer }];
  if (n === "Line") {
    out.push({ dot: true, car: 10, cdr: [entity.startPoint.x, entity.startPoint.y, entity.startPoint.z] });
    out.push({ dot: true, car: 11, cdr: [entity.endPoint.x, entity.endPoint.y, entity.endPoint.z] });
  } else if (n === "Circle") {
    out.push({ dot: true, car: 10, cdr: [entity.center.x, entity.center.y, entity.center.z] });
    out.push({ dot: true, car: 40, cdr: entity.radius });
  } else if (n === "TextEntity") {
    out.push({ dot: true, car: 10, cdr: [entity.insertPoint.x, entity.insertPoint.y, entity.insertPoint.z] });
    out.push({ dot: true, car: 40, cdr: entity.height });
    out.push({ dot: true, car: 1, cdr: entity.value });
  } else if (n === "LwPolyline") {
    for (const p of entity.getPoints()) out.push([10, p.x, p.y]);
    out.push({ dot: true, car: 70, cdr: entity.isClosed ? 1 : 0 });
  }
  return out;
}

function lispCommand(env, args) {
  if (!args.length) return null;
  const cmd = String(args[0]).toUpperCase().replace(/^[_.-]+/, "");
  const rest = args.slice(1).map((v) => {
    if (v === null || v === undefined) return "";
    if (Array.isArray(v)) return v.map((x) => fmt(x)).join(",");
    if (typeof v === "string" && /\s/.test(v)) return JSON.stringify(v);
    return fmt(v);
  }).filter((v) => v !== "");
  const restStr = rest.join(" ");
  const p = env.session.dispatchSync(cmd, restStr, cmd + " " + restStr);
  if (p && !p.__async) {
    for (const item of rest) { if (p.done) break; p.feed(item); }
    if (!p.done) p.feed("");
  }
  return null;
}

function applyLisp(env, fn, args) {
  if (typeof fn === "function") return fn(args);
  if (Array.isArray(fn) && fn[0] === "lambda") {
    const params = fn[1], body = fn.slice(2);
    const local = new Map();
    params.forEach((p, i) => local.set(p, args[i] ?? null));
    return evalBody(env, body, local);
  }
  if (isSym(fn)) {
    const user = env.functions.get(fn.toUpperCase());
    if (user) {
      const local = new Map();
      user.params.forEach((p, i) => local.set(p, args[i] ?? null));
      return evalBody(env, user.body, local);
    }
    const b = env.builtins.get(fn.toLowerCase()) || env.builtins.get(fn);
    if (b) return b(args);
  }
  throw new Error(`Unknown LISP function: ${fmt(fn)}`);
}

function evalBody(env, body, local) {
  let last = null;
  for (const expr of body) last = evalExpr(env, expr, local);
  return last;
}

function evalExpr(env, expr, local = new Map()) {
  if (typeof expr === "number" || typeof expr === "string") {
    if (typeof expr === "string") {
      if (local.has(expr)) return local.get(expr);
      if (local.has(expr.toUpperCase())) return local.get(expr.toUpperCase());
      if (env.vars.has(expr)) return env.vars.get(expr);
      if (env.vars.has(expr.toUpperCase())) return env.vars.get(expr.toUpperCase());
      const up = expr.toUpperCase();
      if (up === "NIL") return null;
      if (up === "T") return true;
      if (up === "PI") return Math.PI;
      return expr;
    }
    return expr;
  }
  if (expr === null || expr === undefined) return null;
  if (expr && expr.dot) return { dot: true, car: evalExpr(env, expr.car, local), cdr: evalExpr(env, expr.cdr, local) };
  if (!Array.isArray(expr)) return expr;
  if (expr.length === 0) return null;
  const head = expr[0];
  if (isSym(head)) {
    const h = head.toLowerCase();
    if (h === "quote") return expr[1];
    if (h === "setq") {
      let last = null;
      for (let i = 1; i < expr.length; i += 2) {
        const name = expr[i];
        last = evalExpr(env, expr[i + 1], local);
        if (local instanceof Map && local.size > 0 && local.has(name)) local.set(name, last);
        else env.vars.set(name, last);
      }
      return last;
    }
    if (h === "defun") {
      const name = String(expr[1]).toUpperCase();
      const params = Array.isArray(expr[2]) ? expr[2].map(String) : [];
      const body = expr.slice(3);
      env.functions.set(name, { params, body });
      return name;
    }
    if (h === "lambda") return ["lambda", Array.isArray(expr[1]) ? expr[1].map(String) : [], ...expr.slice(2)];
    if (h === "if") {
      const cond = evalExpr(env, expr[1], local);
      if (truthy(cond)) return evalExpr(env, expr[2], local);
      return expr.length > 3 ? evalExpr(env, expr[3], local) : null;
    }
    if (h === "cond") {
      for (const clause of expr.slice(1)) {
        if (!Array.isArray(clause) || !clause.length) continue;
        if (truthy(evalExpr(env, clause[0], local))) return evalBody(env, clause.slice(1), local);
      }
      return null;
    }
    if (h === "while") {
      let guard = 0;
      while (truthy(evalExpr(env, expr[1], local)) && guard++ < 100000) evalBody(env, expr.slice(2), local);
      return null;
    }
    if (h === "repeat") {
      const n = Math.max(0, Math.trunc(num(evalExpr(env, expr[1], local))));
      for (let i = 0; i < n; i++) evalBody(env, expr.slice(2), local);
      return null;
    }
    if (h === "progn") return evalBody(env, expr.slice(1), local);
    if (h === "and") { let v = true; for (const e of expr.slice(1)) { v = evalExpr(env, e, local); if (!truthy(v)) return null; } return v; }
    if (h === "or") { for (const e of expr.slice(1)) { const v = evalExpr(env, e, local); if (truthy(v)) return v; } return null; }
    if (h === "foreach") {
      const name = String(expr[1]);
      const list = evalExpr(env, expr[2], local);
      let last = null;
      for (const item of Array.isArray(list) ? list : []) {
        const inner = new Map(local);
        inner.set(name, item);
        last = evalBody(env, expr.slice(3), inner);
      }
      return last;
    }
  }
  const fn = evalExpr(env, head, local);
  const args = expr.slice(1).map((e) => evalExpr(env, e, local));
  if (typeof fn === "function") return fn(args);
  if (isSym(fn)) {
    const user = env.functions.get(fn.toUpperCase());
    if (user) {
      const inner = new Map();
      user.params.forEach((p, i) => inner.set(p, args[i] ?? null));
      return evalBody(env, user.body, inner);
    }
    const b = env.builtins.get(fn.toLowerCase()) || env.builtins.get(fn);
    if (b) return b(args);
  }
  if (Array.isArray(fn) && fn[0] === "lambda") return applyLisp(env, fn, args);
  throw new Error(`Unknown LISP function: ${fmt(fn)}`);
}

export function evalLisp(env, src) {
  const exprs = parseLisp(src);
  let last = null;
  for (const e of exprs) last = evalExpr(env, e, new Map());
  return last;
}
