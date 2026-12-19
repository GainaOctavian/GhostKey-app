# Security Policy

GhostKey is an air-gapped security utility designed to protect developer credentials locally with zero network surface.

## Verifying Official Binaries
- Download binaries exclusively from [GitHub Releases](https://github.com/GainaOctavian/GhostKey-app/releases).
- Always verify the archive against the published `SHA256SUMS.txt`.
- Confirm zero network libraries are linked (`dumpbin /imports ghostkey.exe | findstr /i "ws2 winhttp wininet"` on Windows; `otool -L` on macOS; `ldd` on Linux).

## Reporting a Vulnerability
If you discover a secret-detection bypass, clipboard leak edge case, screen-capture cloak issue, or companion extension vulnerability:

1. **Do not** post live exploits or private credentials in public issues.
2. Open a private report via GitHub Security Advisories on this repository (or contact APM Labs via https://github.com/GainaOctavian/apm-labs-legal/issues with a non-sensitive summary to arrange an encrypted channel).
3. Include your OS version, GhostKey version, IDE version (if applicable), and minimal synthetic reproduction steps (using dummy tokens like `sk_live_TEST...`).

We acknowledge reports within 48 hours and ship fixes promptly with credit (if desired).
