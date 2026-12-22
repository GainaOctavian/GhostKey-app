// Finds common secret formats and swaps them for readable names. Runs only in the browser tab.
// Written from public key formats. It is not the detector inside the GhostKey app.
const RULES = [
  ['PRIVATE_KEY', /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]+?-----END [A-Z ]*PRIVATE KEY-----/g],
  ['STRIPE_KEY', /\b(?:[sr]k_(?:live|test)|whsec)_[A-Za-z0-9]{10,}/g],
  ['ANTHROPIC_KEY', /\bsk-ant-[\w-]{10,}/g],
  ['OPENAI_KEY', /\bsk-[\w-]{16,}/g],
  ['GITHUB_TOKEN', /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,})/g],
  ['GITLAB_TOKEN', /\bglpat-[\w-]{10,}/g],
  ['AWS_KEY_ID', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g],
  ['SLACK_TOKEN', /\bxox[abeprs]-[\w-]{10,}/g],
  ['SLACK_WEBHOOK', /https:\/\/hooks\.slack\.com\/services\/[\w/-]+/g],
  ['GOOGLE_KEY', /\bAIza[\w-]{30,}/g],
  ['NPM_TOKEN', /\bnpm_[A-Za-z0-9]{20,}/g],
  ['HF_TOKEN', /\bhf_[A-Za-z0-9]{20,}/g],
  ['SENDGRID_KEY', /\bSG\.[\w-]{16,}\.[\w-]{16,}/g],
  ['JWT', /\beyJ[\w-]{8,}\.eyJ[\w-]{8,}\.[\w-]*/g],
  ['PASSWORD', /(\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@'"]*:)([^\s'"/]+)(?=@)/gi],
  ['BEARER_TOKEN', /(\bBearer\s+)([\w.~+/=-]{16,})/gi],
  ['SECRET', /([\w.-]*(?:secret|token|passw(?:or)?d|pwd|api[_-]?key|private[_-]?key|access[_-]?key|credential)[\w.-]*["']?\s*[:=]\s*)("[^"\n]{4,}"|'[^'\n]{4,}'|[^\s"',;]{6,})/gi],
];
// Values that only point at a secret, and settings such as max_tokens=4096.
const HARMLESS = /^(?:\{\{|\$[\w{(]|<|%|process\.env|os\.|import\.meta|env\.|(?:true|false|null|undefined|\d+)$)/i;

function mask(text) {
  const found = [];
  for (const [type, re] of RULES) for (const m of text.matchAll(re)) {
    let value = m[2] ?? m[0], start = m.index + (m[2] === undefined ? 0 : m[1].length);
    if (m[2] !== undefined && /^(["']).*\1$/.test(value)) { value = value.slice(1, -1); start += 1; }
    const end = start + value.length;
    if (HARMLESS.test(value) || found.some((f) => start < f.end && end > f.start)) continue;
    found.push({ type, value, start, end });
  }
  found.sort((a, b) => a.start - b.start);
  const names = new Map(), counts = {}, parts = [];
  let at = 0;
  for (const f of found) {
    if (!names.has(f.value)) {
      let name;
      do { counts[f.type] = (counts[f.type] || 0) + 1; name = `{{${f.type}_${counts[f.type]}}}`; } while (text.includes(name));
      names.set(f.value, name);
    }
    parts.push({ text: text.slice(at, f.start) }, { text: names.get(f.value), masked: true });
    at = f.end;
  }
  parts.push({ text: text.slice(at) });
  return { parts, names, text: parts.map((p) => p.text).join('') };
}
function restore(text, names) {
  for (const [value, name] of names) text = text.replaceAll(name, () => value);
  return text;
}

if (typeof module !== 'undefined') module.exports = { mask, restore };
else if (document.getElementById('in')) {
  const $ = (id) => document.getElementById(id);
  let last = mask('');
  const run = () => {
    last = mask($('in').value);
    $('out').replaceChildren(...last.parts.map((p) => {
      const el = document.createElement(p.masked ? 'mark' : 'span');
      el.textContent = p.text; return el;
    }));
    const n = last.names.size, typed = $('in').value.trim();
    $('count').textContent = !typed ? 'Nothing here yet.' : n ? `${n} ${n === 1 ? 'secret' : 'secrets'} masked. Read the text once before you send it.` : 'No known secret format found. Read the text yourself before you send it.';
    $('copy').disabled = !typed;
    back();
  };
  const back = () => { $('restored').textContent = restore($('reply').value, last.names); $('copy-back').disabled = !$('reply').value; };
  $('in').addEventListener('input', run);
  $('reply').addEventListener('input', back);
  $('sample').addEventListener('click', () => {
    $('in').value = 'Why does this fail in production?\n\nSTRIPE_SECRET_KEY=sk_' + 'live_51NxYzQ9aBcDeFgH9K2a\nDATABASE_URL=postgres://admin:p9xK7vQ2@db.prod:5432/app\nADMIN_PASSWORD="winter is long"\nmax_tokens=4096\n\ncurl -u sk_' + 'live_51NxYzQ9aBcDeFgH9K2a: https://api.stripe.com/v1/charges';
    $('reply').value = 'Send an amount with the charge:\n\ncurl -u {{STRIPE_KEY_1}}: https://api.stripe.com/v1/charges -d amount=500 -d currency=usd';
    run();
  });
  $('clear').addEventListener('click', () => { $('in').value = $('reply').value = ''; run(); $('in').focus(); });
  for (const [btn, from] of [['copy', () => last.text], ['copy-back', () => $('restored').textContent]]) $(btn).addEventListener('click', async () => {
    const label = $(btn).textContent;
    try { await navigator.clipboard.writeText(from()); $(btn).textContent = 'Copied'; } catch { $(btn).textContent = 'Select and copy it'; }
    setTimeout(() => { $(btn).textContent = label; }, 1600);
  });
  run();
}
