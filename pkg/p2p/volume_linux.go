package p2p

import (
	"fmt"
	"os"
	"syscall"
)

// Stat only inside the swarm directory. External symlink targets, absent
// files and unsupported backends must not be guessed from the node budget.
func fileVolume(root *os.Root, path string) string {
	if root != nil {
		for _, suffix := range []string{"", ".part"} {
			if fi, err := root.Stat(path + suffix); err == nil && fi.Mode().IsRegular() {
				if st, ok := fi.Sys().(*syscall.Stat_t); ok {
					return fmt.Sprintf("Volume %x", st.Dev)
				}
			}
		}
	}
	return ""
}
