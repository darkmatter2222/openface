package p2p

import (
	"container/list"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"net"
	"os"
	"path/filepath"
	"slices"
	"sort"
	"sync"
	"time"

	"github.com/anacrolix/torrent"
	pp "github.com/anacrolix/torrent/peer_protocol"
)

// Only the seeder opts in. Never call locking client APIs or perform disk I/O
// while holding mu: callbacks can run with the client's own locks held.
const (
	maxDeliveries = 8192
	maxLinks      = 1024
	maxRequests   = 2048
	samplePeriod  = 2 * time.Second
)

type endpoint struct {
	Hash    string `json:"hash"`
	Peer    string `json:"peer"`
	Address string `json:"address"`
}
type deliveryKey struct {
	endpoint
	Path string `json:"path"`
	Day  string `json:"day"`
}

// SendingRun is one outbound burst. Keep the last eight per endpoint, file
// and UTC day while retaining whole-day counts.
type SendingRun struct {
	Start int64 `json:"start"`
	End   int64 `json:"end"`
	Bytes int64 `json:"bytes"`
}

type Delivery struct {
	recent *list.Element
	Runs   []SendingRun `json:"runs,omitempty"`
	deliveryKey
	Size                   int64   `json:"size"`
	Sent                   int64   `json:"sent"`
	Received               int64   `json:"received"`
	Sessions               int     `json:"sessions"`
	LastSent               int64   `json:"last_sent"`
	LastReceived           int64   `json:"last_received"`
	Up                     float64 `json:"up,omitempty"`
	Down                   float64 `json:"down,omitempty"`
	pendingUp, pendingDown int64
}
type Connection struct {
	endpoint
	Sent     int64   `json:"sent"`
	Received int64   `json:"received"`
	Up       float64 `json:"up"`
	Down     float64 `json:"down"`
}
type DeliverySnapshot struct {
	Rows    []Delivery   `json:"rows"`
	Links   []Connection `json:"links"`
	Limited bool         `json:"limited,omitempty"`
	Unsaved bool         `json:"unsaved,omitempty"`
}
type block struct{ offset, length int64 }
type peerFlow struct {
	Connection
	credited int64
	queue    []block
	closed   bool
}
type deliveryLog struct {
	recent                  list.List
	mu                      sync.Mutex
	key                     [32]byte
	path                    string
	rows                    map[deliveryKey]*Delivery
	peers                   map[*torrent.PeerConn]*peerFlow
	last                    time.Time
	limited, unsaved, dirty bool
	stop, done              chan struct{}
	drain                   chan *torrent.PeerConn
	once                    sync.Once
}

func (l *deliveryLog) alias(kind, value string) string {
	h := hmac.New(sha256.New, l.key[:])
	h.Write([]byte(kind + value))
	return hex.EncodeToString(h.Sum(nil)[:8])
}

func (l *deliveryLog) add(pc *torrent.PeerConn) {
	e := endpoint{Hash: pc.Torrent().InfoHash().HexString(), Peer: l.alias("peer", string(pc.PeerID[:]))}
	if pc.RemoteAddr != nil {
		if host, _, err := net.SplitHostPort(pc.RemoteAddr.String()); err == nil {
			if ip := net.ParseIP(host); ip != nil {
				e.Address = l.alias("ip", ip.String())
			}
		}
	}
	l.mu.Lock()
	defer l.mu.Unlock()
	if len(l.peers) >= maxLinks {
		l.limited = true
		return
	}
	l.peers[pc] = &peerFlow{Connection: Connection{endpoint: e}}
}

func (l *deliveryLog) closePeer(pc *torrent.PeerConn) {
	l.mu.Lock()
	defer l.mu.Unlock()
	if p := l.peers[pc]; p != nil {
		p.closed = true
	}
}

func messageBlock(t *torrent.Torrent, m *pp.Message, length int64) (block, bool) {
	info := t.Info()
	if info == nil || info.PieceLength <= 0 || length <= 0 || int64(m.Begin)+length > info.PieceLength || int64(m.Index) > (1<<63-1-info.PieceLength)/info.PieceLength {
		return block{}, false
	}
	return block{int64(m.Index)*info.PieceLength + int64(m.Begin), length}, true
}

func (l *deliveryLog) request(pc *torrent.PeerConn, m *pp.Message) {
	if m.Type != pp.Request && m.Type != pp.Cancel {
		return
	}
	b, ok := messageBlock(pc.Torrent(), m, int64(m.Length))
	if !ok {
		return
	}
	l.mu.Lock()
	defer l.mu.Unlock()
	p := l.peers[pc]
	if p == nil {
		return
	}
	if m.Type == pp.Cancel {
		for i, v := range p.queue {
			if v == b {
				p.queue = append(p.queue[:i], p.queue[i+1:]...)
				break
			}
		}
		return
	}
	if len(p.queue) >= maxRequests {
		l.limited = true
		return
	}
	p.queue = append(p.queue, b)
	// Drain busy peers between rate samples without blocking a torrent callback.
	if len(p.queue)%256 == 0 {
		select {
		case l.drain <- pc:
		default:
		}
	}
}

