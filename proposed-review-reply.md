Thanks for the detailed review, @openface-ops. All three cleanups are pushed in `dd2332d`:

1. Restored the five-second meta refresh and **Live · 5s** pill on `/`. Added **Interactive Dashboard** to both the top navigation and footer. Regression tests verify these independently of the polling-only interactive page.
2. Removed `docs/previews/seeder.html`, `scripts/seeder-screenshots.py` and the CONTRIBUTING screenshot mandate. The merge diff now includes exactly **two screenshots, 333,538 bytes combined**, and a text-first guide. The broader gallery is isolated on an evidence branch in my fork, not in this PR's merge diff.
3. Rebased onto main `89aad4c`, preserving the archive sync and impact badge updates as well as subsequent main changes. The PR is a single commit and GitHub reports it mergeable.

### Test checklist

- [x] Go vet across all packages.
- [x] Static builds of all three commands.
- [x] Seeder race tests: **105 tests/subtests passed**.
- [x] Root auto-refresh, live pill and both dashboard links.
- [x] Existing zero-JS root, JSON, Prometheus and badge routes.
- [x] Interactive GET/HEAD behavior; POST/PUT/DELETE rejection.
- [x] Host, Origin and cross-site request boundaries on all four interactive routes.
- [x] Strict dashboard CSP, no-store responses and embedded assets.
- [x] Shared cache under 12 concurrent readers, expiry after five seconds and portable system counters.
- [x] Assigned-file inventory, completion counts and truncation regression.
- [x] Canonical packing: six vectors.
- [x] Python: 33 tests.
- [x] i18n: 18 locales × 741 keys and 704 documentation links.
- [x] JavaScript syntax and Git whitespace checks.
- [x] **100 browser checks** below; no JavaScript exceptions.
- [ ] Full race suite entirely green in this environment: **not claimed**.
- [ ] Upstream CI finished successfully: [run 51063680095](https://github.com/openface-ai/openface/actions/runs/51063680095) currently reports `action_required`.

**Full-suite findings:** 24/27 packages passed in the initial run. Five distinct DNS/tracker failure cases (seven failure events including their parent tests) reproduce on unchanged main `89aad4c`. The environment injects proxy settings, affecting DNS fallback and local UDP tracker behavior. The >512 MiB decompression test was killed in the initial parallel run; an isolated race run with `GOMEMLIMIT=768MiB` completed it successfully (17 snapshotcache tests passed; only the reproduced DNS failure remained). No proxy controls, assertions or security checks were relaxed.

[Exact failures, counts and baseline comparison](https://github.com/darkmatter2222/openface/blob/2cb31d57f588f47e72ceb1030ec8c6148ba336be/test-summary.json) · [Reproduction instructions](https://github.com/darkmatter2222/openface/blob/2cb31d57f588f47e72ceb1030ec8c6148ba336be/README.md)

<details>
<summary>Full 100-item browser checklist (all passed)</summary>

- [x] Root meta refresh is five seconds
- [x] Root live pill retained
- [x] Root navigation and footer link to interactive dashboard
- [x] Root remains zero JavaScript
- [x] Root preserves badge and telemetry endpoints
- [x] Real embedded dashboard loads from metrics handler
- [x] Interactive document has no meta refresh
- [x] All seven tabs tolerate an empty real daemon
- [x] Real impact badge renders
- [x] Overview uses API transfer counters
- [x] Bandwidth 1 minute range
- [x] Bandwidth 5 minute range
- [x] Bandwidth 15 minute range
- [x] Pause suppresses polling and preserves view
- [x] Resume requests fresh data
- [x] Automatic polling runs every five seconds
- [x] Speed unit conversion
- [x] Compact table preference
- [x] Display preferences survive reload
- [x] Keyboard-accessible module reordering
- [x] Module hiding
- [x] Hidden module restoration
- [x] Reset display preferences
- [x] History chart Area
- [x] History chart Line
- [x] History chart Bars
- [x] History chart Heatmap
- [x] History chart Histogram
- [x] History chart Cumulative
- [x] History metric Daily uploads
- [x] History metric Daily downloads
- [x] History metric Upload rate
- [x] History metric Download rate
- [x] History metric Connections
- [x] History metric RSS
- [x] History metric Go heap
- [x] History metric Goroutines
- [x] History metric CPU %
- [x] History metric Read IOPS
- [x] History metric Write IOPS
- [x] History window 7
- [x] History window 14
- [x] History window 30
- [x] History window 90
- [x] History window 365
- [x] History CSV contains raw values
- [x] File inventory matches fixture
- [x] Partial filter excludes completed files
- [x] Combined filters
- [x] Search empty state
- [x] Ascending numeric sort
- [x] Descending numeric sort
- [x] Pivot file totals reconcile
- [x] Pivot axes swap
- [x] Pivot CSV export
- [x] Comparison capped at six files
- [x] Comparison records common sample window
- [x] Series CSV export
- [x] Clear comparison
- [x] Inventory pagination limits DOM to 100 files
- [x] Next page
- [x] Previous page
- [x] Truncation warning visible
- [x] HTML in file paths is escaped
- [x] CSV exports all loaded filtered rows, not just current page
- [x] CSV formula-like filename neutralized
- [x] Archive filter Endangered
- [x] Archive filter Rescued
- [x] Archive filter Tier 0
- [x] Archive filter Full
- [x] Archive filter Slices
- [x] Archive filter All
- [x] Network torrent and tracker tables
- [x] Impact includes preservation totals
- [x] Milestones displayed
- [x] Failed requests retain last good display
- [x] Polling recovers after failure
- [x] Overview layout at 390px has no page overflow
- [x] History layout at 390px has no page overflow
- [x] Files layout at 390px has no page overflow
- [x] Archives layout at 390px has no page overflow
- [x] Network layout at 390px has no page overflow
- [x] Impact layout at 390px has no page overflow
- [x] Badges layout at 390px has no page overflow
- [x] Overview layout at 768px has no page overflow
- [x] History layout at 768px has no page overflow
- [x] Files layout at 768px has no page overflow
- [x] Archives layout at 768px has no page overflow
- [x] Network layout at 768px has no page overflow
- [x] Impact layout at 768px has no page overflow
- [x] Badges layout at 768px has no page overflow
- [x] Overview layout at 1440px has no page overflow
- [x] History layout at 1440px has no page overflow
- [x] Files layout at 1440px has no page overflow
- [x] Archives layout at 1440px has no page overflow
- [x] Network layout at 1440px has no page overflow
- [x] Impact layout at 1440px has no page overflow
- [x] Badges layout at 1440px has no page overflow
- [x] All dashboard API requests are read-only GET
- [x] No browser JavaScript exceptions

</details>

The populated screenshots use deterministic synthetic telemetry with actual dashboard assets. Empty/root views use the real Go handler and a temporary DryRun node. Mobile views are viewport emulation; real transfers, production load, physical handsets and non-Linux runtime behavior remain outside this run's coverage.