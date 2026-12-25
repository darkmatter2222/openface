"use strict";
const help = {
  Upload: [
    "Data your node sends to other peers each second.",
    "2 Mbps means about 15 MB sent in a minute. Higher means more outbound traffic.",
  ],
  Download: [
    "Data arriving from peers each second.",
    "8 Mbps adds about 60 MB in a minute. This uses your incoming bandwidth.",
  ],
  "Peer connections": [
    "Open links across torrents, including idle links.",
    "One peer on two torrents can count twice. Check the direction to see who is moving data.",
  ],
  "Share ratio": [
    "Bytes sent divided by bytes received for the indicated period.",
    "2× means you sent twice what you received. A dash means no download denominator.",
  ],
  Bandwidth: [
    "Recent network speeds from your node’s perspective.",
    "If blue rises while green stays flat, you are sending faster while receiving at the same rate.",
  ],
  "Upload limit": [
    "Configured ceiling for outgoing traffic.",
    "At 2.4 of 3 Mbps you are using 80% of the limit.",
  ],
  Storage: [
    "Space allocated to adopted archives against the node budget.",
    "3 TB of 4 TB uses 75% of your budget. Other programs also use disk space.",
  ],
  "Volume free": [
    "Unused physical space on the volume.",
    "1.6 TB free can include space reserved for other uses.",
  ],
  "Free space floor": [
    "Space the node aims to leave free.",
    "A 500 GB floor means the node should leave that much unused.",
  ],
  "Disk activity": [
    "Reads and writes across the visible Linux control group. Other programs may contribute.",
    "A busy disk with low network use can mean local verification. Missing counters would show as unavailable.",
  ],
  "Read IOPS": [
    "Disk read operations per second.",
    "120 means 120 reads in one second. Many small reads can raise this even at low MB/s.",
  ],
  "Write IOPS": [
    "Disk write operations per second.",
    "20 means 20 writes each second. Larger writes can move more bytes at the same count.",
  ],
  "Read speed": [
    "Bytes read from storage per second.",
    "12 MB/s means 120 MB read in ten seconds, possibly including verification.",
  ],
  "Write speed": [
    "Bytes written to storage per second.",
    "1 MB/s sustained writes about 60 MB a minute, including other work in the group.",
  ],
  "Active transfers": [
    "Files with payload moving in the latest sample.",
    "An idle connection is excluded. A file can send and receive different pieces at once.",
  ],
  File: [
    "A file inside an archive. Select it for transfer records.",
    "Two archives may both contain config.json. Check the repository beneath the name.",
  ],
  Peers: [
    "Distinct peer identifiers in this row’s scope.",
    "Two IDs can share one network address. IDs may change and do not identify people.",
  ],
  Addresses: [
    "Distinct network addresses, ignoring port numbers, within this selection.",
    "Three peers behind a router may count as one address. Counts do not equal people.",
  ],
  "Local progress": [
    "Local bytes completed divided by file size.",
    "50% means half the file is present. You may already be sharing available pieces.",
  ],
  Completed: [
    "Bytes of this file already present locally according to the torrent client.",
    "6 GB of a 10 GB file is 60% complete. It tells you nothing about how much you sent.",
  ],
  Size: [
    "Full size on completion.",
    "A 10 GB file at 60% still has a size of 10 GB.",
  ],
  Extension: [
    "Last suffix in the filename.",
    "Use safetensors to isolate model weights.",
  ],
  Drive: [
    "Volume storing the file.",
    "Matching Linux volume numbers indicate the same filesystem. Unknown means unavailable.",
  ],
  Archive: [
    "A repository or subset your node has adopted for storage and sharing.",
    "An assignment can cover a whole model or selected slices. It can be idle.",
  ],
  Coverage: [
    "How much of the archive your node agreed to keep.",
    "Slices means selected parts only. Those parts may still be 100% complete.",
  ],
  Committed: [
    "Budget assigned to this archive.",
    "A 200 GB commitment reserves that amount even while files are arriving.",
  ],
  Sent: [
    "Payload delivered to peers in the indicated window, including repeated pieces.",
    "Sending the same 1 GB twice counts as 2 GB.",
  ],
  Received: [
    "Payload your node received in this window.",
    "1 GB received may include a retry, so local completion can increase by less.",
  ],
  Sessions: [
    "Distinct sending runs for a file and peer. Each endpoint resets at midnight UTC or after five idle minutes.",
    "Two partial transfers to one peer can count as two sessions. Neither proves a full download.",
  ],
  "Copy equivalents": [
    "Total sent for a file divided by its full size.",
    "Sending 5 GB of a 2 GB file equals 2.5 copies by volume. No recipient is guaranteed a complete copy.",
  ],
  "Last sent": [
    "Latest outbound activity in the seven-day history, UTC.",
    "A dash means no sends were observed in this window. Older activity may exist.",
  ],
  "Connected seeds": [
    "Connected peers reporting a complete torrent.",
    "Three seeds means three possible sources. They may all be idle.",
  ],
  Peer: [
    "Local alias for a BitTorrent client ID.",
    "P03 can open two links. Look at the rates to see what it is doing.",
  ],
  Address: [
    "Masked network endpoint label.",
    "A02 on two rows means the same address was observed. This may represent a shared router.",
  ],
  "Time (UTC)": [
    "Latest transfer timestamp in UTC.",
    "14:00 is 2 PM UTC. Dates roll over at midnight UTC.",
  ],
  Files: [
    "Distinct files within the selection.",
    "A file sent ten times counts once here.",
  ],
  "Active days": [
    "UTC days with outgoing payload in the selected week.",
    "5 of 7 means you shared on five different dates.",
  ],
  Milestones: [
    "Local achievements measured from node statistics.",
    "A 75% bar means three quarters of the target has been reached.",
  ],
};
Object.assign(help, {
  "Drive %": [
    "Full file size divided by the node data volume capacity.",
    "A 10 GB file on a 1 TB volume is 1%, even if still downloading.",
  ],
  "Volume used": [
    "Space used by all programs on the data volume.",
    "90% used leaves 10% free, including reserved space.",
  ],
  Peak: [
    "Largest plotted sample across visible series.",
    "A peak of 3 Mbps is the highest observed speed in this window.",
  ],
  RSS: [
    "Physical memory resident in the seeder process.",
    "500 MB includes memory outside the Go heap.",
  ],
  "Go heap": [
    "Memory occupied by Go heap objects.",
    "A drop after a rise can indicate garbage collection.",
  ],
  Goroutines: [
    "Concurrent Go tasks in the seeder.",
    "100 tasks can be waiting on network traffic. This is not a thread count.",
  ],
  CPU: [
    "CPU use of the visible Linux control group.",
    "150% uses the equivalent of one and a half cores.",
  ],
  Repository: [
    "Model or dataset that owns this file.",
    "A tokenizer and its weights can share one repository.",
  ],
  State: [
    "Local completion status.",
    "Partial means some bytes are present. Pending means none yet.",
  ],
  Catalog: [
    "Archive status in the catalog, or whether this node shares the catalog snapshot.",
    "Endangered flags an archive needing more coverage. Seeding means the catalog itself is shared.",
  ],
  Tier: [
    "Preservation priority from the catalog.",
    "Tier 0 is the highest priority group.",
  ],
  Endangered: [
    "Adopted archives flagged as at risk.",
    "Two means two of your archives need more coverage.",
  ],
  Rescued: [
    "Adopted archives marked rescued by the catalog.",
    "One means a previously at-risk archive has been marked rescued.",
  ],
  "Date · UTC": [
    "Calendar day from midnight to midnight UTC.",
    "Select a recent date to inspect retained file records.",
  ],
  "Daily delivery": [
    "Node totals for each UTC date. File records cover up to seven dates.",
    "Select yesterday to compare outgoing sessions. Older dates retain totals only.",
  ],
  Uploaded: [
    "Outgoing payload for this row’s day or torrent lifetime.",
    "2 GB means your node sent 2 GB, possibly to several peers.",
  ],
  Downloaded: [
    "Incoming payload for this day or torrent lifetime.",
    "1 GB means your node received 1 GB, including possible retries.",
  ],
  "Daily uploads": [
    "Bytes sent on each recorded UTC day.",
    "A 2 GB bar means you sent that much during that date.",
  ],
  "Daily downloads": [
    "Bytes received on each recorded UTC day.",
    "A 1 GB bar means you received that much during that date.",
  ],
  Torrent: [
    "A set of files shared together.",
    "One model can include several weight shards on the same torrent.",
  ],
  Torrents: [
    "Number of torrent jobs in this scope.",
    "Five loaded torrents may all be waiting for requests.",
  ],
  Inbound: [
    "Whether the node reports external reachability.",
    "Unknown means the port has not been confirmed reachable.",
  ],
  Scheme: ["Tracker transport protocol.", "UDP identifies a datagram tracker."],
  Source: [
    "How the tracker was configured.",
    "A custom source identifies a locally supplied tracker.",
  ],
  Status: [
    "Reported tracker state.",
    "An unreachable tracker may reduce peer discovery.",
  ],
  Today: [
    "Sent since midnight UTC.",
    "1 GB at noon covers only part of today.",
  ],
  "7 days": [
    "Sent over today and the previous six UTC days.",
    "7 GB averages 1 GB per calendar date.",
  ],
  "30 days": [
    "Sent over today and the previous 29 UTC days.",
    "60 GB averages 2 GB per date.",
  ],
  Lifetime: [
    "Total sent since local statistics began.",
    "1 TB includes transfers from previous runs.",
  ],
  "Lifetime upload / current commitment": [
    "All bytes sent divided by currently assigned storage.",
    "2× means you sent twice the space you currently commit.",
  ],
  Total: [
    "Sum across this pivot row.",
    "A total of 5 files includes all displayed column groups.",
  ],
  Samples: [
    "Count of observations in a histogram interval.",
    "10 means ten readings fell in this range.",
  ],
  "Sent ≈": [
    "Measured peer uploads allocated to files in request order. Cancellations and reordering can shift bytes between files.",
    "About 2 GB sent may include repeated pieces. Use torrent totals for exact payload.",
  ],
  "Upload ≈": [
    "Estimated outgoing file rate over the latest sampling interval.",
    "2 Mbps means this file likely accounted for about 250 KB per second.",
  ],
  "Last received": [
    "Most recent useful incoming block in UTC.",
    "A dash means no incoming activity was recorded in this selection.",
  ],
  Recipients: [
    "Distinct peer aliases credited with outgoing bytes.",
    "One peer receiving three files counts once in the summary. Counts use estimated file uploads.",
  ],
  "Transfer days": [
    "UTC dates with traffic recorded by the seeder.",
    "Three means transfers occurred on three distinct dates.",
  ],
  "File delivery": [
    "Recorded block traffic grouped by file. Downloads count useful blocks, including web seeds.",
    "5 MB received can be part of a larger file. Retries may change final completion.",
  ],
  "First block": [
    "Time of the first attributed outgoing block in a sending session, UTC.",
    "An entry at 12:15 means the session began at that sample.",
  ],
  "Latest block": [
    "Most recent attributed outgoing block for that session, UTC.",
    "The same start and end indicate a transfer within one sample.",
  ],
  "Transfer records": [
    "Daily totals by file, peer and address alias.",
    "A row with two sessions represents two sending runs to that endpoint on this date.",
  ],
  "Peer links": [
    "Currently connected peers and measured payload rates.",
    "A peer with zero rates is connected but idle.",
  ],
  Direction: [
    "Movement relative to this node in the latest sample.",
    "↑ Sending goes to them. ↓ Receiving comes to you. Both means simultaneous traffic.",
  ],
  "File completion · browser session": [
    "Local bytes observed while this tab was recording.",
    "A flat line means local completion has not increased.",
  ],
});
for (const [k, v] of Object.entries({
  "↑ Upload": "Upload",
  "↓ Download": "Download",
  "Upload rate": "Upload",
  "Download rate": "Download",
  "CPU %": "CPU",
  Connections: "Peer connections",
  Progress: "Local progress",
  "Adopted archives": "Archive",
  "Archive activity": "Archive",
  "Tier 0": "Tier",
  "Files in view": "Files",
  "Logical size": "Size",
  "Free space": "Volume free",
  "Local milestones": "Milestones",
  uploaded: "Daily uploads",
  downloaded: "Daily downloads",
  "File inventory": "Files",
  Preservation: "Archive",
  "Tracker configuration": "Status",
  "Torrent activity · current torrent lifetime": "Torrent",
}))
  help[k] = help[v];
