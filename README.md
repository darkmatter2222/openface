# OpenFace PR #37 review evidence

Source commit: `dd2332d34a64cd0a78aedf920e2ed2a843efbf64`.
Tested Git tree: `070be179687d376194778205fc57fdc8a1383f66`.
Rebased on upstream main `89aad4c3e823541e750a0a5831320ae7bcce290e`.

This evidence-only branch belongs to the contributor fork. It is not part of PR #37's merge changes. The PR includes only two screenshots (333,538 bytes total), no simulated preview and no screenshot-generation requirement.

## Screenshots

Screenshots render the actual read-only dashboard assets. Populated views use synthetic telemetry. `root-status.png` and `empty.png` use the real Go MetricsHandler with an empty temporary DryRun daemon. No real seeding, downloads, public throughput measurements, or production hardware are represented. `mobile.png` is Chromium viewport emulation, not a physical handset.

## Results

- `go vet ./...`: PASS.
- `CGO_ENABLED=0 go build ./cmd/openface ./cmd/openface-api ./cmd/openface-seeder`: PASS.
- Final `go test -race -count=1 -json ./pkg/seeder`: 105 tests/subtests PASS.
- Browser checks: 100 PASS. See `browser-report.json` for the full checklist.
- Canonical packing verification: all 6 vectors PASS.
- Python unittest suite: 33 PASS.
- i18n: 18 locales × 741 keys and 704 documentation links PASS.
- JavaScript syntax and Git whitespace checks: PASS.
- Full race suite: NOT clean. Initial run completed 24 of 27 packages successfully; 1,176 test/subtest pass events, 7 failure events (including two failing parent tests), one intentional live-DHT skip, and one interrupted test. The five distinct DNS/tracker failure cases reproduce on unchanged main; see `test-summary.json` for exact names and messages.
- The initial parallel run killed the >512 MiB decompression test. Re-running all snapshotcache tests alone with `GOMEMLIMIT=768MiB` completed it successfully: 17 pass, only the already reproduced DNS failover test fails.

Injected proxy environment affects the DNS and UDP tests. The proxy controls were left intact, and no assertions or security checks were relaxed. Full upstream CI in its normal environment remains required. No macOS/Windows runtime, physical handset, production load, real peer transfer, or live DHT acceptance is claimed.

## Reproduction

Use Go 1.27.4 and the source commit above. Browser tooling is optional review evidence and is not a project contribution requirement.

```bash
# From the source checkout, using paths to this evidence directory:
go build -o /path/to/evidence/metrics-server /path/to/evidence/serve.go
CHROMIUM_BIN=/path/to/chrome-headless-shell python3 /path/to/evidence/browser-tests.py
CHROMIUM_BIN=/path/to/chrome-headless-shell python3 /path/to/evidence/capture.py
```

Install Python Playwright if needed. The browser tests start their own loopback-only DryRun HTTP handler, then intercept only JSON API responses for populated UI tests. Assets and CSP come from the real Go server. The standalone capture script intercepts assets with the same CSP and fixed fixtures for deterministic gallery images. No browser CSP bypass is enabled.
