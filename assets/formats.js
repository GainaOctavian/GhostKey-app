// Tells which service a key comes from. The table on the page is the only list.
(() => {
  const input = document.getElementById('which'), answer = document.getElementById('answer'), first = answer.textContent;
  const rows = [...document.querySelectorAll('#formats tr[data-p]')];
  input.addEventListener('input', () => {
    const v = input.value.trim().replace(/^["'`]|^.*?=\s*["']?/, '');
    const hit = rows.filter((r) => v.startsWith(r.dataset.p)).sort((a, b) => b.dataset.p.length - a.dataset.p.length)[0];
    const maybe = v.length > 1 ? rows.filter((r) => r.dataset.p.startsWith(v) && r !== hit) : [];
    rows.forEach((r) => r.classList.toggle('hit', r === hit || maybe.includes(r)));
    if (!v) { answer.textContent = first; return; }
    if (hit) {
      const [what, secret, note] = [...hit.cells].slice(1).map((c) => c.textContent), b = document.createElement('b');
      b.textContent = `${what}. `;
      const say = { Yes: 'This is a secret.', No: 'This one is not a secret.', Half: 'This part is not enough on its own.', 'It depends': 'It can be a secret.' }[secret];
      answer.replaceChildren(b, `${say} ${note.length > 1 ? note : ''}`);
    } else answer.textContent = v.length < 2 ? 'Type a few more characters.' : maybe.length ? `It could be: ${maybe.slice(0, 4).map((r) => r.cells[1].textContent).join(', ')}${maybe.length > 4 ? ' and others' : ''}.` : 'Not in this list. Many keys have no prefix, so treat it as a secret until you know.';
  });
})();