func (l *deliveryLog) receive(ev torrent.ReceivedUsefulDataEvent) {
	t := ev.Source.Torrent()
	b, ok := messageBlock(t, ev.Message, int64(len(ev.Message.Piece)))
	if !ok {
		return
	}
	e := endpoint{Hash: t.InfoHash().HexString()}
	l.mu.Lock()
	defer l.mu.Unlock()
	if pc, ok := ev.Source.TryAsPeerConn(); ok {
		p := l.peers[pc]
		if p == nil {
			return
		}
		e = p.endpoint
	}
	l.credit(t, e, b, false, time.Now().UTC())
}

// File offsets include BEP-52 alignment gaps. Do not count padding as payload.
func (l *deliveryLog) credit(t *torrent.Torrent, e endpoint, b block, out bool, now time.Time) {
	files := t.Files()
	start := sort.Search(len(files), func(i int) bool { return files[i].Offset()+files[i].Length() > b.offset })
	end := b.offset + b.length
	for _, f := range files[start:] {
		if f.Offset() >= end {
			break
		}
		n := min(end, f.Offset()+f.Length()) - max(b.offset, f.Offset())
		path := normalizeTorrentRelPath(t.Info().BestName(), f.DisplayPath())
		if n <= 0 || isPadPath(path) {
			continue
		}
		l.record(deliveryKey{e, path, now.Format(time.DateOnly)}, f.Length(), n, out, now.Unix())
	}
}

func (l *deliveryLog) record(k deliveryKey, size, n int64, out bool, sec int64) {
	r := l.rows[k]
	if r == nil {
		if len(k.Path) > 2048 {
			l.limited = true
			return
		}
		// Keep new live transfers visible even after the history fills.
		if len(l.rows) >= maxDeliveries {
			delete(l.rows, l.recent.Remove(l.recent.Front()).(deliveryKey))
			l.limited = true
		}
		r = &Delivery{deliveryKey: k, Size: size, recent: l.recent.PushBack(k)}
		l.rows[k] = r
	} else {
		l.recent.MoveToBack(r.recent)
	}
	if out {
		if len(r.Runs) == 0 || sec-r.LastSent >= 300 {
			r.Sessions++
			if len(r.Runs) >= 8 {
				r.Runs = r.Runs[len(r.Runs)-7:]
			}
			r.Runs = append(r.Runs, SendingRun{Start: sec})
		}
		latest := &r.Runs[len(r.Runs)-1]
		latest.End = sec
		latest.Bytes += n
		r.LastSent = sec
		r.Sent += n
		r.pendingUp += n
	} else {
		r.LastReceived = sec
		r.Received += n
		r.pendingDown += n
	}
	l.dirty = true
}

// The library exposes sent payload counters but no sent-piece callback.
// Allocate only observed deltas, in request order. Reordering, rejected requests
// and late cancels make the outbound file attribution an estimate.
func (p *peerFlow) allocate(n int64, credit func(block)) int64 {
	for n > 0 && len(p.queue) > 0 {
		b := &p.queue[0]
		take := min(b.length, n)
		credit(block{b.offset, take})
		b.offset += take
		b.length -= take
		n -= take
		if b.length == 0 {
			p.queue = p.queue[1:]
		}
	}
	return n
}

// Caller holds mu. Requests do not count until backed by payload counters.
func (l *deliveryLog) account(pc *torrent.PeerConn, p *peerFlow, sent int64, now time.Time) {
	left := p.allocate(sent-p.credited, func(b block) { l.credit(pc.Torrent(), p.endpoint, b, true, now) })
	if left > 0 {
		l.limited = true
	}
	p.credited = sent
}

func (l *deliveryLog) sample(now time.Time) {
	l.mu.Lock()
	dt := now.Sub(l.last).Seconds()
	if dt <= 0 {
		l.mu.Unlock()
		return
	}
	l.last = now
	list := make(map[*torrent.PeerConn]bool, len(l.peers))
	for pc, p := range l.peers {
		list[pc] = p.closed
	}
	l.mu.Unlock()
	for pc, closed := range list {
		st := pc.Stats()
		sent, received := st.BytesWrittenData.Int64(), st.BytesReadData.Int64()
		l.mu.Lock()
		p := l.peers[pc]
		p.Up = float64(sent-p.Sent) / dt
		p.Down = float64(received-p.Received) / dt
		l.account(pc, p, sent, now)
		p.Sent = sent
		p.Received = received
		if closed {
			delete(l.peers, pc)
		}
		l.mu.Unlock()
	}
	l.mu.Lock()
	defer l.mu.Unlock()
	cutoff := now.AddDate(0, 0, -6).Format(time.DateOnly)
	for k, r := range l.rows {
		if k.Day < cutoff {
			delete(l.rows, k)
			l.recent.Remove(r.recent)
			l.dirty = true
			continue
		}
		r.Up = float64(r.pendingUp) / dt
		r.Down = float64(r.pendingDown) / dt
		r.pendingUp = 0
		r.pendingDown = 0
	}
}

