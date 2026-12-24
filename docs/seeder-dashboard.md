# Local seeder dashboard

See what your node is serving, explore assigned files and follow local milestones. The dashboard runs inside `openface-seeder`. All scripts, styles and the logo ship in the Go binary. It requires no separate web server, database, external fonts or analytics service.

![Overview showing live rates, peer connections, share ratio, pledge, archive coverage and local milestones](images/seeder/overview.png)

The screenshots use **synthetic telemetry** rendered by the same dashboard assets as the daemon. They illustrate the read-only UI, not a live node or measured network traffic.

## Open the dashboard

Use a build containing this feature. An older release image will continue to serve its original status page. For an existing installation, keep the current data directory, limits and other settings. Enable the metrics listener on the existing process. Never run a second writer against the same directory.

**Native build** — From the repository root, build the daemon with the toolchain in `go.mod`. For a new node, this example uses a separate data directory and a 100 GB storage budget. Starting it joins the network and can download data.

```bash
go build -o ./openface-seeder ./cmd/openface-seeder
./openface-seeder --data-dir ./seeder-data --budget 100GB --metrics-addr 127.0.0.1:9090
```

**Docker or NAS** — Build from the checkout with `docker build -f deploy/Dockerfile.seeder -t openface-seeder:dashboard .`. Merge these settings into the existing service, keeping its volume and torrent port mappings.

```yaml
image: openface-seeder:dashboard
environment:
  OPENFACE_METRICS_ADDR: ":9090"
ports:
  - "127.0.0.1:9090:9090"
```

