// Drawings for "Spot the Leak": people, the room behind the camera, and the frame of every app.
const SKINS = ["#f2c9a5", "#d8a583", "#a86f4b", "#7a4b32", "#f5d7bd"], HAIRS = ["#2b1d16", "#5a3520", "#c98a3b", "#111318", "#8a8f99", "#b4472e"], SHIRTS = ["#3f5f8f", "#7b4b94", "#2f7d6b", "#b3563c", "#454b5c", "#c08a2d"];
const makePerson = (name) => ({ name, skin: pickOne(SKINS), hair: pickOne(HAIRS), shirt: pickOne(SHIRTS), cut: Math.floor(Math.random() * 5), glasses: Math.random() < .35, bg: pickOne(["#28303f", "#3a2d3f", "#2a3a36", "#3d3428"]) });

// mood: calm, sus, shock, happy. Drawn in a 100 x 100 box.
function face(p, mood = "calm") {
  const back = ["", `<path d="M22 46q0-34 28-34t28 34v32H22z" fill="${p.hair}"/>`, "", `<circle cx="50" cy="12" r="11" fill="${p.hair}"/>`, ""][p.cut];
  const top = [`<path d="M26 42q-2-28 24-28t24 28q-6-14-20-15-18 0-28 15z" fill="${p.hair}"/>`, `<path d="M25 46q0-32 25-32t25 32q-10-18-25-20-15 2-25 20z" fill="${p.hair}"/>`, `<path d="M28 30q8-12 22-12t22 12q-22-6-44 0z" fill="${p.hair}" opacity=".55"/>`, `<path d="M27 40q0-24 23-24t23 24q-10-12-23-12t-23 12z" fill="${p.hair}"/>`, `<path d="M24 42l3-20 9 5 6-12 9 10 10-9 5 13 9-2 1 17q-10-14-26-14t-26 12z" fill="${p.hair}"/>`][p.cut];
  const eye = { calm: [2.6, 2.6], sus: [2.8, 1.5], shock: [5, 5.4], happy: [0, 0] }[mood];
  const eyes = mood === "happy" ? `<path d="M36 47q4-5 8 0M56 47q4-5 8 0" fill="none" stroke="#23160f" stroke-width="2.4" stroke-linecap="round"/>`
    : [40, 60].map((x) => `${mood === "shock" ? `<ellipse cx="${x}" cy="46" rx="6" ry="6.6" fill="#fff"/><circle cx="${x}" cy="46" r="2.4" fill="#23160f"/>` : `<ellipse cx="${x}" cy="46" rx="${eye[0]}" ry="${eye[1]}" fill="#23160f"/>`}`).join("");
  const brows = { calm: "M34 38h11M55 38h11", sus: "M34 40l11 1M55 36l11-4", shock: "M33 33q6-5 12-2M55 31q6-3 12 2", happy: "M34 37q6-3 11 0M55 37q6-3 11 0" }[mood];
  const mouth = { calm: `<path d="M44 61h12" stroke="#5e2b1d" stroke-width="2.4" stroke-linecap="round"/>`, sus: `<path d="M44 62q6-4 12-1" fill="none" stroke="#5e2b1d" stroke-width="2.4" stroke-linecap="round"/>`, shock: `<ellipse cx="50" cy="63" rx="5" ry="7" fill="#5e2b1d"/>`, happy: `<path d="M42 58q8 11 16 0z" fill="#5e2b1d"/>` }[mood];
  return `<g>${back}<path d="M12 104q2-26 38-26t38 26z" fill="${p.shirt}"/><rect x="42" y="66" width="16" height="16" rx="7" fill="${p.skin}"/><path d="M42 75q8 6 16 0v4q-8 7-16 0z" fill="#0002"/><circle cx="26" cy="48" r="5" fill="${p.skin}"/><circle cx="74" cy="48" r="5" fill="${p.skin}"/><ellipse cx="50" cy="47" rx="24" ry="27" fill="${p.skin}"/>${top}${eyes}<path d="${brows}" stroke="${p.hair}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M50 49l-2 6h4" fill="none" stroke="#0003" stroke-width="1.6"/>${mouth}${p.glasses ? `<g fill="#fff2" stroke="#1d2027" stroke-width="1.8"><circle cx="40" cy="46" r="8"/><circle cx="60" cy="46" r="8"/><path d="M48 46h4"/></g>` : ""}</g>`;
}
const portrait = (p, mood) => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${p.bg}"/>${face(p, mood)}</svg>`;

