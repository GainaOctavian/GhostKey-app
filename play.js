// Game loop, sound and score for play.html. Rounds come from play-rounds.js, drawings from play-art.js.
const $ = (id) => document.getElementById(id);
const CHAT = ["looks good so far", "is it the second line?", "wait, go back", "I see it", "nice font", "can you zoom in?", "hmm", "that's fine, right?", "is that prod?", "this is being recorded btw", "my screen froze", "who else is seeing this", "love this", "should that be there?", "I'm sure it's nothing", "sorry, I was on mute", "it's the long one. or not", "HR has joined the call"];
const PHEW = ["phew", "nobody saw that", "saw what?", "smooth", "that was close"], PANIC = ["screenshot taken", "it's in the recording", "already posted it", "legal wants a word", "bro 💀", "so... who rotates that?"];
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches, phone = () => innerWidth <= 760;

let isHard = false, cast = [], els = [], foundCount, startedAt, flashAt, typed, mood, nextTick, pointerAt;
// A challenge link, /play?c=<seed in base36>&s=<score>[&h=1]. Anything odd in it means a normal intro. The score is not verified.
const query = new URLSearchParams(location.search), qc = query.get("c") ?? "", qs = query.get("s") ?? "", qh = query.get("h");
const dare = /^[0-9a-z]{1,7}$/.test(qc) && parseInt(qc, 36) < 2 ** 32 && /^\d{1,5}$/.test(qs) && (qh === null || qh === "1") ? { seed: parseInt(qc, 36), score: +qs, hard: qh === "1" } : null;
let seed, target; // the seed of this game, and the challenge that it answers
// The daily challenge: the same 10 screens for everyone, new at midnight UTC. #1 was 22 December 2026.
// ponytail: the played mark is only in this browser, so clearing it gives a second try. Fine without a leaderboard.
const today = () => Math.floor((Date.now() - Date.UTC(2026, 11, 22)) / 864e5) + 1;
let daily = 0, dailyLog = null; // daily: the number of the challenge being played, 0 = a normal game
try { dailyLog = JSON.parse(localStorage.spotTheLeakDaily ?? "null"); } catch { /* private mode */ }
const days = (n) => n > 1 ? `, ${n} days in a row` : "";
function drawDaily() {
  const n = today(), done = dailyLog?.n === n, hours = Math.ceil((864e5 - Date.now() % 864e5) / 36e5);
  $("daily").hidden = done; $("daily").textContent = `Daily challenge #${n}`;
  $("dailyNote").textContent = done ? `Daily challenge #${n}: ${dailyLog.points} points${days(dailyLog.streak)}. A new one in ${hours} hour${hours === 1 ? "" : "s"}.` : "The daily challenge has the same 10 screens for everyone. One try a day.";
}

let rounds, round, index, left, points, lives, streak, wrong, results, missed, playing = false, last = 0, chatAt, toastAt;

// Sound. The files are from wyzowl/sfx-kit (CC0).
// Phone speakers are quiet and lose the bass: play louder, with a heartbeat that they can reproduce.
const touch = matchMedia("(pointer:coarse)").matches, LOUD = touch ? 2.2 : 1;
let audio, master, soundOn = true;
const buffers = {};
try { soundOn = localStorage.spotTheLeakSound !== "off"; } catch { /* private mode */ }
function initSound() {
  if (navigator.audioSession) navigator.audioSession.type = soundOn ? "playback" : "auto"; // iPhone: play even with the silent switch on, there is a Sound button in the page
  if (audio) return audio.resume();
  try { audio = new AudioContext(); } catch { return; }
  master = audio.createGain(); master.gain.value = soundOn ? LOUD : 0; master.connect(audio.createDynamicsCompressor()).connect(audio.destination);
  for (const n of ["join", "next", "chat", "toast", "wrong", "hit", "lost", "tick", "swap", "type", "win", "lose", "up1", "up2", "up3", "up4", "up5", "heart", "rumble"])
    fetch(`/assets/sfx/${n === "heart" && touch ? "heart-phone" : n}.mp3`).then((r) => r.arrayBuffer()).then((b) => audio.decodeAudioData(b)).then((b) => { buffers[n] = b; if (n === "join") sfx("join"); }).catch(() => { /* the game works without sound */ });
}
// Phones pause the sound after a call, a locked screen or another app. The next tap brings it back.
const wakeSound = () => { if (audio && audio.state !== "running") audio.resume().catch(() => {}); };
for (const e of ["pointerup", "touchend", "click"]) addEventListener(e, wakeSound, true);
document.addEventListener("visibilitychange", () => { if (!document.hidden) wakeSound(); });
function sfx(name, volume = .7, at = 0) {
  if (!buffers[name]) return;
  const s = audio.createBufferSource(), g = audio.createGain();
  s.buffer = buffers[name]; g.gain.value = volume; s.connect(g).connect(master); s.start(at);
  return s;
}
// Pressure without music: a real heartbeat (OpenGameArt, CC0) that gets faster and stronger, and a rumble that grows at the end.
const PRESSURE = 1; // strength of both, 0 = off
let nextHeart = 0, rumble;
function pressure(used) {
  if (audio?.state !== "running" || used < .3) return;
  const tense = (used - .3) / .7, now = audio.currentTime;
  if (now >= nextHeart) { sfx("heart", PRESSURE * (.45 + .55 * tense)); nextHeart = now + 1.05 - .5 * tense; }
  if (used > .55 && !rumble && buffers.rumble) {
    const s = audio.createBufferSource(), g = audio.createGain();
    s.buffer = buffers.rumble; s.loop = true; g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(PRESSURE * .3, now + left);
    s.connect(g).connect(master); s.start(); rumble = { s, g };
  }
}
function relief() {
  if (!rumble) return;
  const { s, g } = rumble, now = audio.currentTime; rumble = null;
  g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(0, now, .06); s.stop(now + .4);
}

