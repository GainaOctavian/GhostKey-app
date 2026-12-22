// Removes cookies, tokens and passwords from a HAR file. Runs only in the browser tab. Uses mask.js for known key formats.
const GONE = 'REMOVED', HOLD = '{{REMOVED}}'; // mask.js skips values that start with {{, so it does not take the rest of a link with them
const NAMED = /cookie|token|secret|passw|pwd|session|(?:^|[-_.])sid$|auth(?!ority|ors?$)|signature|(?:^|[-_.])sig$|api[-_]?key|(?:access|private|secret|client|function)[-_]?key|(?:^|[-_.])key$|jwt|saml|assertion|credential|csrf|xsrf|nonce|(?:^|[-_.])(?:code|state|otp|pin)$|code_verifier/i;
const PARAM = /((?:^|[?&#;])([^=&#?;\s"'<>{}]{1,80})=)([^&#;\s"'<>]+)/g;

function cleanHar(text, dropBodies, maskText) {
  const har = JSON.parse(text);
  if (!Array.isArray(har?.log?.entries)) throw new Error('not a HAR file');
  const stats = { cookies: 0, headers: 0, values: 0, keys: 0, bodies: 0 };
  const decode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
  const wipe = (o, key, kind) => { if (typeof o[key] === 'string' && o[key] && o[key] !== GONE) { o[key] = GONE; stats[kind]++; } };

  for (const e of har.log.entries) {
    for (const side of [e.request, e.response]) {
      if (!side) continue;
      for (const c of side.cookies ?? []) wipe(c, 'value', 'cookies');
      for (const h of side.headers ?? []) if (NAMED.test(h.name)) wipe(h, 'value', 'headers');
    }
    if (!dropBodies) {
      // Text in base64 cannot be searched, so it goes too.
      const c = e.response?.content;
      if (c?.encoding && c.text) { c.text = GONE; delete c.encoding; stats.bodies++; }
      continue;
    }
    if (e.response?.content?.text) { e.response.content.text = GONE; delete e.response.content.encoding; stats.bodies++; }
    const post = e.request?.postData;
    if (post && (post.text || post.params?.length)) { if (post.text) post.text = GONE; if (post.params) post.params = []; stats.bodies++; }
    if (e._webSocketMessages?.length) { e._webSocketMessages = []; stats.bodies++; }
  }

  // Everything else, at any depth: pairs like { name: "token", value: "..." }, values in links and forms, and known key formats.
  const walk = (x) => {
    if (typeof x === 'string') {
      const s = x.replace(PARAM, (all, start, name, value) => { if (value === GONE || !NAMED.test(decode(name))) return all; stats.values++; return start + HOLD; });
      const m = maskText(s);
      stats.keys += m.names.size;
      return m.parts.map((p) => p.masked ? GONE : p.text).join('').replaceAll(HOLD, GONE);
    }
    if (Array.isArray(x)) return x.map(walk);
    if (x && typeof x === 'object') {
      if (typeof x.name === 'string' && NAMED.test(x.name)) wipe(x, 'value', 'values');
      return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v)]));
    }
    return x;
  };
  return { text: JSON.stringify(walk(har), null, 2), stats, requests: har.log.entries.length };
}

if (typeof module !== 'undefined') module.exports = { cleanHar };
else {
  const $ = (id) => document.getElementById(id);
  let source = null, name = 'example', result = null;
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const run = () => {
    result = null;
    try { result = cleanHar(source, $('bodies').checked, mask); } catch { /* said below */ }
    $('save').disabled = !result;
    $('status').textContent = result ? `Cleaned ${count(result.requests, 'request', 'requests')} in ${name}.` : 'This does not look like a HAR file. Save it again from the Network tab of your browser.';
    const s = result?.stats, lines = !s ? [] : [
      [s.cookies, 'cookie', 'cookies'], [s.headers, 'sign-in or session header', 'sign-in and session headers'], [s.values, 'value named like a secret, in links and forms', 'values named like a secret, in links and forms'],
      [s.keys, 'known key or password', 'known keys and passwords'], [s.bodies, 'request or response body', 'request and response bodies'],
    ].filter(([n]) => n).map((x) => `${count(...x)} removed`);
    if (s && !lines.length) lines.push('Nothing secret was found. Read it once yourself before you send it.');
    $('found').replaceChildren(...lines.map((t) => { const li = document.createElement('li'); li.textContent = t; return li; }));
  };
  const open = async (file) => { if (!file) return; name = file.name; $('status').textContent = 'Reading the file...'; source = await file.text(); run(); };
  $('file').addEventListener('change', (e) => open(e.target.files[0]));
  $('drop').addEventListener('dragover', (e) => { e.preventDefault(); $('drop').classList.add('drag'); });
  $('drop').addEventListener('dragleave', () => $('drop').classList.remove('drag'));
  $('drop').addEventListener('drop', (e) => { e.preventDefault(); $('drop').classList.remove('drag'); open(e.dataTransfer.files[0]); });
  $('bodies').addEventListener('change', () => { if (source !== null) run(); });
  $('sample').addEventListener('click', () => {
    name = 'example.har';
    source = JSON.stringify({ log: { version: '1.2', creator: { name: 'example', version: '1' }, entries: [{
      request: { method: 'POST', url: 'https://shop.example.com/api/cart?session_id=8f2a91c0&page=2', headers: [{ name: 'Cookie', value: 'sid=8f2a91c0' }, { name: 'Authorization', value: 'Bearer made-up-token-123456' }, { name: 'Accept', value: '*/*' }], cookies: [{ name: 'sid', value: '8f2a91c0' }], queryString: [{ name: 'session_id', value: '8f2a91c0' }, { name: 'page', value: '2' }], postData: { mimeType: 'application/json', text: '{"password":"made up"}' } },
      response: { status: 500, statusText: 'Error', headers: [{ name: 'Content-Type', value: 'application/json' }], cookies: [], content: { mimeType: 'application/json', text: '{"error":"cart is full"}' } },
    }] } });
    run();
  });
  $('save').addEventListener('click', () => {
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([result.text], { type: 'application/json' }));
    a.href = url; a.download = `${name.replace(/\.(har|json)$/i, '')}.clean.har`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  });
}