function hint(k) {
  if (!Object.hasOwn(help, k)) return "";
  return `<button type="button" class="info" data-help="${esc(k)}" aria-label="Explain ${esc(k)}" aria-describedby="explain">i</button>`;
}
function hideTip() {
  $("explain").hidden = true;
}
function explain(e) {
  const b = e.target.closest("[data-help]");
  if (!b) {
    if (e.type === "click") hideTip();
    return;
  }
  const k = b.dataset.help,
    [meaning, example] = help[k],
    tip = $("explain"),
    box = b.getBoundingClientRect();
  (b.closest("dialog") || document.body).append(tip);
  tip.innerHTML = `<b>${esc(k)}</b><p>${esc(meaning)}</p><strong>Example</strong> · ${esc(example)}`;
  tip.hidden = false;
  tip.style.left =
    Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, box.left - 30)) +
    "px";
  tip.style.top =
    Math.max(
      6,
      box.bottom + tip.offsetHeight + 12 > innerHeight
        ? box.top - tip.offsetHeight - 8
        : box.bottom + 8,
    ) + "px";
}
for (const event of ["mouseover", "focusin", "click"])
  document.addEventListener(event, explain);
for (const event of ["mouseout", "focusout"])
  document.addEventListener(event, (e) => {
    if (e.target.dataset.help) hideTip();
  });
