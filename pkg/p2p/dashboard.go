package p2p

import (
	"os"

	"github.com/anacrolix/torrent"
)

// DashboardTorrent reports payload at the granularity exposed by the client.
// One file read can serve many purposes, so never use disk reads as uploads.
type DashboardTorrent struct {
	Hash       string          `json:"hash"`
	Peers      int             `json:"peers"`
	Seeders    int             `json:"seeders"`
	Uploaded   int64           `json:"uploaded"`
	Downloaded int64           `json:"downloaded"`
	Files      []DashboardFile `json:"files,omitempty"`
}

type DashboardFile struct {
	Drive     string `json:"drive,omitempty"`
	Path      string `json:"path"`
	Size      int64  `json:"size"`
	Completed int64  `json:"completed"`
}

// DashboardInventory returns assigned files only. No host paths or peer identities.
func (e *Engine) DashboardInventory(limit int) (out []DashboardTorrent, truncated bool) {
	if e == nil || e.client == nil {
		return
	}
	root, _ := os.OpenRoot(e.dataDir)
	if root != nil {
		defer root.Close()
	}
	for _, t := range e.client.Torrents() {
		stats := t.Stats()
		item := DashboardTorrent{Hash: t.InfoHash().HexString(), Peers: stats.ActivePeers, Seeders: stats.ConnectedSeeders, Uploaded: stats.BytesWrittenData.Int64(), Downloaded: stats.BytesReadData.Int64()}
		if t.Info() != nil && !truncated {
			for _, f := range t.Files() {
				if f.Priority() == torrent.PiecePriorityNone {
					continue
				}
				path := normalizeTorrentRelPath(t.Name(), f.DisplayPath())
				if isPadPath(path) {
					continue
				}
				if limit <= 0 {
					truncated = true
					break
				}
				item.Files = append(item.Files, DashboardFile{Path: path, Size: f.Length(), Completed: f.BytesCompleted(), Drive: fileVolume(root, f.Path())})
				limit--
			}
		}
		out = append(out, item)
	}
	return
}