function room(p, mood) {
  const night = Math.random() < .5, books = Array.from({ length: 11 }, (_, i) => `<rect x="${44 + i * 13}" y="${212 - (i * 7) % 5 * 4}" width="10" height="${34 + (i * 7) % 5 * 4}" fill="${["#b3563c", "#3f5f8f", "#e0b04a", "#2f7d6b", "#7b4b94"][i % 5]}"/>`).join("");
  return `<svg class="room" viewBox="0 0 800 470" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="wall" x2="0" y2="1"><stop stop-color="#7d6d60"/><stop offset="1" stop-color="#5a4d44"/></linearGradient><radialGradient id="glow"><stop stop-color="#ffe2a0" stop-opacity=".75"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></radialGradient></defs>
  <rect width="800" height="470" fill="url(#wall)"/><rect y="372" width="800" height="98" fill="#3a2e28"/><rect y="366" width="800" height="8" fill="#8d7a6b"/>
  <g><rect x="600" y="250" width="150" height="110" rx="4" fill="${night ? "#15233f" : "#9fd0ee"}" stroke="#e8dccb" stroke-width="9"/>${night ? `<circle cx="712" cy="284" r="13" fill="#f7f0cf"/><circle cx="640" cy="290" r="1.6" fill="#fff"/><circle cx="670" cy="272" r="1.6" fill="#fff"/>` : `<ellipse cx="660" cy="292" rx="26" ry="9" fill="#fff"/><ellipse cx="700" cy="316" rx="20" ry="7" fill="#fff"/>`}<path d="M675 250v110M600 305h150" stroke="#e8dccb" stroke-width="6"/></g>
  <rect x="34" y="246" width="170" height="9" fill="#4a3426"/>${books}<circle cx="238" cy="260" r="100" fill="url(#glow)"/><path d="M222 250h32l10 26h-52z" fill="#f0c674"/><path d="M238 276v96" stroke="#2b211b" stroke-width="5"/>
  <path d="M300 470q-14-130 40-190h120q54 60 40 190z" fill="#23262e"/><g transform="translate(262 176) scale(2.8)">${face(p, mood)}</g></svg>`;
}

const bar = (title) => `<div class="tb"><i class="dots"></i><span>${title}</span></div>`;
const main = (cls = "", at = "main") => `<div class="${cls}" data-at="${at}"></div>`;
// Every frame returns HTML with [data-at] boxes, and the clickable items go in there.
const FRAMES = {
  code: (r) => `<div class="tabs"><b>${r.file}</b><span>server.js</span><span>README.md</span></div><div class="cols"><div class="tree">ACME-APP<br>▸ node_modules<br>▾ src<br>&nbsp; &nbsp;api.js<br>&nbsp; &nbsp;index.js<br>▸ tests<br><em>${r.file}</em><br>package.json</div>${main("lines")}</div><div class="status"><span>⎇ main*</span><span>0 ⚠ 2</span><span>UTF-8</span><span>Ln 5, Col 12</span></div>`,
  term: (r) => `${bar(`${r.person.name.toLowerCase()}@laptop: ~/acme`)}${main("lines")}`,
  web: (r) => `<div class="btabs"><b>${r.tab ?? "Acme"} ×</b><span>Inbox (214)</span><span>how to exit vim</span></div><div class="nav"><span>←</span><span>→</span><span>⟳</span>${main("url", "url")}</div><div class="page"><div class="hero"><b>${r.title ?? "December report"}</b><svg viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 34l25-8 25 3 25-12 25 4 25-11 25 5 25-10 25-2v37H0z" fill="#6366f133"/><path d="M0 34l25-8 25 3 25-12 25 4 25-11 25 5 25-10 25-2" fill="none" stroke="#6366f1" stroke-width="2"/></svg></div>${main("cards")}</div>`,
  slide: () => `<div class="paper"><i class="blob"></i>${main("points")}${main("notesbox", "notes")}</div>${main("toasts", "toast")}`,
  cam: (r) => `${room(r.person, "calm")}${main("wall")}<div class="name">${r.person.name}</div>`,
  set: () => `<div class="cols"><div class="tree">Settings<br><br>Profile<br><em>Security</em><br>Billing<br>Team<br>Log out</div>${main("cards")}</div>`,
  desk: () => `${main("icons")}<div class="dock">🗂️ 🌐 💬 🎵 🗑️</div>${main("toasts", "toast")}`,
  clip: () => `<div class="behind">Dear team,<br><br>Thank you for the great year. I wanted to say a few words about our plans, and also about the fridge.<br><br>Please label your food.</div><div class="panel"><p>Clipboard history</p>${main("list")}</div>`,
  ai: () => `${bar("New chat")}${main("talk")}<div class="ask">Ask anything...</div>`,
  cal: () => `<div class="calhead"><b>December</b><span>Mon 21</span><span>Tue 22</span><span>Wed 23</span></div>${main("week")}`,
  sheet: () => `<div class="sheethead"><b>▦ office-budget-FINAL-v7</b><span>File</span><span>Edit</span><span>View</span></div>${main("gridcells")}`,
  err: (r) => `<div class="errhead"><b>TypeError at /checkout</b><span>cannot read property 'price' of undefined</span></div><p class="errsub">You see this page because DEBUG is on. ${r.person.name}, why is DEBUG on?</p>${main("lines")}`,
  commits: () => `<div class="githead"><b>acme / shop</b><span>Commits on main</span></div>${main("rows")}`,
};
