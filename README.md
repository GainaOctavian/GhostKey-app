# GhostKey by APM Labs

**Never rotate a production API key after a recorded call again.**

GhostKey is a lightweight, 100% offline native Rust desktop utility (Windows, macOS, Linux) that hides live API keys inside your IDE while you share your screen, auto-masks secrets pasted into Slack, Discord, Claude, or ChatGPT, and keeps detected secrets strictly in volatile RAM.

- **Website & Downloads:** https://ghostkey.apmlabs.dev/
- **Latest Release & Checksums:** https://github.com/GainaOctavian/GhostKey-app/releases/latest
- **Privacy Notice:** https://legal.apmlabs.dev/ghostkey/privacy.html
- **Terms of Use:** https://legal.apmlabs.dev/ghostkey/terms.html
- **VirusTotal (Windows x64 v0.2.0):** [0 / 66 clean](https://www.virustotal.com/gui/file/fc6b3cb19b8f777e161930c2b2b7a8c734d5a44fc4a8c5bfe4b49b1873545bff)

---

## Key Features
- **On-Air Live IDE File Shield:** Auto-detects Zoom, Meet, Teams, Discord & OBS. Hides live secret values inline inside **VS Code, Cursor, Windsurf, VSCodium, JetBrains IDEs (IntelliJ, PyCharm, WebStorm, RustRover, Rider, GoLand, CLion, Android Studio), Visual Studio (2019/2022/2026), and Neovim** with **0 bytes modified on disk**. Companions install in 1 click directly from GhostKey Settings.
- **Native On-Air FOIA Veil & Capture Cloak:** Excludes GhostKey's own window from OS capture (`WDA_EXCLUDEFROMCAPTURE`), places a local FOIA veil over sensitive `.env` / API-key windows in browsers and non-IDE apps, and hard-blocks `Ctrl+Alt+V` raw restore while live.
- **AI Round-Trip Redaction:** Passes raw keys straight through on `localhost` / dev tabs, auto-masks into `{{STRIPE_KEY_1}}` in AI chats & messaging apps, and restores original values locally in your editor via `Ctrl+Alt+V` (clipboard auto re-masks 450ms later).
- **Verifiably Local-Only:** Zero networking crates, zero network DLLs, zero open ports, zero secrets written to disk. RAM vault auto-zeroizes on TTL expiry, screen lock/sleep, panic wipe, or exit.

---

## Verify Zero Network DLLs Yourself

Every release ships with `SHA256SUMS.txt`. You can inspect the compiled binary independently:

# macOS / Linux — confirm zero open sockets on the running process
lsof -nP -i -a -p $(pgrep ghostkey)
```powershell
# 1. Verify SHA-256 checksum against SHA256SUMS.txt
Get-FileHash -Algorithm SHA256 ghostkey-windows-x64.zip

# 2. Confirm zero Windows networking DLL imports (ws2_32.dll / winhttp.dll / wininet.dll)
dumpbin /imports ghostkey.exe | findstr /i "ws2 winhttp wininet"
# macOS / Linux — confirm zero open sockets on the running process
lsof -nP -i -a -p $(pgrep ghostkey)
```

---

## Pricing
- **14-Day Free Pro Trial** (offline, no account required)
- **Free Shield Forever** after the trial (detection + `Ctrl+Shift+V` redacted paste)
- **$15 One-Time Personal Pro** / **$49 Team Pack (5 seats)** — offline Ed25519 license, no subscription

---

## Support & Bug Reports
Email **support@apmlabs.dev** or open an issue in this repository's **Issues** tab. For security disclosures, see [SECURITY.md](./SECURITY.md).
