package p2p

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"runtime"
	"strconv"
	"testing"
	"time"

	"github.com/anacrolix/torrent"
)

func TestDeliveryLoopback(t *testing.T) {
	newPeer := func() *Engine {
		dir := t.TempDir()
		cfg := torrent.NewDefaultClientConfig()
		cfg.DataDir = dir
		cfg.NoDHT = true
		cfg.DisableTrackers = true
		cfg.DisablePEX = true
		cfg.DisableUTP = true
		cfg.DisableIPv6 = true
		cfg.Seed = true
		cfg.NoDefaultPortForwarding = true
		cfg.SetListenAddr("127.0.0.1:0")
		l := openDelivery(filepath.Join(dir, "delivery.json"))
		l.attach(cfg)
		c, err := torrent.NewClient(cfg)
		if err != nil {
			t.Fatal(err)
		}
		e := &Engine{client: c, dataDir: dir, delivery: l}
		go l.run()
		t.Cleanup(e.Close)
		return e
	}
	seed, leecher := newPeer(), newPeer()
	pack, _ := stageLocalTorrent(t, seed.dataDir)
	if _, err := seed.SeedExistingLocalWith(pack.TorrentBytes, SeedLocalOptions{}); err != nil {
		t.Fatal(err)
	}
	tor, err := leecher.SeedArchiveSlice(pack.TorrentBytes, "", nil)
	if err != nil {
		t.Fatal(err)
	}
	tor.DownloadAll()
	tor.AddClientPeer(seed.client)
	deadline := time.Now().Add(15 * time.Second)
	for time.Now().Before(deadline) {
		if tor.BytesCompleted() == tor.Length() && len(seed.DeliverySnapshot().Rows) == len(localTestFiles) {
			break
		}
		time.Sleep(50 * time.Millisecond)
	}
	for _, e := range []*Engine{seed, leecher} {
		s := e.DeliverySnapshot()
		if len(s.Rows) != len(localTestFiles) || s.Limited {
			t.Fatalf("incomplete transfer %d/%d: %+v", tor.BytesCompleted(), tor.Length(), s)
		}
		for _, r := range s.Rows {
			n := int64(len(localTestFiles[r.Path]))
			if n == 0 || r.Peer == "" || r.Address == "" || e == seed && (r.Sent != n || r.Sessions != 1 || r.Received != 0) || e == leecher && (r.Received != n || r.Sent != 0) {
				t.Fatalf("wrong attribution %+v, want %d", r, n)
			}
		}
		data, _ := json.Marshal(s)
		if bytes.Contains(data, []byte("127.0.0.1")) || bytes.Contains(data, []byte(e.dataDir)) {
			t.Fatal("raw identifier exposed")
		}
	}
}
func TestDeliveryWindow(t *testing.T) {
	path := filepath.Join(t.TempDir(), "delivery.json")
	l := openDelivery(path)
	now := time.Now().UTC()
	k := deliveryKey{endpoint{"hash", l.alias("peer", "A"), l.alias("ip", "A")}, "weights", now.Format(time.DateOnly)}
	if k.Peer == k.Address {
		t.Fatal("alias domains overlap")
	}
	for _, dt := range []int64{-400, -300, 0} {
		l.record(k, 1000, 100, true, now.Unix()+dt)
	}
	l.record(k, 1000, 40, false, now.Unix())
	l.sample(now.Add(2 * time.Second))
	r := l.rows[k]
	if r.Sessions != 2 || len(r.Runs) != 2 || r.Runs[0].Bytes != 200 || r.Sent != 300 || r.Received != 40 || r.Up == 0 || r.Down == 0 {
		t.Fatalf("%+v", r)
	}
	l.flush()
	fresh := openDelivery(path)
	if v := fresh.rows[k]; v == nil || v.Sent != 300 || v.Up != 0 || fresh.alias("peer", "A") != k.Peer {
		t.Fatal("restart lost totals or retained rates")
	}
	if fi, err := os.Stat(path); err != nil || (runtime.GOOS != "windows" && fi.Mode().Perm()&0077 != 0) {
		t.Fatal("unsafe checkpoint")
	}
	fresh.sample(now.AddDate(0, 0, 7))
	if len(fresh.rows) > 0 {
		t.Fatal("expired history")
	}
}
func TestDeliveryAllocation(t *testing.T) {
	p := peerFlow{queue: []block{{100, 16}, {32, 8}}}
	var a []block
	add := func(b block) { a = append(a, b) }
	if p.allocate(20, add) != 0 || len(a) != 2 || a[1] != (block{32, 4}) || p.allocate(10, add) != 6 || a[2] != (block{36, 4}) {
		t.Fatalf("bad split: %v", a)
	}
}

func TestDeliveryLimitsAndFailedCheckpoint(t *testing.T) {
	l := openDelivery(filepath.Join(t.TempDir(), "absent", "log"))
	day := time.Now().UTC().Format(time.DateOnly)
	for i := 0; i <= maxDeliveries; i++ {
		l.record(deliveryKey{Path: strconv.Itoa(i), Day: day}, 1, 1, true, 1)
	}
	if len(l.rows) != maxDeliveries || !l.limited || l.rows[deliveryKey{Day: day, Path: "0"}] != nil || l.rows[deliveryKey{Day: day, Path: strconv.Itoa(maxDeliveries)}] == nil {
		t.Fatal("missing history cap")
	}
	l.flush()
	if !l.dirty || !l.unsaved {
		t.Fatal("failed checkpoint must be visible and retried")
	}
	l.path = filepath.Join(t.TempDir(), "log")
	l.flush()
	if l.unsaved || l.dirty {
		t.Fatal("retry failed")
	}
}
func TestDashboardVolumeConfined(t *testing.T) {
	if runtime.GOOS != "linux" {
		t.Skip("linux volume labels")
	}
	root := t.TempDir()
	if err := os.WriteFile(filepath.Join(root, "file.part"), []byte("x"), 0600); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(filepath.Join(root, "file.part"), filepath.Join(root, "external")); err != nil {
		t.Fatal(err)
	}
	dir, err := os.OpenRoot(root)
	if err != nil {
		t.Fatal(err)
	}
	defer dir.Close()
	if fileVolume(dir, "file") == "" || fileVolume(dir, "external") != "" || fileVolume(dir, "missing") != "" {
		t.Fatal("unexpected filesystem disclosure")
	}
}

func TestDeliveryRunRetentionAndIsolation(t *testing.T) {
	l := openDelivery(filepath.Join(t.TempDir(), "log"))
	k := deliveryKey{Path: "file"}
	l.record(k, 500, 25, true, 123)
	copyRow := l.rows[k].snapshot()
	l.record(k, 500, 20, true, 124)
	if copyRow.Runs[0].Bytes != 25 {
		t.Fatal("snapshot changed while being served")
	}
	for j := 1; j <= 10; j++ {
		l.record(k, 500, 1, true, 124+int64(j)*300)
	}
	r := l.rows[k]
	if r.Sessions != 11 || len(r.Runs) != 8 || r.Sent != 55 || r.Runs[0].Start != 1024 {
		t.Fatal("incorrect run retention")
	}
}
