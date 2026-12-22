## Summary

Adds a local, read-only `/dashboard` with seven views: Overview, History, Files, Archives, Network, Impact and Badges. It includes browser-local layout/preferences, sortable/filterable inventories, pivot heatmaps, up-to-six-file completion comparisons, and CSV exports. Assets are embedded; no frontend build or external service is required.

`/api/dashboard` supplies a five-second cached inventory capped at 5,000 assigned non-padding files, daily history and available system counters. It exposes no host paths or peer addresses.

## Maintainer requests addressed

- [x] Preserve `/` as the zero-JavaScript page with `<meta http-equiv="refresh" content="5">` and the **Live · 5s** pill.
- [x] Add **Interactive Dashboard** links to both the top navigation and footer alongside the existing telemetry/badge endpoints.
- [x] Remove the simulated HTML preview, screenshot script and CONTRIBUTING screenshot mandate.
- [x] Keep exactly two compact screenshots: **333,538 bytes total**. Guide is text-first.
- [x] Rebase onto `89aad4c`, including #38, #40 and subsequent main changes. One commit, 16 changed files.

## Verification

Tested tree: `070be179687d376194778205fc57fdc8a1383f66`  
Head: `dd2332d34a64cd0a78aedf920e2ed2a843efbf64`

- [x] `go vet ./...`
- [x] `CGO_ENABLED=0 go build ./cmd/openface ./cmd/openface-api ./cmd/openface-seeder`
- [x] Final seeder race tests: **105 tests/subtests passed**, including cache expiry/concurrency and request-boundary regressions.
- [x] **100 browser checks passed** against the real metrics handler/assets, with synthetic API fixtures for populated views.
- [x] Canonical packing: **6 vectors passed**.
- [x] Python: **33 tests passed**.
- [x] i18n: **18 locales × 741 keys; 704 documentation links passed**.
- [x] JavaScript syntax and Git whitespace checks.
- [x] README, setup and dashboard guide updated; no real operator credentials or usage history in screenshots.
- [ ] Entire `go test -race -count=1 ./...` clean: **not claimed**. DNS failover and UDP tracker failures reproduce on unchanged main in this proxy-injected environment. The initial large snapshotcache test was killed; an isolated race run with `GOMEMLIMIT=768MiB` passed that test and all other snapshotcache tests except the same DNS failure.
- [ ] Upstream CI: [run 51063680095](https://github.com/openface-ai/openface/actions/runs/51063680095) reports `action_required`; maintainer action is pending.

[Detailed test evidence and reproduction instructions](https://github.com/darkmatter2222/openface/blob/2cb31d57f588f47e72ceb1030ec8c6148ba336be/README.md) · [100-item browser checklist](https://github.com/darkmatter2222/openface/blob/2cb31d57f588f47e72ceb1030ec8c6148ba336be/browser-report.json). Full screenshot walkthrough is in the PR comments, hosted separately in the contributor fork's evidence branch, **outside this PR's merge diff**.

## Screenshots

Synthetic telemetry rendered by the actual read-only dashboard assets.

![Overview](https://raw.githubusercontent.com/darkmatter2222/openface/dd2332d34a64cd0a78aedf920e2ed2a843efbf64/docs/images/seeder/overview.png)

![File inventory](https://raw.githubusercontent.com/darkmatter2222/openface/dd2332d34a64cd0a78aedf920e2ed2a843efbf64/docs/images/seeder/files.png)

## Limits

Browser tests use Chromium and emulated 390/768/1440 px viewports. No physical-device, macOS/Windows runtime, real peer-transfer, production load or live DHT acceptance is claimed. The metrics listener remains private and unauthenticated by design; see the operator guide.