document.addEventListener("scroll", hideTip, true);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") hideTip();
});
function diskPanel() {
  const latest = system.at(-1) || {};
  return (
    '<div class="row rule"><b>Disk activity' +
    hint("Disk activity") +
    '</b><small>Linux cgroup</small></div><div class="disk-io">' +
    ["Read", "Write"]
      .map((k) => {
        const speed = latest[k + " speed"];
        return `<div><small>${k} IOPS${hint(k + " IOPS")}</small><b>${number(latest[k + " IOPS"])}</b><small>${Number.isFinite(speed) ? bytes(speed) + "/s" : "—"}${hint(k + " speed")}</small></div>`;
      })
      .join("") +
    "</div>"
  );
}
let deliveryRows = [],
  fileStats = new Map(),
  selectedDay = "",
  detailID = "",
  detailDate = "";
const flowOptions = ["All", "Sending", "Receiving", "Both", "Idle"];
function direction(x) {
  return x?.up && x.down
    ? "Both"
    : x?.up
      ? "Sending"
      : x?.down
        ? "Receiving"
        : "Idle";
}
function matchesFlow(x, k) {
  return (
    k === "All" ||
    direction(x) === k ||
    (k === "Sending" && x?.up) ||
    (k === "Receiving" && x?.down)
  );
}
function flowLabel(v) {
  return `<span class="pill ${v === "Sending" ? "blue" : v === "Receiving" ? "good" : ""}">${{ Both: "↑↓ ", Sending: "↑ ", Receiving: "↓ " }[v] || ""}${esc(v)}</span>`;
}
function grouped(rows) {
  const groups = new Map();
  for (const row of rows) {
    const id = JSON.stringify([row.hash, row.path]);
    if (!groups.has(id))
      groups.set(id, {
        id,
        path: row.path,
        repo: extra.names?.[row.hash] || row.hash.slice(0, 12),
        size: row.size,
        rows: [],
        sent: 0,
        received: 0,
        sessions: 0,
        up: 0,
        down: 0,
        last_sent: 0,
        peers: new Set(),
        addresses: new Set(),
      });
    const x = groups.get(id);
    x.rows.push(row);
    for (const k of ["sent", "received", "sessions", "up", "down"])
      x[k] += row[k] || 0;
    x.last_sent = Math.max(x.last_sent, row.last_sent);
    if (row.sent && row.peer) x.peers.add(row.peer);
    if (row.sent && row.address) x.addresses.add(row.address);
  }
  return groups;
}
const stamp = (v) =>
  v ? new Date(v * 1000).toISOString().slice(0, 19).replace("T", " ") : "—";
