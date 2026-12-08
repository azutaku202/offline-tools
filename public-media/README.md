# OFFLINE public approved-media service

This service deliberately does NOT extract YouTube streams. It provides a URL-to-file mapping only for original MP4s with verified permission to distribute them. A YouTube ID is an index, not a source to fetch. Do not add personal, private, third-party copyrighted or unlicensed media to the catalog. Use YouTube Studio or Google Takeout to export your own videos; any redistribution must also be authorized.

## Free external deployment

Use an actual external OCI Always Free Linux VM if available, not a personal computer. A cloud account, a DNS hostname and a working HTTPS certificate are still required; the free VM may be unavailable or reclaimed. Do not upgrade to a paid plan or enable charged resources to bypass limits. Verify current provider quotas and costs before deployment. No cloud account or server is provisioned by this repository.

1. Install Docker Engine and Compose on the dedicated VM. Obtain a valid DNS hostname pointed at its public address. Open 80/443 only for this service; do not publish 8080. Secure administrative SSH separately.
2. Copy this directory. Create media/ and state/. In media/ create catalog.json containing [] initially. For each approved video add its actual MP4 as VIDEO_ID.mp4 and a catalog entry: {"id":"abcdefghijk","title":"Title","approved":true,"rightsRecord":"Operator's permission record reference","sha256":"64 lowercase hex characters of the file SHA-256"}.
3. Initialize state/budget.json **once**, using the current UTC month as {"month":"YYYY-MM","bytes":0}. Use chown -R 10001:10001 state and chmod 700 state; make catalog and files readable by the service user. Never reset the ledger to evade quota. Keep media immutable during serving; stop before updates.
4. Set OFFLINE_PUBLIC_HOST in a local .env file (hostname only). Run docker compose up -d --build. Verify HTTPS /v1/health and test approved/unknown IDs from the OFFLINE origin. Verify Docker network isolation and provider quota controls.
5. Configure the OFFLINE client endpoint to the tested HTTPS origin. Release only after browser, quota, threat-model and regression tests. Do not publish an unverified service URL.

Limits: 64 MiB per file, 1 GiB total catalog, 100 files, 2 concurrent transfers, 90 requests/minute globally, 10 GiB per UTC month (full file size charged before each transfer; interrupted transfers not refunded). The persisted aggregate quota ledger contains no personal data. Single server instance only; after a crash the lock must be inspected and cleared manually by the operator only when no server is running. Do not deploy multiple replicas or share the ledger over an unreliable filesystem. A request flood can exhaust the global quota; no anonymous public service guarantees availability. The application does not record IPs, URLs or account data, and containers disable request logging. TLS terminator/hosting provider can still see connection metadata; this is not perfect anonymity. Public approved media are public, not private-user storage. No arbitrary outbound network calls or download executables. No cookies, user accounts or request history. No temporary user files are created.

Test: node --test server-test.cjs (Linux; fixture is synthetic bytes, not a playable MP4). These tests do not replace real iPhone or external network tests. The media mount must be Linux with O_NOFOLLOW support.
