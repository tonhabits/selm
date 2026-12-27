export function getLLMConfig() {
  return {
    enabled: process.env.SELM_LLM_ENABLED === "1",
    url: (process.env.SELM_LLM_URL || "http://127.0.0.1:11434/v1").replace(/\/$/, ""),
    model: process.env.SELM_LLM_MODEL || "qwen2.5:1.5b",
    apiKey: process.env.SELM_LLM_API_KEY || "local",
  };
}

export async function isLLMAvailable(cfg = getLLMConfig()) {
  try {
    const res = await fetch(`${cfg.url}/models`, { signal: AbortSignal.timeout(1200) });
    return res.ok;
  } catch {
    return false;
  }
}

export async function chat(messages, { cfg = getLLMConfig(), temperature = 0.2, maxTokens = 512 } = {}) {
  const res = await fetch(`${cfg.url}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${cfg.apiKey}` },
    body: JSON.stringify({ model: cfg.model, messages, temperature, max_tokens: maxTokens }),
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  return json.choices?.[0]?.message?.content ?? "";
}

export async function planWithLLM(text, toolNames) {
  const cfg = getLLMConfig();
  if (!cfg.enabled) return null;
  if (!(await isLLMAvailable(cfg))) return null;
  const sys = `You are SELM planner. Return ONLY JSON: {"tasks":[{"tool":"<name>","args":{},"dependsOn":[]}]}. Available tools: ${toolNames.join(", ")}. Prefer deterministic tools; never invent geometry numbers not present in the request.`;
  try {
    const out = await chat([{ role: "system", content: sys }, { role: "user", content: text }], { cfg, temperature: 0.1, maxTokens: 700 });
    const m = out.match(/\{[\s\S]*\}/);
    if (!m) return null;
    const parsed = JSON.parse(m[0]);
    if (!Array.isArray(parsed.tasks)) return null;
    const tasks = parsed.tasks.filter((t) => toolNames.includes(t.tool)).map((t, i) => ({
      id: `t${i + 1}`, tool: t.tool, args: t.args || {}, dependsOn: t.dependsOn || [], label: t.tool,
    }));
    return tasks.length ? tasks : null;
  } catch {
    return null;
  }
}
