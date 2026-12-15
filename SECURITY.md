# Security

Protect this diary by controlling access to your device and browser profile. Local IndexedDB is readable to sufficiently privileged browser or device software. Offline caching, archive encryption and local storage are separate controls. A malicious extension, compromised origin or device can undermine the app's boundaries.

CareerDiary derives a nonextractable AES-256-GCM key with PBKDF2-HMAC-SHA-256 at 600,000 iterations. Each export uses a random 16-byte salt, random 12-byte IV and a 128-bit authentication tag. The versioned header is authenticated as additional data. The app keeps passwords and keys out of persistent application storage and clears temporary byte buffers on a best-effort basis. A forgotten password cannot be recovered. File size and existence remain visible.

Restore checks format and limits before key derivation, authenticates before parsing content, validates shapes and relationships, previews conflicts, and rechecks the workspace inside a write transaction. The transaction aborts on failure. Evidence identifiers cannot be moved to new owners on restore. App text is rendered without interpreting diary input as HTML. Printable exports escape text, and evidence navigation is restricted to HTTP(S) without credentials. Configured static-host responses restrict scripts, workers and network connections to the same origin. See [Review findings](docs/review/security-and-privacy.md) and [archive format and limits](docs/build/data-ownership.md).

## Report a vulnerability

Use the repository's private vulnerability reporting feature if it is available. Otherwise ask the maintainer for a private channel; do not post sensitive details or diary data in a public issue. Include the affected commit, environment, expected/actual result and steps with a fictional fixture. A dedicated reporting address and response SLA have not been established. Testing is limited to systems you own or have permission to review.
