// The round from the clip "He just saw your password": two passwords (and then one more), no clock, one more witness for each wrong tap.
const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const WHO = ["his mum", "the window cleaner", "this pigeon", "the plane"];
const HINT = ["THAT IS NOT A NAME, DAN", "READ THE FILE NAMES, DAN", "BASE64 IS NOT A LOCK, DAN"];
const B64 = $("b64").textContent;
let found, since, tried; // passwords found, when each witness showed up, buttons already tapped

const fit = () => { const { clientWidth: w, clientHeight: h } = document.documentElement, s = Math.min(w / 1080, h / 1600); $("board").style.transform = `translateY(${(h - 1600 * s) * .4}px) scale(${s}) translateX(-50%)`; };
addEventListener("resize", fit); fit();

// Sound: the same files and the same on/off choice as /play.
let audio, on = true; const buffers = {};
try { on = localStorage.spotTheLeakSound !== "off"; } catch { /* private mode */ }
function wake() {
  if (!on) return;
  if (navigator.audioSession) navigator.audioSession.type = "playback"; // iPhone: play even with the silent switch on
  if (audio) return audio.resume().catch(() => {});
  try { audio = new AudioContext(); } catch { return; }
  for (const n of ["hit", "wrong", "swap", "win", "lost"]) buffers[n] = fetch(`/assets/sfx/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => audio.decodeAudioData(b)).catch(() => null);
}
async function sfx(name) {
  const b = on && await buffers[name]; if (!b) return;
  const s = audio.createBufferSource(); s.buffer = b; s.connect(audio.destination); s.start();
}
const drawSound = () => { $("sound").textContent = on ? "🔊" : "🔇"; $("sound").setAttribute("aria-pressed", on); };
$("sound").onclick = () => { on = !on; try { localStorage.spotTheLeakSound = on ? "on" : "off"; } catch { /* private mode */ } wake(); drawSound(); };
drawSound();

const say = (title, text) => { $("say").children[0].textContent = title; $("say").children[1].textContent = text; };

// The window: city, then one witness after another. The plane brings the hint.
const CITY = [[40, 210, 120, "#8f9be8"], [150, 150, 100, "#7a86d9"], [270, 235, 130, "#a3adf2"], [410, 180, 110, "#8f9be8"], [540, 250, 100, "#7a86d9"], [660, 165, 120, "#a3adf2"], [800, 225, 130, "#8f9be8"]]
  .map(([x, y, w, c]) => `<rect x="${x}" y="${y}" width="${w}" height="300" fill="${c}" ${o(4)}/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${x + 16 + (i % 3) * (w - 30) / 2.7}" y="${y + 20 + floor(i / 3) * 46}" width="16" height="24" fill="${(i * 7 + x) % 5 ? "#dfe5ff" : "#ffe46b"}" ${o(2)}/>`).join("")}`).join("");
function draw(now) {
  const t = now / 1000, u = since.map((s) => calm ? 9 : t - s), T = calm ? 1 : t;
  const cloud = (x, y, k) => `<path transform="translate(${(x + T * 12) % 1250 - 200} ${y}) scale(${k})" d="M0 0q0-44 50-44 16-46 66-30 40-20 62 22 48 2 44 52z" fill="#fff"/>`;
  $("view").innerHTML = `<rect width="1000" height="400" fill="#6fd0ff"/><circle cx="910" cy="85" r="46" fill="#ffd53d" ${o(5)}/>${cloud(300, 100, .8)}${cloud(900, 150, .6)}${CITY}`
    + (u[1] > 0 ? at(530, lp(-120, 240, spring(u[1], .42)), 1.45, cleaner(T, u[1], [2, 4])) : "")
    + (u[3] > 0 ? at(lp(-100, 940, out(u[3] / 1.4)), 66 + sin(T * 5) * 4, .95, plane(T, HINT[found] ?? HINT[2])) : "")
    + `<rect y="374" width="1000" height="30" fill="#fff" ${o(6)}/>`
    + (u[2] > 0 ? at(lp(1100, 800, out(u[2] / .42)), lp(60, 292, out(u[2] / .42)), 1.55, pigeon(T, u[2], [3, 4])) : "")
    + (u[0] > 0 ? at(lp(-150, 165, spring(u[0], .45)), 245, 1.5, mum(T, u[0], [2, 4])) : "");
  if (!$("desk").hidden) $("him").innerHTML = him(T, [0, 0]);
  if (!$("big").hidden) $("big").firstChild.innerHTML = him(T, [0, 0]);
}
let last = 0;
function loop(now) { if (now - last > 30) { last = now; draw(now); } requestAnimationFrame(loop); } // about 30 pictures a second is enough, and saves the battery

function start() {
  found = 0; since = []; tried = new Set();
  $("desk").hidden = $("say").hidden = false; $("end").hidden = true; $("title").textContent = "There are 2 passwords here."; $("sub").textContent = "Tap them. Each wrong tap, one more person sees."; $("term").hidden = $("files").inert = true; $("term").inert = $("todo").inert = $("chat").inert = false; $("b64").textContent = B64; $("login").classList.remove("closed"); $("login").inert = false;
  document.querySelectorAll(".found").forEach((b) => b.classList.remove("found"));
  label(); say("He saw it. Do you?", "Nobody else is watching. Yet."); draw(performance.now());
}

const label = () => $("view").setAttribute("aria-label", !since.length ? "A window. Nobody is there yet." : `Watching at the window: ${WHO.slice(0, since.length).join(", ")}.${since.length === 4 ? ` The plane's banner says: ${(HINT[found] ?? HINT[2]).toLowerCase()}.` : ""}`);

function tap(b) {
  wake();
  if (b.dataset.leak) return b.classList.contains("found") ? undefined : hit(b);
  sfx("wrong"); b.classList.remove("no"); void b.offsetWidth; b.classList.add("no");
  if (tried.has(b)) return say(b.dataset.say, "Still not a password.");
  tried.add(b);
  const next = WHO[since.length]; if (!next) return say(b.dataset.say, "Everyone is watching. Check the plane.");
  since.push(performance.now() / 1000); draw(performance.now());
  label();
  say(b.dataset.say, `And now ${next} is watching${since.length === 4 ? ", with a hint." : "."}`);
}

const boxes = (of, more) => { $("sub").innerHTML = Array.from({ length: of }, (_, i) => i < found ? `<i class="ok${i === found - 1 && !more ? " new" : ""}">✓</i>` : more ? '<i class="more">?</i>' : "<i></i>").join("") + ` ${found} of ${of} found`; };
function party() {
  $("party").className = "";
  $("party").innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 137) % 1040}px;background:${["#ffd53d", "#ff5d8f", "#3d6bff", "#4fe08a", "#f97316"][i % 5]};animation-delay:${((i * 53) % 90) / 100}s"></i>`).join("");
}

// Three steps: the name box, a file name, and then the terminal that nobody announced.
function hit(b) {
  found++; b.classList.add("found"); const step = (fn, ms) => setTimeout(() => { fn(); label(); draw(performance.now()); }, ms);
  if (found === 1) {
    sfx("hit"); boxes(2); $("login").inert = true; say("That's one!", "The password was in the name box. No dots there.");
    step(() => { $("login").classList.add("closed"); $("files").inert = false; sfx("swap"); say("One more.", "The login is closed. What was behind it?"); }, 1900);
  } else if (found === 2) {
    // It has to look finished first. Then everything stops, and a third box drops in.
    sfx("win"); boxes(2); party(); $("files").inert = $("todo").inert = $("chat").inert = true; say("That's two! You found both.", "A locked file, with the password in its name.");
    step(() => { $("stamp").hidden = false; }, 500);
    step(() => { $("party").className = "stop"; $("stamp").hidden = true; $("big").hidden = false; $("board").classList.add("shake"); sfx("lost"); say("Wait. What is he doing?", "Dan is opening something."); }, 2500);
    step(() => { $("title").textContent = "Make that 3 passwords."; boxes(3, true); sfx("hit"); }, 3500);
    step(() => { $("party").replaceChildren(); $("board").classList.remove("shake"); $("big").hidden = true; $("term").hidden = false; sfx("swap"); say("There is a third one!", "It's in his terminal. This one is harder."); }, 4900);
  } else {
    sfx("win"); boxes(3); party(); $("term").inert = true; $("b64").textContent = atob(B64); say("That's three!", "Base64 is not a lock. Anyone can turn it back.");
    step(() => {
      $("party").replaceChildren();
      const w = WHO.slice(0, since.length).map((x) => x.replace("this", "a")), list = w.length > 1 ? `${w.slice(0, -1).join(", ")} and ${w.at(-1)}` : w[0];
      $("seen").textContent = !w.length ? "Not one wrong tap. Nobody else saw a thing." : w.length === 4 ? "Everyone saw it. Even the plane." : `Also seen by ${list}.`;
      $("desk").hidden = $("say").hidden = true; $("end").hidden = false; $("end").querySelector("h2").focus({ preventScroll: true });
    }, 3400); // time to read the decoded password
  }
}

$("desk").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) tap(b); });
$("again").onclick = start;
start(); if (!calm) requestAnimationFrame(loop);
