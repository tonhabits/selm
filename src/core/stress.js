export const MATERIAL_PROPERTIES = {
  steel: { E: 200000, fy: 275 },
  wood: { E: 11000, fy: 30 },
  concrete: { E: 30000, fy: 25 },
  default: { E: 11000, fy: 30 },
};

function round3(v) {
  return Math.round(v * 1000) / 1000;
}

function round1(v) {
  return Math.round(v * 10) / 10;
}

function finitePos(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function checkPos(v, label, errors) {
  const n = finitePos(v);
  if (n === null) {
    errors.push(`${label} must be a finite number > 0`);
    return null;
  }
  return n;
}

function materialProps(material, warnings) {
  const key = String(material ?? "").trim().toLowerCase();
  if (key && key !== "default" && MATERIAL_PROPERTIES[key]) {
    return { key, ...MATERIAL_PROPERTIES[key] };
  }
  if (key && key !== "default") {
    warnings.push(`Unknown material: ${material}; using default (E=${MATERIAL_PROPERTIES.default.E}, fy=${MATERIAL_PROPERTIES.default.fy})`);
  }
  return { key: "default", ...MATERIAL_PROPERTIES.default };
}

export function sectionProps({ width, depth } = {}) {
  const b = finitePos(width);
  const h = finitePos(depth);
  if (b === null || h === null) throw new Error("width and depth must be finite numbers > 0");
  const A = b * h;
  const I = (b * Math.pow(h, 3)) / 12;
  const S = (b * Math.pow(h, 2)) / 6;
  return { b, h, A, I, S };
}

export function analyzeBeam({ span, width, depth, material = "steel", loadN, loadType = "point", sfMin = 1.5 } = {}) {
  const errors = [];
  const warnings = [];
  const L = checkPos(span, "span", errors);
  const b = checkPos(width, "width", errors);
  const h = checkPos(depth, "depth", errors);
  const P = checkPos(loadN, "loadN", errors);
  const sfMinN = checkPos(sfMin, "sfMin", errors);
  const type = String(loadType || "point").toLowerCase();
  if (type !== "point" && type !== "udl") errors.push('loadType must be "point" or "udl"');
  const mat = materialProps(material, warnings);
  if (errors.length) {
    return { ok: false, kind: "beam", span: L, loadN: P, loadType: type, material: mat.key, errors, warnings };
  }
  const { A, I, S } = sectionProps({ width: b, depth: h });
  const momentNmm = type === "point" ? (P * L) / 4 : (P * L) / 8;
  const stressMPa = momentNmm / S;
  const safetyFactor = mat.fy / stressMPa;
  const deflectionMm = type === "point"
    ? (P * Math.pow(L, 3)) / (48 * mat.E * I)
    : (5 * P * Math.pow(L, 3)) / (384 * mat.E * I);
  const deflectionLimitMm = L / 360;
  const deflectionRatio = deflectionMm / deflectionLimitMm;
  const pass = safetyFactor >= sfMinN && deflectionMm <= deflectionLimitMm;
  return {
    ok: true,
    kind: "beam",
    span: L,
    loadN: P,
    loadType: type,
    section: { b, h, A: round3(A), I: round3(I), S: round3(S) },
    material: mat.key,
    E: mat.E,
    fy: mat.fy,
    momentNmm: round3(momentNmm),
    stressMPa: round3(stressMPa),
    safetyFactor: round3(safetyFactor),
    deflectionMm: round3(deflectionMm),
    deflectionLimitMm: round3(deflectionLimitMm),
    deflectionRatio: round3(deflectionRatio),
    pass,
    errors,
    warnings,
  };
}

export function analyzeColumn({ height, width, depth, material = "steel", loadN, kFactor = 1, sfMin = 1.5, bfMin = 2 } = {}) {
  const errors = [];
  const warnings = [];
  const L = checkPos(height, "height", errors);
  const b = checkPos(width, "width", errors);
  const h = checkPos(depth, "depth", errors);
  const P = checkPos(loadN, "loadN", errors);
  const K = checkPos(kFactor, "kFactor", errors);
  const sfMinN = checkPos(sfMin, "sfMin", errors);
  const bfMinN = checkPos(bfMin, "bfMin", errors);
  const mat = materialProps(material, warnings);
  if (errors.length) {
    return { ok: false, kind: "column", height: L, loadN: P, kFactor: K, material: mat.key, errors, warnings };
  }
  const { A, I, S } = sectionProps({ width: b, depth: h });
  const axialStressMPa = P / A;
  const eulerLoadN = (Math.PI * Math.PI * mat.E * I) / Math.pow(K * L, 2);
  const bucklingFactor = eulerLoadN / P;
  const safetyFactor = mat.fy / axialStressMPa;
  const pass = bucklingFactor >= bfMinN && safetyFactor >= sfMinN;
  return {
    ok: true,
    kind: "column",
    height: L,
    loadN: P,
    kFactor: K,
    section: { b, h, A: round3(A), I: round3(I), S: round3(S) },
    material: mat.key,
    E: mat.E,
    fy: mat.fy,
    axialStressMPa: round3(axialStressMPa),
    safetyFactor: round3(safetyFactor),
    eulerLoadN: round1(eulerLoadN),
    bucklingFactor: round3(bucklingFactor),
    pass,
    errors,
    warnings,
  };
}

export function analyzeElement(el, opts = {}) {
  const type = el?.type;
  const params = el?.params || {};
  const material = opts.material ?? el?.material;
  if (type === "beam") {
    let span = Number(params.length);
    if (!Number.isFinite(span) || span <= 0) {
      const s = params.start;
      const e = params.end;
      if (Array.isArray(s) && Array.isArray(e) && s.length >= 2 && e.length >= 2) {
        span = Math.hypot(Number(e[0]) - Number(s[0]), Number(e[1]) - Number(s[1]));
      }
    }
    if (!Number.isFinite(span) || span <= 0) {
      return {
        ok: false,
        kind: "beam",
        errors: ["Beam span unavailable: params.length or params.start/end required"],
        warnings: [],
      };
    }
    return analyzeBeam({
      span,
      width: params.width,
      depth: params.depth,
      material,
      loadN: opts.loadN ?? 5000,
      loadType: opts.loadType || "point",
      sfMin: opts.sfMin ?? 1.5,
    });
  }
  if (type === "column") {
    const width = params.w ?? params.width;
    const depth = params.d ?? params.depth;
    return analyzeColumn({
      height: params.height,
      width,
      depth,
      material,
      loadN: opts.loadN ?? 5000,
      kFactor: opts.kFactor ?? 1,
      sfMin: opts.sfMin ?? 1.5,
      bfMin: opts.bfMin ?? 2,
    });
  }
  return {
    ok: false,
    kind: type || "unknown",
    errors: [`Unsupported element type: ${type}`],
    warnings: [],
  };
}

export function stressReport(design, opts = {}) {
  const loadN = opts.loadN ?? 5000;
  const results = [];
  for (const el of design?.elements || []) {
    if (el.type !== "beam" && el.type !== "column") continue;
    const res = analyzeElement(el, { ...opts, loadN });
    results.push({
      element: { id: el.id, name: el.name, type: el.type },
      ...res,
    });
  }
  const failing = results.filter((r) => !r.ok || r.pass === false);
  return { ok: true, count: results.length, pass: failing.length === 0, results, failing };
}

export function stressToCSV(results = []) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const header = "element_id,name,type,material,loadN,stressMPa,safetyFactor,deflectionMm,bucklingFactor,pass";
  const rows = results.map((r) => {
    const e = r.element || {};
    const stress = r.stressMPa ?? r.axialStressMPa ?? "";
    const defl = r.deflectionMm ?? "";
    const bf = r.bucklingFactor ?? "";
    const pass = r.pass === true ? "true" : r.pass === false ? "false" : "";
    return [e.id ?? "", e.name ?? "", e.type ?? r.kind ?? "", r.material ?? "", r.loadN ?? "", stress, r.safetyFactor ?? "", defl, bf, pass].map(q).join(",");
  });
  return [header, ...rows].join("\n");
}
