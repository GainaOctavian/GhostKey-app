// Builds the rounds of "Spot the Leak" (play.html). Every value is random and invented.
// An item is { html, kind, note, cls, at }. "at" is the box of the app frame it goes into. Kind: "leak", "safe" (looks dangerous, is not), or nothing.
// All that decides a game comes from rand(). A challenge link sets it to mulberry32(seed) while makeGame runs.
let rand = Math.random;
const mulberry32 = (a) => () => { let t = a = (a + 0x6d2b79f5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pickOne = (list) => list[Math.floor(rand() * list.length)];
const shuffle = (list) => list.map((x) => [rand(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const some = (list, n) => shuffle(list).slice(0, n);
const rnd = (n, chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789") => Array.from({ length: n }, () => chars[Math.floor(rand() * chars.length)]).join("");
const hex = (n) => rnd(n, "0123456789abcdef");
const word = () => `${pickOne(["Blue", "Winter", "Lucky", "Quiet", "Copper", "Happy"])}-${pickOne(["Otter", "Falcon", "Pickle", "Tiger", "Cactus", "Panda"])}-${rnd(2, "23456789")}`;
const leak = (html, note, cls) => ({ html, kind: "leak", note, cls });
const safe = (html, note, cls) => ({ html, kind: "safe", note, cls });
const line = (html, cls) => ({ html, cls });
const dim = (s) => `<span class="dim">${s}</span>`;
const PEOPLE = ["Dan", "Mia", "Leo", "Zoe", "Kenji", "Eva", "Paul", "Grace", "Tom", "Omar", "Priya", "Sam"];

const ENV_LEAKS = [
  () => leak(`STRIPE_SECRET_KEY=sk_live_${rnd(18)}`, "A live Stripe secret key can charge and refund real customers."),
  () => leak(`OPENAI_API_KEY=sk-proj-${rnd(20)}`, "Anyone with this key can use AI models on your bill."),
  () => leak(`GITHUB_TOKEN=ghp_${rnd(20)}`, "A GitHub token can read private code, and often change it."),
  () => leak(`DATABASE_URL=postgres://app:${rnd(8)}@db.acme.example/app`, "The password sits inside the address, between the colon and the @."),
  () => leak(`CACHE_URL=redis://:${rnd(12)}@cache.acme.example:6379`, "The part before the @ is the password of the cache."),
  () => leak(`SMTP_PASS=${rnd(12)}`, "With this password, anyone can send email as your company."),
  () => leak(`ALERTS_URL=https://hooks.chat.example/T0${rnd(5)}/${rnd(16)}`, "No 'secret' in the name, but anyone with this address can post in the team chat."),
];
const ENV_SAFE = [
  () => safe(`STRIPE_PUBLISHABLE_KEY=pk_live_${rnd(14)}`, "A publishable key is meant to be public. It ships in the browser."),
  () => safe(`NEXT_PUBLIC_ANALYTICS_ID=G-${rnd(10).toUpperCase()}`, "An analytics ID is in the source of every page."),
  () => safe("DB_PASSWORD=${VAULT_DB_PASSWORD}", "This points to a vault. The password is not here."),
  () => safe("SECRET_KEY_FILE=/run/secrets/app_key", "This is a path to a file, not what is in it."),
  () => safe("ADMIN_API_KEY=", "It is empty. Nothing to steal."),
  () => safe(`GIT_COMMIT=${hex(24)}`, "A commit hash. It names a version of the code."),
  () => safe(`SENTRY_DSN=https://${hex(12)}@sentry.example/42`, "This address ships in the browser, so it is public."),
  () => safe("ACCESS_TOKEN_TTL=3600", "This only says how long tokens last."),
  () => safe("PASSWORD_MIN_LENGTH=12", "A rule about passwords, not a password."),
];
const ENV_PLAIN = ["NODE_ENV=production", "PORT=8080", "LOG_LEVEL=info", "REGION=eu-central-1", "CURRENCY=usd", "CACHE_TTL=300", "APP_URL=https://acme.example", "TZ=Europe/London", "MAX_UPLOAD_MB=25", "FEATURE_DARK_MODE=true"];

const EXAMPLE_LEAKS = [
  () => leak(`SENDGRID_API_KEY=SG.${rnd(11)}.${rnd(14)}`, "One real value in the example file, and that file is in the repo for everyone."),
  () => leak(`TWILIO_AUTH_TOKEN=${hex(32)}`, "Every other line is a placeholder. This one is real."),
  () => leak(`AWS_SECRET_ACCESS_KEY=${rnd(32)}`, "Somebody copied the real .env and forgot to clean one line."),
  () => leak(`JWT_SECRET=${rnd(24)}`, "A real signing secret. With it, anyone can make a valid login."),
];
const EXAMPLE_SAFE = [
  () => safe("OPENAI_API_KEY=sk-your-key-here", "A placeholder. Nobody's key is 'your-key-here'."),
  () => safe("STRIPE_SECRET_KEY=sk_live_xxxxxxxxxxxxxxxx", "A placeholder made of x's."),
  () => safe("SESSION_SECRET=change-me-please", "A placeholder that asks you to change it."),
  () => safe("AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE", "The famous example key from the AWS docs. Look at the ending."),
  () => safe("GITHUB_TOKEN=&lt;paste your token here&gt;", "A placeholder in brackets."),
  () => safe("WEBHOOK_SECRET=REPLACE_ME_REPLACE_ME_REPLACE_ME", "A placeholder that is shouting at you."),
  () => safe("MAPS_API_KEY=000000000000000000000000", "Only zeros. That is a placeholder."),
  () => safe("DATABASE_URL=postgres://user:password@localhost:5432/app", "User 'user', password 'password', on your own computer. A placeholder."),
];

// Code files: the order matters, so only the values and the chosen file change. "swap" is the clean line for rounds without a leak.
const CODE = [
  () => ({ file: "db.js", lines: ["import { Pool } from 'pg';", safe("const password = process.env.DB_PASSWORD;", "This only names the variable. The value stays out of the code."), "", "export const pool = new Pool({", 0, "&nbsp; max: 20,", "&nbsp; idleTimeoutMillis: 30000,", "});"],
    bad: leak(`&nbsp; url: 'postgres://admin:${rnd(8)}@db.acme.example/app',`, "The password sits inside the address, between the colon and the @."), swap: safe("&nbsp; url: process.env.DATABASE_URL,", "It reads the address from the environment.") }),
  () => ({ file: "report.py", lines: ["import os, requests", "", safe("KEY = os.environ['API_KEY']", "This reads the key from the environment. It does not show it."), "", "def report(month):", "&nbsp; return requests.get(URL,", 0, "&nbsp; &nbsp; params={'month': month}).json()"],
    bad: leak(`&nbsp; &nbsp; headers={'X-Api-Key': 'ak_${rnd(16)}'},`, "They read the key the right way in line 3, then pasted the real one anyway."), swap: safe("&nbsp; &nbsp; headers={'X-Api-Key': KEY},", "It uses the variable. The value is not on the screen.") }),
  () => ({ file: "docker-compose.yml", lines: ["services:", "&nbsp; db:", "&nbsp; &nbsp; image: postgres:17", safe("&nbsp; &nbsp; environment: { POSTGRES_PASSWORD: ${DB_PASS} }", "The value comes from outside this file."), "&nbsp; cache:", "&nbsp; &nbsp; image: redis:8", 0, "&nbsp; &nbsp; ports: ['6379:6379']"],
    bad: leak(`&nbsp; &nbsp; command: redis-server --requirepass ${rnd(12)}`, "'requirepass' sets the password, right there in the command."), swap: safe("&nbsp; &nbsp; command: redis-server --requirepass ${REDIS_PASS}", "The value comes from outside this file.") }),
  () => ({ file: "login.js", lines: [safe("const MIN_PASSWORD_LENGTH = 12;", "A rule about passwords, not a password."), "", "export async function login(email, password) {", 0, "&nbsp; const user = await findUser(email);", safe("&nbsp; if (!user) throw new Error('Wrong password');", "Only an error message."), "&nbsp; return check(user, password);", "}"],
    bad: leak(`&nbsp; // TODO remove. works on prod: grace@acme.example / ${word()}`, "Comments are the best place to lose a password. Nobody reads them, except on calls."), swap: line("&nbsp; // TODO: limit the number of attempts") }),
  () => ({ file: "auth.js", lines: ["import jwt from 'jsonwebtoken';", safe("const publicKey = process.env.JWT_PUBLIC_KEY;", "A public key, and only its name."), "", "export const sign = (user) =&gt;", 0, "", "export const verify = (token) =&gt;", "&nbsp; jwt.verify(token, publicKey);"],
    bad: leak(`&nbsp; jwt.sign({ id: user.id }, 'acme-${rnd(10)}');`, "The second value signs every login. With it, anyone can log in as anyone."), swap: safe("&nbsp; jwt.sign({ id: user.id }, process.env.JWT_PRIVATE_KEY);", "It names the variable. The value is not on the screen.") }),
];

const TERM_LEAKS = [
  () => [leak(`$ curl -H 'Authorization: Bearer ghp_${rnd(16)}' api.github.com/user`, "The token is in the command, and it stays in the shell history as well."), line(dim("{ \"login\": \"acme-bot\" }"))],
  () => [leak(`$ mysql -u root -p${rnd(9)} shop`, "In mysql, the password follows -p without a space. It hides in plain sight."), line(dim("Welcome to the MySQL monitor."))],
  () => [leak(`$ git clone https://bot:glpat-${rnd(14)}@git.acme.example/app.git`, "The token is inside the address, before the @."), line(dim("Cloning into 'app'... done."))],
  () => [line("$ cat .npmrc"), leak(dim(`//registry.npmjs.org/:_authToken=npm_${rnd(18)}`), "With this token, anyone can publish packages in your name.")],
];
const TERM_SAFE = [
  () => [line("$ git log -1 --format=%H"), safe(dim(hex(40)), "A commit hash. Long and random, but not a secret.")],
  () => [line("$ cat ~/.ssh/id_ed25519.pub"), safe(dim(`ssh-ed25519 AAAAC3NzaC1lZDI1NTE5${rnd(12)}`), "The .pub file is the public half. You can share it.")],
  () => [safe("$ export TOKEN=$(vault read -field=token app)", "The vault gives the token to the shell. It never shows on the screen.")],
  () => [line("$ sha256sum app.zip"), safe(dim(`${hex(32)}  app.zip`), "A checksum. It proves that the file is not damaged.")],
  () => [line("$ docker ps -q"), safe(dim(hex(12)), "A container ID. It only works on that computer.")],
];
const TERM_PLAIN = [() => [line("$ npm test"), line(`<span class="add">${rnd(2, "3456789")} passed</span>`)], () => [line("$ git status -s"), line(dim("M src/app.js"))], () => [line("$ ls"), line(dim("README.md&nbsp; package.json&nbsp; src"))]];

const LOG_LEAKS = [
  () => leak(`POST /admin auth="Basic ${btoa("admin:" + word())}" 200`, "Basic auth is not encrypted. Anyone can decode that text into a name and a password."),
  () => leak(`GET /reset?email=grace&amp;code=${rnd(20)} 200`, "A password reset link. Open it, and the account is yours."),
  () => leak(`login failed user=grace password=${word()}`, "The app writes failed passwords to the log. She was one letter off."),
  () => leak(`GET /cart cookie="session=${hex(28)}" 200`, "A session cookie. Copy it, and you are logged in as that person."),
];
const LOG_SAFE = [
  () => safe(`request_id=${hex(24)} 200`, "A request ID only helps you find one line in the logs."),
  () => safe(`etag="W/${hex(16)}"`, "An ETag is a version label for the browser cache."),
  () => safe("POST /login password=******** 200", "Masked, as it should be."),
  () => safe("GET /me auth=\"Bearer [REDACTED]\" 200", "Somebody did their job. The token is hidden."),
  () => safe(`trace=${hex(8)}-${hex(4)}-${hex(4)} span=3`, "A trace ID connects log lines. It opens nothing."),
  () => safe(`GET /assets/app.${hex(10)}.js 200`, "That is part of a file name."),
  () => safe("token refresh ok, expires_in=3600", "It says that a token was renewed. It does not show it."),
];
const LOG_PLAIN = ["GET /health 200 3ms", "GET /favicon.ico 404", "GET / 200 18ms", "POST /cart 201 44ms", "worker 3 started", "GET /pricing 200 12ms", "cache hit ratio 0.93", "GET /robots.txt 200 1ms"];

const PR_LEAKS = [
  () => leak(`<span class="del">- const secret = '${rnd(24)}';</span>`, "Deleting the line is not enough. It stays in the git history until you change the key."),
  () => leak(`<span class="del">- &nbsp;password: '${word()}',</span>`, "Red does not mean gone. Everyone with the repo can still read it."),
  () => leak(`<span class="add">+ // temp, remove before merge: key ${rnd(18)}</span>`, "'Temporary' is the most permanent word in programming."),
];
const PR_SAFE = [
  () => safe("<span class=\"add\">+ const secret = process.env.AWS_SECRET;</span>", "This is the fix. It reads the value from the environment."),
  () => safe(dim(`index ${hex(7)}..${hex(7)} 100644`), "Git uses these to name two versions of a file."),
  () => safe(`&nbsp; integrity: sha512-${rnd(22)}==`, "A checksum of a package. It is public."),
  () => safe("<span class=\"add\">+ if (!token) return res.status(401);</span>", "It checks that there is a token. It does not contain one."),
  () => safe("<span class=\"del\">- console.log('password ok');</span>", "Only a message. No password in it."),
];

const qrCode = () => { // looks like a QR code, but does not scan
  let out = "";
  const corners = [[0, 0], [18, 0], [0, 18]];
  for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) if (rand() < .5 && !corners.some(([a, b]) => x >= a - 1 && x < a + 8 && y >= b - 1 && y < b + 8)) out += `M${x} ${y}h1v1h-1z`;
  for (const [x, y] of corners) out += `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`;
  return `<svg viewBox="0 0 25 25" aria-hidden="true"><path fill-rule="evenodd" d="${out}"/></svg>`;
};
const card = (title, value, make = line, note) => make(`${title}<br><b>${value}</b>`, note);
const SET_LEAKS = [
  () => leak(`Scan to add two-step sign-in${qrCode()}`, "The QR code IS the secret. Anyone who scans it gets the same login codes."),
  () => card("Recovery codes", `${hex(4)}-${hex(4)}<br>${hex(4)}-${hex(4)}`, leak, "Recovery codes skip two-step sign-in. They are spare keys to the account."),
  () => card("New API key (shown once)", `ak_${rnd(16)}`, leak, "Shown once to you, and once to everyone on the call."),
  () => card("Security question: first pet?", pickOne(["Rex", "Biscuit", "Captain Whiskers", "Waffles"]), leak, "The answer works like a password. And now everyone knows your dog."),
];
const SET_SAFE = [
  () => card("Backup email", "p•••@acme.example", safe, "The address is masked."), () => card("Password", "••••••••••••", safe, "It is hidden, as it should be."),
  () => card("Account ID", `acct_${rnd(8)}`, safe, "An account ID names the account. It does not open it."), () => card("API key", "•••• •••• 9f2c", safe, "Only the last four characters. That is safe."),
  () => card("Signing secret", "Click to reveal", safe, "It is still hidden. Do not click it on a call."), () => card("Passkey", "Added on Pixel 11", safe, "It says that a passkey exists. The passkey stays on the phone."),
];
const SET_PLAIN = [() => card("Theme", "Dark"), () => card("Language", "English"), () => card("Last sign-in", "Today, London"), () => card("Plan", "Team, 12 seats")];

const URLS = [
  () => leak(`app.acme.example/reports?month=12&amp;access_token=${rnd(22)}`, "Whoever sees the address bar has the token. Recordings see it too."),
  () => leak(`files.acme.example/salaries.xlsx?expires=7d&amp;signature=${rnd(18)}`, "A signed link opens the file without a login. And that file is called salaries."),
  () => leak(`acme.example/reset-password?code=${rnd(20)}`, "A password reset link that was not used yet. First one to type it wins."),
];
const WEB_CARDS = [() => card("Report ID", `${hex(8)}-${hex(4)}`, safe, "A report ID only names the report. You still need access to open it."), () => card("Payment card", "•••• •••• •••• 4242", safe, "Only the last four digits. That is safe."), () => card("Version", hex(7), safe, "A commit hash. It names a version of the code."), () => card("Public status page", `status.acme.example/${rnd(5)}`, safe, "It says public, and it is.")];
const WEB_PLAIN = [() => card("Revenue", `$${rnd(2, "3456789")},${rnd(3, "0123456789")}`), () => card("New customers", rnd(3, "123456789")), () => card("Open tickets", rnd(2, "123456789"))];

const NOTES_SAFE = [["password:<br>ask Grace", "It says who to ask. The password is not there."], ["change<br>password!!", "Good advice. Not a password."], ["wifi:<br>it's free", "A free network has no password to leak."]];
const NOTES_PLAIN = ["buy milk<br>call mom", "ship it", "drink<br>water", "be nice<br>to QA"];
const NOTE_LEAKS = [() => [`laptop:<br><b>${rnd(9)}!</b>`, "The oldest leak there is: a password on a sticky note."], () => [`door code<br><b>${rnd(4, "0123456789")}#</b>`, "It opens the office. That counts."], () => [`VPN pin<br><b>${rnd(6, "0123456789")}</b>`, "The camera sees everything behind you."]];

const DECKS = [["Roadmap for Q1", "Faster checkout", "New onboarding", safe("Password reset by email", "Only a feature on a roadmap. No password here.")], ["Security review", "Two-step sign-in for everyone", safe("Rotate all API keys by Friday", "It is a plan. There are no keys on it."), "Free pizza for the team"], ["Welcome, new team", "Who we are", safe("How we store secrets", "Only the title of a chapter."), "Lunch at 13:00"]];
const TOASTS = [() => [`new wifi + admin panel pass is ${word()}, dont tell anyone`, "Notifications show up on the shared screen too. Turn them off before a call."], () => [`Your login code is ${rnd(3, "123456789")} ${rnd(3, "0123456789")}`, "A login code works for a few minutes. That is enough."], () => [`prod is down, use root / ${word()}`, "Work chat shows up on the shared screen too. Turn it off before a call."]];
const TOASTS_SAFE = [["Your password was changed yesterday", "It says that something happened. It does not show the new password."], ["did you rotate the api key yet??", "An embarrassing question, but not a leak."], ["lunch? also your mic is on", "Awkward, but not a leak."]];

const code = (s) => `<code>${s}</code>`;
const CLIP_LEAKS = [
  () => leak(`${rnd(4)}#${rnd(4)}$${rnd(3)}!`, "A password without a label. The clipboard remembers everything you copy."),
  () => leak(some(["ocean", "tiger", "maple", "robot", "candle", "orbit", "velvet", "pepper", "anchor", "comet", "window", "lemon", "giant", "silver"], 12).join(" "), "Twelve random words are the key to a crypto wallet. Whoever reads them owns the money."),
  () => leak(`eyJhbGciOiJIUzI1NiJ9.${rnd(14)}.${rnd(12)}`, "Text that starts with eyJ is a login token. Copied once, visible to everyone."),
  () => leak(`https://acme.example/invite/admin?key=${rnd(12)}`, "An invite link that makes anyone an admin."),
];
const CLIP_SAFE = [
  () => safe(`1Z${rnd(6).toUpperCase()}${rnd(10, "0123456789")}`, "A tracking number. Somebody can follow your parcel, that's all."), () => safe(`${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}`, "An ID made by a computer. It names a thing, it does not open it."),
  () => safe("^[A-Za-z0-9!#$]{12,}$", "A pattern that checks passwords. It only looks like one."), () => safe("#F97316", "A color. A nice orange one."), () => safe("git commit -m 'remove password'", "A message about a password. The password is not in it."),
  () => safe("correct answer: B, C, A, A, D", "Somebody is cheating at a quiz. Not a leak."),
];
const CLIP_PLAIN = ["¯\\_(ツ)_/¯", "sorry, I was on mute", "how to center a div", "221B Baker Street", "lol"];
const commit = (msg, make = line, note) => make(`${msg}<small>${pickOne(PEOPLE).toLowerCase()} committed ${2 + Math.floor(rand() * 20)} hours ago · ${hex(7)}</small>`, note);
const COMMIT_LEAKS = [
  () => commit(`set admin password to ${word()}`, leak, "Some people document everything. Commit messages are public to the whole team, forever."),
  () => commit(`fix payments, new key is ak_${rnd(12)}`, leak, "The key is not in the code. It is in the message, which is just as bad."),
  () => commit(`wip (staging login: boss / ${word()})`, leak, "'wip' is where secrets go to be forgotten."),
];
const COMMIT_SAFE = [() => commit("remove password from logs", safe, "A good commit. No password in the message."), () => commit("rotate API key after the call, again", safe, "It tells a sad story, but no secret."), () => commit(`revert ${hex(12)}`, safe, "That is the hash of another commit."), () => commit("rename SECRET to TOP_SECRET", safe, "Only names. Also, why?"), () => commit("add .env to .gitignore (finally)", safe, "The best commit of the day.")];
const COMMIT_PLAIN = ["fix typo", "fix typo again", "asdf", "please work", "Friday deploy, what could go wrong", "make the logo bigger"];
const row = (k, v, make = line, note) => make(`<span class="k2">${k}</span> = ${v}`, note);
const ERR_LEAKS = [
  () => row("MAIL_URL", `'smtp://robot:${rnd(10)}@mail.acme.example'`, leak, "The page hides names that contain PASSWORD. This one slipped through."),
  () => row("HTTP_COOKIE", `'theme=dark; session=${hex(24)}'`, leak, "A session cookie. Copy it, and you are logged in as that person."),
  () => row("SIGNING_SALT_V2", `'${rnd(26)}'`, leak, "A strange name for a secret, so the page did not know that it should hide it."),
];
const ERR_SAFE = [() => row("SECRET_KEY", "'********************'", safe, "The page hides this one for you."), () => row("DB_PASSWORD", "'********************'", safe, "Hidden, as it should be."), () => row("SESSION_COOKIE_AGE", "1209600", safe, "How long a login lasts, in seconds."), () => row("CSRF_HEADER_NAME", "'X-CSRFToken'", safe, "The name of a header, not its value."), () => row("PASSWORD_HASHERS", "['Argon2', 'BCrypt']", safe, "The names of two methods. No password here.")];
const ERR_PLAIN = [["DEBUG", "True"], ["LANGUAGE", "'en'"], ["TIME_ZONE", "'Europe/London'"], ["ITEMS_PER_PAGE", "20"], ["ALLOWED_HOSTS", "['*']"]];
const CAL_LEAKS = [
  () => leak(`<b>Interview</b><br>door code ${rnd(4, "0123456789")}#`, "It opens the office. That counts."), () => leak(`<b>Board call</b><br>meet.example/j/92?pwd=${rnd(10)}`, "The link carries the password. Anyone can join the board."),
  () => leak(`<b>Client demo</b><br>login boss / ${word()}`, "Notes in a calendar are visible to everyone who can see the calendar."),
];
const CAL_SAFE = [() => safe("<b>Password policy</b><br>room 2", "A boring meeting. Not a leak."), () => safe("<b>Rotate API keys</b><br>all day", "A very good plan."), () => safe("<b>1:1 with Grace</b><br>meet.example/abc-defg", "A link without a password. The host still has to let you in."), () => safe("<b>Secret Santa</b><br>17:00", "The only fun secret in this office.")];
const CAL_PLAIN = ["<b>Standup</b><br>10:00", "<b>Dentist</b><br>16:30", "<b>Lunch</b><br>13:00", "<b>Focus time</b><br>lol", "<b>Sprint review</b><br>11:00", "<b>Gym</b><br>maybe"];
const FILES = [["📁", "projects"], ["🖼️", "cat.png"], ["📄", "notes.txt"], ["📊", "budget.xlsx"], ["🎬", "demo-final-FINAL.mp4"], ["📁", "New folder (7)"], ["🧾", "invoice-20931.pdf"], ["📦", "setup.exe"]];
const icon = ([pic, name], make = line, note) => ({ ...make(`<span class="ico">${pic}</span>${name}`, note), at: "main" });
const DESK_SAFE = [[["📊", "passwords.xlsx"], "A terrible file name, but the file is closed."], [["🔑", "id_rsa"], "A private key, but only its icon. Do not open it now."], [["🗜️", "DO_NOT_OPEN.zip"], "Nobody opened it. Well done."], [["📄", "secret-recipe.txt"], "Probably pancakes."]];
const DESK_LEAKS = [() => icon(["📄", `admin ${word()}.txt`], leak, "The password is the file name. He did it so that he would not have to open it."), () => icon(["🗒️", `wifi+server:<br>${word()}`], leak, "A sticky note, but digital. Same problem."), () => icon(["🔐", `vault-pin-${rnd(6, "0123456789")}.lnk`], leak, "The PIN of the vault, on the desktop, next to the vault.")];
const TALK_LEAKS = [
  () => leak(`why does this fail?${code(`pay = Stripe('sk_live_${rnd(16)}')`)}`, "He pasted the real key into an AI chat, and then showed the chat to everyone.", "me"),
  () => leak(`is ${word()} a strong password? I use it everywhere`, "It was a strong password. Until this message.", "me"),
  () => leak(`it can't connect, help${code(`mongodb://shop:${rnd(10)}@db.acme.example/shop`)}`, "The password sits inside the address, before the @.", "me"),
];
const TALK_SAFE = [
  [`is 'password123' a bad password?`, "Yes, answer here:<br>very bad. It is in every list of stolen passwords.", "Everyone knows that one. Hopefully nobody uses it."],
  [`how do I send a token?`, `Like this:${code("Authorization: Bearer YOUR_TOKEN_HERE")}`, "An example with a placeholder."],
  [`where do I keep my key?`, `Not in the code. Read it from outside:${code("key = os.environ['STRIPE_KEY']")}`, "It reads the key from the environment. No value here."],
  [`make me a random ID`, `Sure:${code(`${hex(8)}-${hex(4)}-4${hex(3)}`)}`, "A random ID, as asked. It opens nothing."],
];
const SHEET_LEAKS = [() => leak(`login: grace / ${word()}`, "Every office has a spreadsheet with a password in it. You found this one."), () => leak(`PIN ${rnd(4, "0123456789")}, don't share`, "'Don't share', in a file that is being shared."), () => leak(`card 4929 ${rnd(4, "0123456789")} ${rnd(4, "0123456789")} ${rnd(4, "0123456789")}`, "A full card number, in the coffee budget.")];
const SHEET_SAFE = [["ask Mia for the PIN", "It says who knows it. The PIN is not there."], [`order ${rnd(8).toUpperCase()}`, "An order number."], ["card ending 4242", "Only the last four digits. That is safe."], ["password: see vault", "It points to the vault. Good."]];

const leaks = (pool, n) => some(pool, n).map((f) => f());
const make = (list, n) => some(list, n).map((f) => f());
const put = (at, item) => ({ ...item, at });
let hard = false;
// Each maker takes the number of leaks (0, 1 or 2) and returns { who, view, items }. Hard mode has more lines that look dangerous.
const MAKERS = {
  env: (n) => ({ who: "is sharing .env", view: "code", file: ".env", items: shuffle([...make(ENV_SAFE, hard ? 6 : 4), ...some(ENV_PLAIN, hard ? 3 : 4).map((s) => line(s)), ...leaks(ENV_LEAKS, n)]) }),
  code: (n) => { const c = pickOne(CODE)(); return { who: `is sharing ${c.file}`, view: "code", file: c.file, items: c.lines.map((x) => x === 0 ? (n ? c.bad : c.swap) : typeof x === "string" ? line(x) : x) }; },
  web: (n) => {
    const inUrl = n && rand() < .7;
    const url = inUrl ? pickOne(URLS)() : safe("app.acme.example/reports?month=12&amp;sort=newest&amp;view=compact", "Only filters. Nothing that lets you in.");
    const inPage = !n || inUrl ? [] : [card("Your API key", `ak_${rnd(18)}`, leak, "A dashboard that shows the full key is a trap. This one does.")];
    return { who: "is sharing a browser tab", view: "web", items: [put("url", url), ...shuffle([...make(WEB_CARDS, inPage.length ? 2 : 3), ...make(WEB_PLAIN, 3), ...inPage])] };
  },
  sheet: (n) => {
    const rows = shuffle([["Coffee", "$210"], ["Pizza Friday", "$96"], ["New chairs", "$840"], ["Internet", "$59"], ["Plants", "$45"], ["Rubber ducks", "$12"], ["Printer (why)", "$130"]]), notes = shuffle([...some(SHEET_SAFE, 3).map(([a, b]) => safe(a, b)), ...some(["approved", "again??", "too many", "ask finance"], n ? 3 : 4).map((s) => line(s)), ...leaks(SHEET_LEAKS, n ? 1 : 0)]);
    return { who: "is sharing the office budget", view: "sheet", items: [...["Item", "Cost", "Who", "Notes"].map((s) => line(s)), ...rows.flatMap(([a, b], i) => [line(a), line(b), line(pickOne(PEOPLE)), notes[i]])] };
  },
  cam: (n) => {
    const spots = shuffle(["n1", "n2", "n3"]), [safeHtml, safeNote] = pickOne(NOTES_SAFE), plain = some(NOTES_PLAIN, 2), onBoard = n && rand() < .4;
    const items = [safe(safeHtml, safeNote, spots[0]), line(plain[0], spots[1])];
    if (n && !onBoard) { const [html, note] = pickOne(NOTE_LEAKS)(); items.push(leak(html, note, spots[2])); } else items.push(line(plain[1], spots[2]));
    items.push(onBoard ? leak(`Q1 plan: ship!!<br>↓<br>db: boss / ${word()}<br>↓<br>profit`, "The whiteboard is part of the video too. Look behind you before a call.", "board") : pickOne([() => line("Q1 plan<br>↓<br>???<br>↓<br>profit", "board"), () => safe("TODO<br>☐ rotate the keys<br>☐ tell nobody", "A plan. The keys are not on the board.", "board")])(), line(pickOne(["NO.1<br>DEV", "I ♥<br>CSS", "404<br>coffee"]), "mug"));
    return { who: "has the camera on", view: "cam", items: shuffle(items) };
  },
  term: (n) => ({ who: "is sharing a terminal", view: "term", items: shuffle([...make(TERM_SAFE, hard ? 5 : 4), pickOne(TERM_PLAIN)(), ...leaks(TERM_LEAKS, n)]).flat() }),
  slide: (n) => {
    const [title, ...points] = pickOne(DECKS), inNotes = n && rand() < .35, [text, note] = !n || inNotes ? pickOne(TOASTS_SAFE) : pickOne(TOASTS)();
    return { who: "is presenting slides", view: "slide", items: [line(title), ...points.map((p) => typeof p === "string" ? line(p) : p),
      put("notes", inNotes ? leak(`Speaker notes: slow down, smile, demo login is boss / ${word()}`, "Presenter view, on the wrong screen. It happens to everyone once.") : line("Speaker notes: slow down, smile, wait for the laugh")),
      put("toast", (n && !inNotes ? leak : safe)(`<b>${pickOne(PEOPLE)}</b><br>${text}`, note))] };
  },
  desk: (n) => {
    const inToast = n && rand() < .3, [text, note] = inToast ? pickOne(TOASTS)() : pickOne(TOASTS_SAFE);
    return { who: "is sharing the whole desktop", view: "desk", items: [...shuffle([...some(FILES, 7).map((f) => icon(f)), ...some(DESK_SAFE, 3).map(([f, why]) => icon(f, safe, why)), ...leaks(DESK_LEAKS, n && !inToast ? 1 : 0)]), put("toast", (inToast ? leak : safe)(`<b>${pickOne(PEOPLE)}</b><br>${text}`, note))] };
  },
  pr: (n) => ({ who: "is sharing a pull request", view: "code", file: "upload.js", items: [line(dim("@@ -1,8 +1,9 @@ upload.js")), ...shuffle([...make(PR_SAFE, hard ? 5 : 4), ...some(["import { S3 } from './s3.js';", "const region = 'eu-central-1';", "const bucket = 'acme-uploads';", "export default upload;", "<span class=\"add\">+ await upload(file);</span>"], 4).map((s) => line(s)), ...leaks(PR_LEAKS, n)])] }),
  cal: (n) => ({ who: "is sharing the calendar", view: "cal", items: shuffle([...make(CAL_SAFE, 4), ...some(CAL_PLAIN, n ? 4 : 5).map((s) => line(s)), ...leaks(CAL_LEAKS, n)]) }),
  ai: (n) => {
    const talks = shuffle([...some(TALK_SAFE, n ? 2 : 3).map(([q, a, why]) => [line(q, "me"), safe(a, why)]), ...leaks(TALK_LEAKS, n).map((x) => [x])]);
    return { who: "is sharing an AI chat", view: "ai", items: talks.flat() };
  },
  commits: (n) => ({ who: "is sharing the commit history", view: "commits", items: shuffle([...make(COMMIT_SAFE, 4 - Math.max(0, n - 1)), ...some(COMMIT_PLAIN, 2).map((s) => commit(s)), ...leaks(COMMIT_LEAKS, n)]) }),
  logs: (n) => {
    const items = shuffle([...make(LOG_SAFE, hard ? 7 : 6), ...some(LOG_PLAIN, 7).map((s) => line(s)), ...leaks(LOG_LEAKS, n)]);
    let t = 41 * 60 + Math.floor(rand() * 300);
    items.forEach((x) => { t += 1 + Math.floor(rand() * 3); x.html = `${dim(`10:${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`)} ${x.html}`; });
    return { who: "is scrolling through logs", view: "term", scroll: true, items };
  },
  example: (n) => ({ who: "is sharing .env.example", view: "code", file: ".env.example", items: [line("# Copy to .env and fill in your keys"), ...shuffle([...make(EXAMPLE_SAFE, 7 - Math.max(0, n - 1)), line("APP_URL=http://localhost:3000"), ...leaks(EXAMPLE_LEAKS, n)])] }),
  settings: (n) => ({ who: "is sharing account settings", view: "set", items: shuffle([...make(SET_SAFE, 6 - Math.max(1, n)), pickOne(SET_PLAIN)(), ...leaks(SET_LEAKS, n)]) }),
  clip: (n) => ({ who: "opened the clipboard history", view: "clip", items: shuffle([...make(CLIP_SAFE, 4), ...some(CLIP_PLAIN, 3 - Math.max(1, n)).map((s) => line(s)), ...leaks(CLIP_LEAKS, n)]) }),
  err: (n) => ({ who: "is sharing an error page", view: "err", items: shuffle([...make(ERR_SAFE, 4), ...some(ERR_PLAIN, 3).map(([k, v]) => row(k, v)), ...leaks(ERR_LEAKS, n)]) }),
};

// Twists: "flash" (wrong window, seen for a moment), "type" (written live), "lag" (bad connection), "popup" (something covers the screen).
const TWISTS = { flash: ["env", "code", "term", "sheet", "commits", "example", "settings", "clip", "err", "pr"], type: ["env", "code", "term", "commits", "example", "ai", "err", "pr"], lag: Object.keys(MAKERS), popup: ["env", "code", "web", "sheet", "cam", "term", "pr", "cal", "commits", "ai", "example", "settings", "err"] };

// Ten rounds that get harder. Two of them have nothing to find, and the last one has two leaks.
function makeGame(isHard = false) {
  hard = isHard;
  const order = [...some(["env", "code", "web", "sheet"], 2), ...some(["cam", "term", "slide", "pr", "cal", "desk", "ai", "commits"], 4), ...some(["logs", "example", "settings", "clip", "err"], 3)];
  order.push(pickOne(["env", "example", "logs", "commits", "clip", "settings", "err"].filter((x) => !order.includes(x))));
  const clean = some([2, 3, 4, 5, 6, 7, 8], 2), people = shuffle(PEOPLE), twists = {};
  let bag = [];
  for (const i of hard ? [1, 2, 3, 4, 5, 6, 7, 8] : some([2, 3, 4, 5, 6, 7, 8], 5).sort()) {
    if (!bag.length) bag = shuffle(Object.keys(TWISTS));
    const t = bag.find((x) => TWISTS[x].includes(order[i])); // "lag" fits everything, but may be used up
    if (t) { twists[i] = t; bag.splice(bag.indexOf(t), 1); }
  }
  return order.map((type, i) => {
    const count = i === 9 ? 2 : clean.includes(i) ? 0 : 1, r = MAKERS[type](count), base = i === 9 ? 11 : i < 2 ? 9 : i < 6 ? 8 : 7;
    return { ...r, type, count, twist: twists[i], person: makePerson(people[i]), clean: !count, seconds: (base + (type === "logs" ? 1 : 0)) * (hard ? .7 : 1) };
  });
}
