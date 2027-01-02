export const ONBOARDING_DEFAULTS = Object.freeze({
  version: 1,
  storageKey: "selm.onboarding.v1",
  totalSteps: 4,
  maxStep: 3,
  demo: Object.freeze({
    tool: "selm.house.layout",
    args: Object.freeze({ w: 10000, d: 8000, bedrooms: 2 }),
  }),
  stamp: "1970-01-01T00:00:00",
});

export const ONBOARDING_STEPS = Object.freeze([
  Object.freeze({
    id: "demo-house",
    title: "Mulai dari denah contoh",
    body: "Muat demo house 27 elemen sebagai titik awal — atau lewati bila proyek sudah berisi desain.",
    actionLabel: "Muat demo house",
    action: "run-tool",
    target: "selm.house.layout",
    hint: "Demo house: 27 elemen, 10 lembar A-001..A-402, takeoff & 5D langsung terisi.",
  }),
  Object.freeze({
    id: "view-plan-3d",
    title: "Lihat 2D Plan dan 3D",
    body: "Buka tab Canvas (Plan) untuk denah 2D, lalu tab 3D untuk model dan orbit.",
    actionLabel: "Buka 2D Plan",
    action: "tab",
    target: "canvas",
    hint: "Shortcut keyboard 1–7 untuk pindah tab; di 3D drag untuk orbit, scroll untuk zoom.",
  }),
  Object.freeze({
    id: "open-sheets",
    title: "Buka Construction Sheets",
    body: "Buka set lembar konstruksi deterministik A-001..A-402 dari desain yang sama.",
    actionLabel: "Buka Sheets",
    action: "open-sheets",
    target: "/api/export/sheets.html",
    hint: "10 lembar (index, denah, elevasi, section, dll) — tanpa re-entry data.",
  }),
  Object.freeze({
    id: "review-takeoff",
    title: "Cek Takeoff & 5D",
    body: "Lihat Gantt 4D, cash flow 5D, takeoff, dan BOM di tab 4D/5D.",
    actionLabel: "Buka 4D/5D",
    action: "tab",
    target: "schedule",
    hint: "Takeoff & biaya dihitung deterministik dari design graph.",
  }),
]);

export const ONBOARDING_HONESTY_NOTES = Object.freeze([
  "Tur first-run web UI 4 langkah — bukan tur Rust GUI, video, atau narasi bersuara.",
  "Status onboarding tersimpan lokal di browser (localStorage, fallback memori) tanpa akun, cloud, atau clock.",
  "Aksi langkah memakai tool/endpoint yang ada dan tidak mengubah design/takeoff tanpa aksi user.",
]);

const STATUSES = ["new", "active", "done", "dismissed"];

function clampStep(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(ONBOARDING_DEFAULTS.maxStep, Math.trunc(n)));
}

function canonical(status, step) {
  return { version: ONBOARDING_DEFAULTS.version, status, step };
}

export function normalizeOnboardingState(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return canonical("new", 0);
  if (Number(raw.version) !== ONBOARDING_DEFAULTS.version) return canonical("new", 0);
  if (!STATUSES.includes(raw.status)) return canonical("new", 0);
  return canonical(raw.status, clampStep(raw.step));
}

export function onboardingShouldShow(raw) {
  const s = normalizeOnboardingState(raw);
  return s.status === "new" || s.status === "active";
}

export function onboardingStart(raw) {
  const s = normalizeOnboardingState(raw);
  return canonical("active", s.step);
}

export function onboardingNext(raw) {
  const s = normalizeOnboardingState(raw);
  if (s.step >= ONBOARDING_DEFAULTS.maxStep) return canonical("done", ONBOARDING_DEFAULTS.maxStep);
  return canonical("active", s.step + 1);
}

export function onboardingPrev(raw) {
  const s = normalizeOnboardingState(raw);
  return canonical("active", Math.max(0, s.step - 1));
}

export function onboardingDismiss(raw) {
  const s = normalizeOnboardingState(raw);
  return canonical("dismissed", s.step);
}

export function onboardingComplete(raw) {
  normalizeOnboardingState(raw);
  return canonical("done", ONBOARDING_DEFAULTS.maxStep);
}

export function onboardingReset() {
  return canonical("new", 0);
}

export function onboardingCurrentStep(raw) {
  const s = normalizeOnboardingState(raw);
  const index = s.step;
  return {
    index,
    total: ONBOARDING_DEFAULTS.totalSteps,
    step: ONBOARDING_STEPS[index],
    canPrev: index > 0,
    canNext: index < ONBOARDING_DEFAULTS.maxStep,
    isLast: index === ONBOARDING_DEFAULTS.maxStep,
  };
}

export function onboardingSummary(raw) {
  const s = normalizeOnboardingState(raw);
  return {
    version: s.version,
    status: s.status,
    step: s.step,
    total: ONBOARDING_DEFAULTS.totalSteps,
    currentId: ONBOARDING_STEPS[s.step].id,
    done: s.status === "done",
    shouldShow: onboardingShouldShow(s),
  };
}
