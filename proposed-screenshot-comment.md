## Feature walkthrough

These **16 screenshots** show the actual read-only dashboard. Populated screens use **synthetic telemetry**; root/empty screens use a real temporary DryRun metrics handler. They do not represent production throughput or real peer transfers. Mobile is viewport emulation.

The complete gallery is stored only on [the contributor fork's evidence branch](https://github.com/darkmatter2222/openface/tree/evidence/pr-37-2026-12-22). **Only two compact screenshots are part of this PR's merge diff.**

<details>
<summary>Existing status page</summary>

Real empty DryRun node: five-second refresh, Live pill, dashboard links and badge endpoint.

![Existing status page](https://raw.githubusercontent.com/darkmatter2222/openface/2cb31d57f588f47e72ceb1030ec8c6148ba336be/screenshots/root-status.png)

</details>

<details>
<summary>Overview</summary>

Synthetic rates, peer totals, storage pledge, archive activity and milestones.

![Overview](https://raw.githubusercontent.com/darkmatter2222/openface/2cb31d57f588f47e72ceb1030ec8c6148ba336be/screenshots/overview.png)

</details>

<details>
<summary>Layout controls</summary>

Move, hide and restore overview modules using browser-local preferences.

![Layout controls](https://raw.githubusercontent.com/darkmatter2222/openface/2cb31d57f588f47e72ceb1030ec8c6148ba336be/screenshots/layout.png)

</details>

<details>
<summary>Display settings</summary>

Mbps/MB/s units, compact tables and reset controls.

![Display settings](https://raw.githubusercontent.com/darkmatter2222/openface/2cb31d57f588f47e72ceb1030ec8c6148ba336be/screenshots/settings.png)

</details>

<details>
<summary>History</summary>

Daily transfer bars, system counters and underlying records.

![History](https://raw.githubusercontent.com/darkmatter2222/openface/2cb31d57f588f47e72ceb1030ec8c6148ba336be/screenshots/history.png)

</details>

<details>
<summary>History heatmap</summary>

Daily intensity view with CSV export and selectable windows.

![History heatmap](https://raw.githubusercontent.com/darkmatter2222/openface/2cb31d57f588f47e72ceb1030ec8c6148ba336be/screenshots/heatmap.png)

</details>

<details>
<summary>File inventory</summary>

Search, extension/repository/completion filters, sorting and 100-row pagination.

![File inventory](https://raw.githubusercontent.com/darkmatter2222/openface/2cb31d57f588f47e72ceb1030ec8c6148ba336be/screenshots/files.png)

</details>

<details>
<summary>Pivot heatmap</summary>

Group by extension, repository, state, tier or catalog label; swap axes and export.

![Pivot heatmap](https://raw.githubusercontent.com/darkmatter2222/openface/2cb31d57f588f47e72ceb1030ec8c6148ba336be/screenshots/pivot.png)

</details>

<details>
<summary>File comparisons</summary>

Three synthetic file completion series; up to six are supported. These are completed bytes, not per-file uploads.

![File comparisons](https://raw.githubusercontent.com/darkmatter2222/openface/2cb31d57f588f47e72ceb1030ec8c6148ba336be/screenshots/comparison.png)

</details>

<details>
<summary>Archive coverage</summary>

Adopted repository, catalog label, tier, full/sliced coverage and committed size.

![Archive coverage](https://raw.githubusercontent.com/darkmatter2222/openface/2cb31d57f588f47e72ceb1030ec8c6148ba336be/screenshots/archives.png)

</details>

<details>
<summary>Network</summary>

Torrent-level upload/download totals, peer counts, inbound status and tracker configuration.

![Network](https://raw.githubusercontent.com/darkmatter2222/openface/2cb31d57f588f47e72ceb1030ec8c6148ba336be/screenshots/network.png)

</details>

<details>
<summary>Impact</summary>

Today, seven-day, thirty-day and lifetime delivery with preservation totals.

![Impact](https://raw.githubusercontent.com/darkmatter2222/openface/2cb31d57f588f47e72ceb1030ec8c6148ba336be/screenshots/impact.png)

</details>

<details>
<summary>Local milestones</summary>

Earned and pending local awards with progress.

![Local milestones](https://raw.githubusercontent.com/darkmatter2222/openface/2cb31d57f588f47e72ceb1030ec8c6148ba336be/screenshots/badges.png)

</details>

<details>
<summary>Mobile layout</summary>

390px Chromium viewport emulation; horizontal tab strip and contained table scrolling.

![Mobile layout](https://raw.githubusercontent.com/darkmatter2222/openface/2cb31d57f588f47e72ceb1030ec8c6148ba336be/screenshots/mobile.png)

</details>

<details>
<summary>Empty node</summary>

Real Go metrics handler with no adopted torrents.

![Empty node](https://raw.githubusercontent.com/darkmatter2222/openface/2cb31d57f588f47e72ceb1030ec8c6148ba336be/screenshots/empty.png)

</details>

<details>
<summary>Failure recovery</summary>

Last good synthetic telemetry remains visible while the API is unavailable. Browser tests verify recovery.

![Failure recovery](https://raw.githubusercontent.com/darkmatter2222/openface/2cb31d57f588f47e72ceb1030ec8c6148ba336be/screenshots/stale.png)

</details>