func (r *Delivery) snapshot() Delivery {
	copyRow := *r
	copyRow.recent = nil
	copyRow.Runs = slices.Clone(r.Runs)
	return copyRow
}

func (e *Engine) DeliverySnapshot() *DeliverySnapshot {
	if e == nil || e.delivery == nil {
		return nil
	}
	l := e.delivery
	l.mu.Lock()
	defer l.mu.Unlock()
	s := &DeliverySnapshot{Rows: make([]Delivery, 0, len(l.rows)), Links: make([]Connection, 0, len(l.peers)), Limited: l.limited, Unsaved: l.unsaved}
	for _, r := range l.rows {
		s.Rows = append(s.Rows, r.snapshot())
	}
	for _, p := range l.peers {
		if !p.closed {
			s.Links = append(s.Links, p.Connection)
		}
	}
	return s
}

type deliveryState struct {
	Key     [32]byte
	Rows    []Delivery
	Limited bool
}

func openDelivery(path string) *deliveryLog {
	now := time.Now().UTC()
	l := &deliveryLog{
		path: path, last: now,
		drain: make(chan *torrent.PeerConn, 64),
		rows:  make(map[deliveryKey]*Delivery),
		peers: make(map[*torrent.PeerConn]*peerFlow),
		stop:  make(chan struct{}), done: make(chan struct{}),
	}
	rand.Read(l.key[:])
	if fi, err := os.Lstat(path); err == nil && fi.Mode().IsRegular() && fi.Size() < 32<<20 {
		var state deliveryState
		if data, err := os.ReadFile(path); err == nil && json.Unmarshal(data, &state) == nil && state.Key != [32]byte{} {
			l.key = state.Key
			l.limited = state.Limited
			for _, r := range state.Rows {
				if r.Day >= now.AddDate(0, 0, -6).Format(time.DateOnly) && r.Day <= now.Format(time.DateOnly) && len(l.rows) < maxDeliveries {
					r.Up = 0
					r.Down = 0
					if l.rows[r.deliveryKey] != nil {
						continue
					}
					r.recent = l.recent.PushBack(r.deliveryKey)
					l.rows[r.deliveryKey] = &r
				} else {
					l.dirty = true
				}
			}
		}
	}
	return l
}

func (l *deliveryLog) flush() {
	l.mu.Lock()
	if !l.dirty {
		l.mu.Unlock()
		return
	}
	state := deliveryState{Rows: make([]Delivery, 0, len(l.rows)), Key: l.key, Limited: l.limited}
	for elem := l.recent.Front(); elem != nil; elem = elem.Next() {
		state.Rows = append(state.Rows, l.rows[elem.Value.(deliveryKey)].snapshot())
	}
	l.dirty = false
	l.mu.Unlock()
	tmp, err := os.CreateTemp(filepath.Dir(l.path), ".delivery-*")
	if err == nil {
		defer os.Remove(tmp.Name())
		err = json.NewEncoder(tmp).Encode(state)
		if ce := tmp.Close(); err == nil {
			err = ce
		}
		if err == nil {
			err = os.Rename(tmp.Name(), l.path)
		}
	}
	l.mu.Lock()
	l.unsaved = err != nil
	l.dirty = l.dirty || l.unsaved
	l.mu.Unlock()
}

func (l *deliveryLog) run() {
	defer close(l.done)
	tick := time.NewTicker(samplePeriod)
	defer tick.Stop()
	save := time.NewTicker(time.Minute)
	defer save.Stop()
	for {
		select {
		case pc := <-l.drain:
			st := pc.Stats()
			l.mu.Lock()
			if p := l.peers[pc]; p != nil {
				l.account(pc, p, st.BytesWrittenData.Int64(), time.Now().UTC())
			}
			l.mu.Unlock()
		case <-tick.C:
			l.sample(time.Now().UTC())
		case <-save.C:
			l.flush()
		case <-l.stop:
			l.sample(time.Now().UTC())
			l.flush()
			return
		}
	}
}

func (delivery *deliveryLog) attach(tc *torrent.ClientConfig) {
	tc.Callbacks.PeerConnAdded = append(tc.Callbacks.PeerConnAdded, delivery.add)
	tc.Callbacks.PeerConnClosed = delivery.closePeer
	tc.Callbacks.ReadMessage = delivery.request
	tc.Callbacks.ReceivedUsefulData = append(tc.Callbacks.ReceivedUsefulData, delivery.receive)
}