function fileButton(x, day = "") {
  return `<button class="link filename" data-action="detail" data-value="${esc(x.id)}" data-day="${esc(day)}">${esc(x.path)}<small>${esc(x.repo)}</small></button>`;
}
function liveFiles() {
  const rows = [...fileStats.values()].filter((x) => x.up || x.down);
  return (
    '<div class="row"><small>Latest sample · File uploads estimated</small><a href="#files">Explore files →</a></div>' +
    (rows.length
      ? table(
          "active",
          ["File", "Direction", "Upload ≈", "Download", "Peers"],
          rows.map((x) => [
            x.path,
            direction(x),
            x.up,
            x.down,
            new Set(
              x.rows
                .filter((r) => (r.up || r.down) && r.peer)
                .map((r) => r.peer),
            ).size,
            x,
          ]),
          { 0: (_, r) => fileButton(r[5]), 1: flowLabel, 2: rate, 3: rate },
        )
      : "<p>No active file transfers in the latest sample.</p>")
  );
}
function deliveryTable(day = "") {
  const rows = day ? deliveryRows.filter((r) => r.day === day) : deliveryRows;
  const a = [...(day ? grouped(rows) : fileStats).values()];
  const outbound = rows.filter((r) => r.sent);
  const distinct = (k) =>
    new Set(outbound.map((r) => r[k]).filter(Boolean)).size;
  const summary = a.length
    ? cards([
        ["Sent ≈", bytes(a.reduce((n, x) => n + x.sent, 0)), "Tracked files"],
        ["Sessions", a.reduce((n, x) => n + x.sessions, 0), "Sending runs"],
        ["Recipients", distinct("peer"), "Distinct peer IDs"],
        ["Addresses", distinct("address"), "Distinct addresses"],
      ])
    : "";
  return panel(
    "File delivery",
    `<div class="row"><p>${day ? esc(day) + " UTC" : "Last seven UTC dates"} · Outgoing file estimates use request order. Select a file for endpoint totals.</p>${a.length ? button("export", "CSV ↓", "delivery") : ""}</div>` +
      summary +
      (a.length
        ? table(
            "delivery",
            [
              "File",
              "Sent ≈",
              "Received",
              "Sessions",
              "Recipients",
              "Addresses",
              "Copy equivalents",
              "Last sent",
            ],
            a.map((x) => [
              x.path,
              x.sent,
              x.received,
              x.sessions,
              x.peers.size,
              x.addresses.size,
              x.size ? x.sent / x.size : null,
              x.last_sent,
              x,
            ]),
            {
              0: (_, r) => fileButton(r[8], day),
              1: bytes,
              2: bytes,
              6: (v) => (v == null ? "—" : number(v) + "×"),
              7: stamp,
            },
          )
        : "<p>No file records retained for this period. Recording begins after upgrade and covers seven UTC dates.</p>"),
  );
}
function showFile(id, day) {
  detailID = id;
  detailDate = day;
  const x = fileStats.get(id),
    dialog = $("detail");
  if (!x) return;
  const a = x.rows.filter((r) => !day || day === r.day);
  const g = grouped(a).get(id);
  if (!g) return;
  hideTip();
  document.body.append($("explain"));
  dialog.innerHTML =
    `<div class="row"><h2>Transfer records${hint("Transfer records")}</h2>${button("closeDetail", "Close")}</div><h3>${esc(x.path)}</h3><small>${esc(x.repo)} · ${esc(day || "Last seven UTC dates")}</small>` +
    cards([
      ["Sent ≈", bytes(g.sent), "Request order"],
      ["Received", bytes(g.received), "Useful blocks"],
      ["Sessions", g.sessions, "Outbound runs"],
      [
        "Recipients",
        g.peers.size,
        g.addresses.size + (g.addresses.size === 1 ? " address" : " addresses"),
      ],
    ]) +
    pair("Copy equivalents", ratio(g.sent, g.size)) +
    table(
      "endpoints",
      [
        "Date · UTC",
        "Peer",
        "Address",
        "Sent ≈",
        "Received",
        "Sessions",
        "Last sent",
        "Last received",
      ],
      a.map((r) => [
        r.day,
        r.peer || "Web seed",
        r.address || "—",
        r.sent,
        r.received,
        r.sessions,
        r.last_sent,
        r.last_received,
      ]),
      { 3: bytes, 4: bytes, 6: stamp, 7: stamp },
    ) +
    "<p>UTC · Aliases are local to this node. Sessions count sending runs, not completed copies.</p>" +
    button("export", "CSV ↓", "endpoints") +
    runTable(a);
  if (!dialog.open) dialog.showModal();
}
function peerLinks() {
  const a = (extra.delivery?.links || []).filter((x) =>
    matchesFlow(x, f.network),
  );
  return panel(
    "Peer links",
    "<p>↑ You send to them. ↓ They send to you. Totals cover this connection.</p>" +
      table(
        "links",
        [
          "Peer",
          "Address",
          "Torrent",
          "Direction",
          "Upload",
          "Download",
          "Sent",
          "Received",
        ],
        a.map((r) => [
          r.peer,
          r.address || "—",
          extra.names?.[r.hash] || r.hash.slice(0, 12),
          direction(r),
          r.up,
          r.down,
          r.sent,
          r.received,
        ]),
        { 3: flowLabel, 4: rate, 5: rate, 6: bytes, 7: bytes },
      ),
  );
}
const badgePaths = [
  "M12 33L24 13L36 33M24 14V37M17 27H31M9 18Q3 24 9 30M39 18Q45 24 39 30",
  "M14 16L34 16L24 35ZM10 16a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M30 16a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M20 35a4 4 0 1 0 8 0a4 4 0 1 0 -8 0",
  "M11 14Q24 5 37 14V34Q24 43 11 34ZM11 14Q24 23 37 14M11 24Q24 33 37 24",
  "M10 16H38V36H10ZM16 11V20M32 11V20M11 23H37M18 30L22 33L29 27",
  "M13 10H35M13 38H35M16 10Q16 20 24 24Q32 28 32 38M32 10Q32 20 24 24Q16 28 16 38M18 34H30",
  "M24 9L40 17L24 25L8 17ZM8 24L24 32L40 24M8 31L24 39L40 31",
];
function goals() {
  const sent = deliveryRows.filter((r) => r.sent);
  const metrics = [
    [
      "Relay station",
      "Lifetime",
      stats.lifetime_uploaded / 1e12,
      10,
      "TB sent lifetime",
    ],
    [
      "Wide reach",
      "Recipients",
      new Set(sent.map((r) => r.peer).filter(Boolean)).size,
      25,
      "recipients in 7 days",
    ],
    ["Vault keeper", "Storage", snapshot.used_bytes / 1e12, 3, "TB committed"],
    [
      "Full week",
      "Active days",
      new Set(sent.map((r) => r.day)).size,
      7,
      "days sending this week",
    ],
    [
      "Busy hourglass",
      "Sessions",
      sent.reduce((n, r) => n + r.sessions, 0),
      200,
      "sessions in 7 days",
    ],
    [
      "Archive circle",
      "Archive",
      snapshot.adopted?.length || 0,
      5,
      "adopted archives",
    ],
  ];
  return panel(
    "Milestones",
    '<small>Current progress · Weekly goals roll forward at midnight UTC.</small><div class="grid">' +
      metrics
        .map(([name, k, n, target, label], i) => {
          const c = colors[i];
          return `<div class="award panel"><svg viewBox="0 0 60 66"><path d="M30 2L57 17V48L30 64L3 48V17Z" fill="${c}14" stroke="${c}" stroke-width="1.6"/><path transform="translate(6 8)" d="${badgePaths[i]}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg><div style="flex:1"><b>${name}${hint(k)}</b><small>${number(n)} / ${target} ${label}</small>${bar((n / target) * 100)}<small style="color:${c}">${n >= target ? "Goal reached" : percent(n, target)}</small></div></div>`;
        })
        .join("") +
      "</div>",
  );
}