Open [localhost/dashboard](http://127.0.0.1:9090/dashboard) on the host. From another machine, forward the loopback listener with `ssh -N -L 9090:127.0.0.1:9090 user@seeder-host` and open the same link locally. Keep the metrics listener private. It has no login and includes repository names and relative paths.

| Route | Purpose |
| --- | --- |
| `/` | Zero-JavaScript status page, automatically refreshed every five seconds, with an **Interactive Dashboard** link. |
| `/dashboard` | Interactive read-only dashboard. Refreshes data every five seconds while visible. |
| `/api/stats` | Existing node counters, adoption list, milestones and rate history. |
| `/api/dashboard` | Cached inventory, torrent totals, daily series and supported system counters. |
| `/metrics` | Existing Prometheus exposition. |
| `/badge.svg` | Local impact badge. |

If the page does not open, check the listener in the startup log. Empty `OPENFACE_METRICS_ADDR`, `--dry-run` and one-shot runs do not provide a persistent listener. If only `/` works, check the running binary or image version. The desktop `openface ui` command has its own interface.

## Follow live traffic

The **Overview** above shows the current payload rate, today’s transfers in UTC, peer connections summed across torrents and lifetime upload divided by download. A dash indicates a missing denominator or unavailable measurement. A peer connected to several torrents can appear several times.

- Choose **1m**, **5m** or **15m** and hover over the graph for paired samples. **Split charts** gives each direction its own scale. Use **Overlay charts** for a common scale.
- **Pause feed** freezes the display. Seeding continues. Resume to request fresh data.
- **Storage** compares committed bytes with the pledge. Volume free space and the minimum reserve describe the underlying filesystem.
- The header shows the last successful update. Failed requests leave the last good view available and trigger a retry.

### Arrange your overview

Choose **Edit layout**. Drag a module, use **Earlier** or **Later**, or hide a module and restore it from the list. Choose **Done** to resume rendering.

**Settings** switches between megabits and megabytes per second, toggles compact tables and restores the default layout. Display preferences are local to this browser and origin.

### Read transfer direction

Hover, focus or tap an information icon for a definition and example. **Sending** goes from this node to another client. **Receiving** comes to this node. A partial file can do both at once. **Idle** means no traffic was seen in the latest sample. A connection alone does not imply a transfer.

**Active transfers** uses the latest two-second sample. The browser refreshes every five seconds, so short bursts can appear only in history. Open a linked filename to see peer and address aliases, useful incoming bytes and estimated sending runs. A web seed is an HTTP source and has no BitTorrent peer alias.

## Inspect history

Select a date under **Daily delivery** for the files recorded that day. **Impact** groups those records across seven UTC dates including today. Choose a file for daily endpoint totals and up to eight recent outbound runs per file, address and peer per date. A new sending session starts after five minutes without sending or at midnight UTC. Separate addresses count separately even if a client keeps its ID.

**How accurate are file totals?** The torrent client exposes exact per-connection outgoing payload counts and incoming useful block offsets. It does not expose a sent-piece callback. The seeder allocates measured outgoing byte deltas to queued block requests in order, removing observed cancellations. Reordering, late cancellation, rejected requests and sampling boundaries can shift estimates between files or dates. The ≈ labels, recipient counts, sending sessions, copy equivalents and related weekly goals use this attribution. Use the **Network** torrent totals for measured bytes. A copy equivalent measures volume only. Sending the same half twice can equal one copy without any peer completing the file.

### Local recording and limits

Recording starts with the embedded seeder when the metrics listener is configured. It continues while the browser is closed. Existing node counters cannot reconstruct earlier file records. The daemon checkpoints relative torrent paths, counts, times, aliases and a node-local alias key in `seeder_delivery.json` in the data directory every minute when changed and on clean shutdown. A crash can lose recent activity. Protect this file like other private node state. Stop the daemon and remove this file to reset the history and aliases. Disabling metrics stops new recording. Expiration runs while collection is active.

The dashboard exposes keyed aliases in place of raw IP addresses and peer IDs. Aliases can still link records within a node. Multiple people may share an address and one client can change IDs. The peer and address counts do not identify people. Keep the listener private and review CSV exports before sharing.

The recorder bounds memory to 8,192 daily file/endpoint groups, 1,024 tracked connections and 2,048 outstanding requests per connection. At capacity the least recently active group is evicted so new transfers stay visible. Relative paths over 2,048 bytes are skipped. A warning marks incomplete capture or checkpoint failures. The file inventory has a separate 5,000-row limit.


Choose a measurement and chart. Daily totals offer 7, 14, 30, 90 and 365-day windows. The daily table and CSV make it possible to inspect individual values. CSV exports contain raw values, including bytes and bytes per second.

Choose **Heatmap** to spot busy intervals. Read left to right in chronological order. Brighter cells represent larger values within this view. Hover to inspect a cell. Use a histogram for the distribution, line or area for trends, and cumulative mode for daily byte totals.

| Data | Scope and retention |
| --- | --- |
| Daily transfers | Up to 365 days in the existing local `seeder_stats.json`. Missing records are omitted. Today is partial. |
| Live upload and download | Up to 15 minutes from daemon memory. Restarting clears the window. |
| Connections, Go heap and goroutines | Up to 720 successful samples per open dashboard tab. |
| Resident memory | Linux process RSS when available. |
| CPU, IOPS and byte rates | Deltas between Linux cgroup v2 readings. CPU uses 100% per core. IOPS sum operations across reported devices. Read and write speeds sum bytes per second. A dash means unavailable or waiting for a second sample. The visible cgroup may include other workloads. |
| File comparison | Up to 720 in-memory samples per selected file. Shared times only. Closing or reloading the tab clears them. |

System rates need two readings. Pausing, hiding the tab or losing connectivity can leave gaps. Device counters, torrent payload and logical file size measure different things.

## Find and compare files

**Files** lists assigned non-padding files from loaded torrents. Search by path or repository, combine extension and completion filters, then select a column header to reverse the sort. The inventory shows 100 rows per page. **CSV** exports the complete filtered set of loaded rows.

![File inventory showing extension, size, drive share and completed bytes](images/seeder/files.png)

**Show transfers** switches between storage and traffic columns. CSV includes both. **Drive** identifies the Linux filesystem for a file found inside the swarm directory. Missing files, external symlink targets and unsupported platforms show Unknown. **Drive %** divides logical file size by the node data volume capacity even when a file is on another mount. Sparse files, hard links and partial downloads can make actual allocation differ. The daemon limits each inventory to 5,000 files and flags truncation. Files awaiting torrent metadata and unassigned slices are absent.

### Pivot by extension, repository, state, tier or catalog label

Choose **Show pivot heatmap**. For example, put extensions in rows and completion states in columns to see which formats have the most incomplete data. Switch between logical size, completed bytes and file count. **Swap axes** transposes the view. Narrow a filter if the result exceeds 60 columns.

### Compare up to six files

Choose **Compare** to start recording completed bytes and **Remove trace** to stop. Use **Series CSV** to save the common sample window before closing the tab. The torrent library counts completed pieces and partial chunks, so this chart is not a verification receipt. A flat line is normal for a complete file even during heavy uploads.

The dashboard is read-only. **Completed** measures local bytes. **Progress** divides those bytes by the full size. Neither field measures outgoing traffic.

## Check archive coverage and connectivity

An assignment is an archive or selected slices the node has adopted. Select an archive to filter Files by repository. **Archives** searches adopted repositories and subsets. Filter for Tier 0, endangered, rescued, full or sliced assignments. Catalog labels describe cached flags. They do not establish how many live copies exist.

**Network** shows the inbound assessment, listening port, catalog status, connections, connected seeds and cumulative payload per loaded torrent. Torrent counters can reset when a torrent is removed and added again. An unmatched torrent displays a short hash. Tracker configuration does not imply reachability. Use `openface doctor` for probes.

## Review your contribution

**Impact** compares delivery today, over seven and thirty days, and since local accounting began. A transfer day includes either direction. Lifetime upload divided by current commitment differs from the share ratio on Overview.

**Badges** adds six illustrated progress goals for lifetime delivery, weekly reach, committed storage, active days, sessions and adopted archives. Weekly progress can decrease as older dates leave the window. The existing milestones section shows the local award rules, earned dates when available and the next delivery goal. Earning a milestone does not publish a profile or verify a public ranking.

## Use a narrow screen

Scroll the navigation strip to reach additional tabs. Wide tables scroll inside their own frames. Compact mode reduces row height.