const show = (id) => ["intro", "game", "end"].forEach((x) => { $(x).hidden = x !== id; });
const say = (title, text = "") => { const b = document.createElement("strong"), s = document.createElement("span"); b.textContent = title; s.textContent = text; $("msg").replaceChildren(b, s); };
const again = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
const chat = (name, text) => { const p = document.createElement("p"), b = document.createElement("b"); b.textContent = name; p.append(b, text); $("chat").append(p); while ($("chat").children.length > (phone() ? 1 : 6)) $("chat").firstChild.remove(); };
const hud = () => { $("lives").textContent = "❤️".repeat(lives) + "🖤".repeat((isHard ? 2 : 3) - lives); $("lives").setAttribute("aria-label", `${lives} lives left`); $("pts").textContent = `${points} pts${streak > 1 ? ` 🔥${streak}` : ""}`; };

// Colors for code: strings, comments, words, numbers and NAME=.
const paint = (html) => html.replace(/(<[^>]+>|&\w+;)|('[^']*')|(^#.*|\/\/ .*)|\b(import|from|export|default|const|async|await|function|return|def|if|new|throw)\b|\b(\d+)\b|^([A-Z][A-Z0-9_]+)(?==)/g, (all, tag, str, note, word, num, name) => tag ? all : `<span class="${str ? "s" : note ? "c" : word ? "k" : num ? "n" : "v"}">${all}</span>`);
const tiles = (next) => { if (mood === next) return; mood = next; $("tiles").innerHTML = cast.map((p, i) => `<div class="tile">${portrait(p, Array.isArray(next) ? next[i] : next)}<span>${p.name}</span></div>`).join(""); };

function render(r) {
  $("screen").className = `v-${r.view}`; $("screen").innerHTML = FRAMES[r.view](r); $("who").textContent = `${r.person.name} ${r.who}`;
  els = r.items.map((item, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = `u ${item.cls ?? ""}`; b.dataset.n = i + 1;
    b.innerHTML = (r.view === "code" ? paint(item.html) : r.view === "term" ? item.html.replace(/^\$/, '<span class="prompt">$</span>') : item.html) || "&nbsp;";
    b.onclick = () => choose(b, item);
    $("screen").querySelector(`[data-at="${item.at ?? "main"}"]`).append(b);
    return b;
  });
}

const POPUPS = [["How was this call?", "★ ★ ★ ★ ★", "Later", "Rate it"], ["Update ready", "Restart now? It only takes 40 minutes.", "Not now", "No!"], ["Your battery is at 3%", "Where is your charger?", "Ignore", "Panic"], ["Free trial ends today", "You are losing 0 features.", "Fine", "Ok, bye"]];
function popup() {
  const [title, text, a, b] = pickOne(POPUPS), box = document.createElement("div");
  box.id = "popup"; box.innerHTML = `<strong>${title}</strong>${text}<div><button type="button">${a}</button><button type="button">${b}</button></div>`;
  box.querySelectorAll("button").forEach((x) => { x.onclick = () => { box.remove(); sfx("swap"); }; });
  $("share").append(box); sfx("toast");
}
function banner(text) { $("banner")?.remove(); const b = document.createElement("div"); b.id = "banner"; b.textContent = text; $("share").append(b); setTimeout(() => b.remove(), 1500); }

function play(i) {
  index = i; round = rounds[i]; left = round.seconds; wrong = 0; last = 0; foundCount = 0; flashAt = null; typed = null; nextTick = 3; pointerAt = 0;
  $("popup")?.remove(); $("banner")?.remove(); $("share").querySelector(".pointer")?.remove(); $("share").classList.remove("gone", "lag");
  render(round); hud(); tiles("calm");
  $("lvl").textContent = `Screen ${i + 1} of ${rounds.length}`; $("next").hidden = true; $("clear").hidden = false; $("chat").replaceChildren();
  chat("Call", `${i + 4} people are watching`);
  say(round.count === 2 ? "Last one. Find BOTH leaks." : "Find the leak", round.count === 2 ? "There are two of them here." : "Or say that nothing leaked, if you are sure.");
  if (!round.scroll && [...$("screen").querySelectorAll(".lines,.page,.talk,.panel,.rows")].some((x) => x.scrollHeight > x.clientHeight + 12)) say(round.count === 2 ? "Find BOTH leaks" : "Find the leak", "This screen scrolls. There is more below.");
  chatAt = some(CHAT, 3).map((text, k) => [round.seconds * (.78 - k * .24), text]);
  toastAt = round.seconds * (.88 - Math.random() * .2); $("screen").querySelectorAll('[data-at="toast"] .u').forEach((x) => x.classList.add("away"));
  if (round.twist === "flash") flashAt = round.seconds * .5;
  if (round.twist === "type") { typed = 0; els.forEach((x) => x.classList.add("wait")); banner(`${round.person.name} is typing...`); }
  if (round.twist === "lag") { $("share").classList.add("lag"); banner("Bad connection"); sfx("swap"); }
  if (round.twist === "popup") popup();
  if (round.count === 2) banner("2 leaks!");
  if (!calm) { const p = document.createElement("div"); p.className = "pointer"; p.innerHTML = `<svg width="20" height="22" viewBox="0 0 20 22" aria-hidden="true"><path d="M2 2l15 9-7 1.500-4 6.500z" fill="#fff" stroke="#111" stroke-width="1.500"/></svg><b>${round.person.name}</b>`; $("share").append(p); }
  playing = true; requestAnimationFrame(tick);
}

function tick(now) {
  if (!playing) return;
  if (last) left -= Math.min(now - last, 100) / 1000; // a hidden tab does not lose time
  last = now;
  const used = 1 - left / round.seconds;
  while (chatAt.length && left <= chatAt[0][0]) { chat(pickOne(cast).name, chatAt.shift()[1]); sfx("chat"); }
  const away = $("screen").querySelector(".away");
  if (away && left <= toastAt) { away.classList.remove("away"); sfx("toast"); }
  if (typed !== null && typed < els.length && used > .55 * typed / els.length) { els[typed].classList.remove("wait"); els[typed].scrollIntoView({ block: "nearest" }); typed++; sfx("type"); }
  if (flashAt !== null && left <= flashAt) { flashAt = null; $("share").classList.add("gone"); sfx("swap"); banner("Oops, wrong window!"); say("It's gone. Where was the leak?", "Click the place where you saw it."); }
  if (now > pointerAt) { pointerAt = now + 700 + Math.random() * 900; const p = $("share").querySelector(".pointer"); if (p) { p.style.left = `${8 + Math.random() * 75}%`; p.style.top = `${10 + Math.random() * 75}%`; } }
  if (round.scroll && !calm) { const s = $("screen").querySelector(".lines"); s.scrollTop = used * 1.15 * (s.scrollHeight - s.clientHeight); }
  if (left < nextTick) { sfx("tick", 1); nextTick -= left < 1 ? .25 : .5; }
  tiles(used < .34 ? "calm" : used < .68 ? "sus" : "shock"); pressure(used); draw();
  if (left <= 0) return finish("late");
  requestAnimationFrame(tick);
}
function draw() {
  const part = Math.max(0, left) / round.seconds, t = Math.floor((performance.now() - startedAt) / 1000) + 741;
  $("time").style.transform = `scaleX(${part})`; $("secs").textContent = `${Math.max(0, left).toFixed(1)} s`; $("game").classList.toggle("hurry", part < .35);
  $("clock").textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

function choose(button, item) {
  if (!playing || button.classList.contains("safe") || button.classList.contains("leak")) return;
  if (item.kind === "leak") {
    button.classList.add("leak");
    if (++foundCount === round.count) return finish("found");
    sfx("hit"); say("One down. One more to go.", item.note); return;
  }
  wrong++; streak = 0; left -= 2; sfx("wrong"); hud(); again($("share"), "shake"); button.classList.add("safe");
  say("Not that one. 2 seconds lost.", item.kind === "safe" ? item.note : "Nothing secret there.");
}

// how: "found", "clear" (said that nothing leaked) or "late"
function finish(how) {
  playing = false; left = Math.max(0, left); relief(); draw();
  const leaked = round.items.filter((x) => x.kind === "leak"), good = how === "found" || (how === "clear" && round.clean), note = leaked.map((x) => x.note).join(" ");
  $("popup")?.remove(); $("banner")?.remove(); $("share").classList.remove("gone", "lag"); $("share").querySelector(".pointer")?.remove();
  els.forEach((b, i) => { b.classList.remove("wait", "away"); if (round.items[i].kind === "leak") { b.classList.add("leak"); b.scrollIntoView({ block: "nearest" }); } });
  if (good) {
    if (!wrong) streak++;
    const won = Math.round((100 * Math.max(1, round.count) + left * 12) * (1 + .1 * Math.min(10, Math.max(0, streak - 1))) * (isHard ? 2 : 1));
    points += won; results.push(wrong ? "🟨" : "🟩"); tiles("happy");
    say(`${round.clean ? "Right, all clean!" : "Got it!"} +${won}`, round.clean ? "Everything here only looked dangerous." : note);
    sfx("hit"); sfx(`up${Math.min(5, Math.max(1, streak))}`, .7, audio ? audio.currentTime + .11 : 0); chat(pickOne(cast).name, pickOne(PHEW));
  } else {
    lives--; streak = 0; results.push("🟥"); tiles(["shock", "shock", "shock", "sus"]);
    const why = leaked.length ? note : "Nothing leaked on this one. When you are sure, say so.";
    missed.push(why); say(how === "clear" ? "Something did leak. Life lost." : round.clean ? "Too slow. Life lost." : "Too late, everyone saw it. Life lost.", why);
    sfx("lost"); if (touch) sfx("wrong"); again($("share"), "lose"); chat(pickOne(cast).name, pickOne(PANIC));
  }
  hud(); again($(good ? "pts" : "lives"), "pop");
  $("clear").hidden = true; $("next").textContent = lives && index + 1 < rounds.length ? "Next" : "See my score"; $("next").hidden = false; $("next").focus({ preventScroll: true });
}

function end() {
  const found = results.filter((x) => x !== "🟥").length, won = lives > 0;
  $("crowdEnd").innerHTML = cast.map((p) => portrait(p, won ? "happy" : "shock")).join("");
  const [rank, text] = !won ? (found < 4 ? ["Walking Data Breach", "The attackers would like to thank you."] : ["Removed from the call", "You were close. Security would like a word."])
    : lives === (isHard ? 2 : 3) ? (results.includes("🟨") ? ["Security Lead", "Nothing got out. A few innocent lines were accused."] : ["Human Firewall", "Not one wrong click. Please join all our calls."])
    : ["Security Intern", "You survived the meeting. Your keys did not, so go rotate them."];
  let best = points;
  try { best = Math.max(points, +localStorage.spotTheLeakBest || 0); localStorage.spotTheLeakBest = best; } catch { /* private mode */ }
  $("best").textContent = `You cleared ${found} of ${rounds.length} screens. Best score: ${best}`; $("rank").textContent = rank; $("rankText").textContent = text;
  $("grid").textContent = results.join("") + "⬛".repeat(rounds.length - results.length);
  $("missed").replaceChildren(...missed.map((m) => { const li = document.createElement("li"); li.textContent = m; return li; }));
  if (daily && dailyLog?.n !== daily) {
    dailyLog = { n: daily, points, streak: dailyLog?.n === daily - 1 ? dailyLog.streak + 1 : 1 };
    try { localStorage.spotTheLeakDaily = JSON.stringify(dailyLog); } catch { /* private mode */ }
  }
  $("dailyEnd").hidden = !daily; $("dailyEnd").textContent = daily ? `Daily challenge #${daily}${days(dailyLog.streak)}. Come back tomorrow for the next one.` : "";
  $("versus").hidden = $("retry").hidden = !target;
  if (target) { const by = points - target.score; $("versus").textContent = by > 0 ? `You beat ${target.score} by ${by} point${by > 1 ? "s" : ""}` : by < 0 ? `So close: ${target.score} to beat, you got ${points}` : `A draw at ${target.score}`; }
  show("end"); $("rank").focus({ preventScroll: true }); scrollTo(0, 0);
  sfx(won ? "win" : "lose");
  const from = performance.now(), total = points;
  const count = (now) => { const p = calm ? 1 : Math.min(1, Math.max(0, now - from) / 1100); $("score").textContent = Math.round(total * (1 - (1 - p) ** 3)); if (p < 1 && !$("end").hidden) requestAnimationFrame(count); };
  requestAnimationFrame(count);
}

function begin(hardMode, challenge = null, day = 0) {
  initSound(); isHard = hardMode; target = challenge; daily = day; seed = day ? Math.imul(day, 0x9e3779b1) >>> 0 : target ? target.seed : Math.random() * 2 ** 32 >>> 0;
  rand = mulberry32(seed); rounds = makeGame(isHard); rand = Math.random; points = streak = 0; lives = isHard ? 2 : 3; startedAt = performance.now(); mood = null;
  const used = rounds.map((r) => r.person.name); cast = [...some(["Alex", "Bella", "Chris", "Dora", "Marcus", "Nora"].filter((x) => !used.includes(x)), 3), "HR"].map(makePerson);
  results = []; missed = []; show("game"); play(0); }
$("again").onclick = () => begin(false);
$("againHard").onclick = () => begin(true);
$("retry").onclick = () => begin(target.hard, target);
$("start").onclick = () => begin(dare?.hard ?? false, dare);
$("daily").onclick = () => { if (dailyLog?.n === today()) drawDaily(); else begin(false, null, today()); };
drawDaily();
$("startHard").onclick = () => begin(!dare?.hard);
if (dare) {
  $("dare").textContent = `A friend scored ${dare.score}${dare.hard ? " in hard mode" : ""}. Same 10 screens, can you beat it?`; $("dare").hidden = false;
  $("start").textContent = "Accept the challenge"; if (dare.hard) $("startHard").textContent = "Normal mode";
}
$("crowd").innerHTML = ["calm", "sus", "shock", "happy"].map((m, i) => portrait(makePerson(String(i)), m)).join("");
$("clear").onclick = () => { if (playing) finish("clear"); };
$("next").onclick = () => { sfx("next"); if (lives && index + 1 < rounds.length) play(index + 1); else end(); if (phone()) scrollTo(0, 0); };
const drawSound = () => { $("sound").textContent = `Sound: ${soundOn ? "on" : "off"}`; $("sound").setAttribute("aria-pressed", soundOn); };
$("sound").onclick = () => { soundOn = !soundOn; if (audio) initSound(); if (master) master.gain.value = soundOn ? LOUD : 0; try { localStorage.spotTheLeakSound = soundOn ? "on" : "off"; } catch { /* private mode */ } drawSound(); };
drawSound();
$("shareBtn").onclick = async () => {
  const text = daily ? `Spot the Leak, daily challenge #${daily}: ${points} points${dailyLog.streak > 1 ? ` 🔥${dailyLog.streak}` : ""}\n${$("grid").textContent}\nhttps://ghostkey.apmlabs.dev/play\nSame screens for everyone today.` : `Spot the Leak${isHard ? " (hard)" : ""}: ${points} points, ${$("rank").textContent}\n${$("grid").textContent}\nhttps://ghostkey.apmlabs.dev/play?c=${seed.toString(36)}&s=${points}${isHard ? "&h=1" : ""}\nSame screens. Can you beat me?`;
  try {
    if (navigator.share && matchMedia("(pointer:coarse)").matches) return await navigator.share({ text });
    await navigator.clipboard.writeText(text); $("shareBtn").textContent = "Copied!";
  } catch (e) { if (e.name !== "AbortError") prompt("Copy your score:", text); }
  setTimeout(() => { $("shareBtn").textContent = "Share my score"; }, 1500);
};