function runTable(rows) {
  const runs = rows.flatMap((r) =>
    (r.runs || []).map((x) => [
      x.start,
      x.end,
      r.peer,
      r.address || "—",
      x.bytes,
    ]),
  );
  if (!runs.length) return "";
  return (
    "<h3>Sending sessions" +
    hint("Sessions") +
    "</h3><small>Up to eight recent runs per endpoint per file per UTC date. Uploads are estimates.</small>" +
    table(
      "runs",
      ["First block", "Latest block", "Peer", "Address", "Sent ≈"],
      runs,
      { 0: stamp, 1: stamp, 4: bytes },
    ) +
    button("export", "Session CSV ↓", "runs")
  );
}

// Use the same values for the plotted grid and the HTML labels. Keeping text
// outside the stretched SVG preserves its size on narrow and split charts.
function chartScale(peak, whole = false) {
  if (!peak) return { max: 1, ticks: [1, 0] };
  const target = peak / 4;
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const step =
    [1, 2, 2.5, 5, 10]
      .map((n) => n * magnitude)
      .find((n) => n >= target && (!whole || Number.isInteger(n))) || 1;
  const count = Math.max(1, Math.ceil(peak / step));
  return {
    max: count * step,
    ticks: Array.from({ length: count + 1 }, (_, i) => (count - i) * step),
  };
}
