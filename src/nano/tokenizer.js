export function buildVocab(texts) {
  const chars = new Set();
  for (const t of texts) for (const ch of t) chars.add(ch);
  const vocab = ["<pad>", "<unk>", ...Array.from(chars).sort()];
  const stoi = {};
  vocab.forEach((c, i) => { stoi[c] = i; });
  return { vocab, stoi, itos: vocab };
}

export function encode(text, tok) {
  const out = [];
  for (const ch of String(text)) out.push(tok.stoi[ch] ?? 1);
  return out;
}

export function decode(ids, tok) {
  return ids.map((i) => (i === 0 ? "" : tok.itos[i] ?? "")).join("");
}
