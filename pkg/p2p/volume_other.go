//go:build !linux

package p2p

import "os"

func fileVolume(*os.Root, string) string { return "" }
