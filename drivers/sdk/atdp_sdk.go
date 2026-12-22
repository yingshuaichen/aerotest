// AeroTest Device Driver Protocol v1 (ATDP v1) — Zero-Dependency Go Single-File SDK & Example.
//
// Byte-exact compatible with `packages/protocol/go/frame.go` (12-byte big-endian header)
// and Stdio NDJSON JSON-RPC 2.0 control plane.
//
// Quick test:
//   go run drivers/sdk/atdp_sdk.go --self-test
//   printf '{"jsonrpc":"2.0","id":1,"method":"handshake","params":{"protocol":"atdp/1"}}\n' | go run drivers/sdk/atdp_sdk.go
//
// License: MIT

package main

import (
	"bufio"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"os"
	"strings"
	"sync"
	"time"
)

const (
	ATDPProtocolV1  = "atdp/1"
	ProtocolVersion = uint8(1)
	FrameHeaderSize = 12
	MaxFrameBytes   = 16 << 20 // 16 MiB
)

// FrameType matches packages/protocol/go/frame.go exactly.
type FrameType uint8

const (
	// Upstream: Driver -> Agent -> Server -> Web
	FrameVideoConfig    FrameType = 0x01
	FrameVideoKeyframe  FrameType = 0x02
	FrameVideoPFrame    FrameType = 0x03
	FrameScreenMeta     FrameType = 0x04
	FrameClipboardEvent FrameType = 0x05
	FramePong           FrameType = 0x06
	FrameVideoJPEG      FrameType = 0x07
	FrameAudioConfig    FrameType = 0x08
	FrameAudioPacket    FrameType = 0x09

	// Downstream: Web -> Server -> Agent -> Driver
	FrameTouchEvent    FrameType = 0x10
	FrameScrollEvent   FrameType = 0x11
	FrameKeyEvent      FrameType = 0x12
	FrameTextInject    FrameType = 0x13
	FrameSetClipboard  FrameType = 0x14
	FrameSetQuality    FrameType = 0x15
	FramePing          FrameType = 0x16
	FrameDeviceCommand FrameType = 0x17
)

type FrameHeader struct {
	Version     uint8
	Type        FrameType
	Flags       uint16
	TimestampUs uint64
}

type ScreenMeta struct {
	Rotation       uint16
	CodedWidth     uint16
	CodedHeight    uint16
	PhysicalWidth  uint16
	PhysicalHeight uint16
}

type TouchEvent struct {
	Action       uint16
	PointerID    uint32
	X            uint16
	Y            uint16
	ScreenWidth  uint16
	ScreenHeight uint16
	Pressure     uint16
}

// EncodeFrame encodes a 12-byte big-endian AeroTest binary frame + payload.
func EncodeFrame(frameType FrameType, flags uint16, timestampUs uint64, payload []byte) []byte {
	buf := make([]byte, FrameHeaderSize+len(payload))
	buf[0] = ProtocolVersion
	buf[1] = uint8(frameType)
	binary.BigEndian.PutUint16(buf[2:4], flags)
	binary.BigEndian.PutUint64(buf[4:12], timestampUs)
	copy(buf[FrameHeaderSize:], payload)
	return buf
}

// DecodeFrame decodes a 12-byte big-endian AeroTest binary frame + payload.
func DecodeFrame(raw []byte) (FrameHeader, []byte, error) {
	if len(raw) < FrameHeaderSize {
		return FrameHeader{}, nil, errors.New("binary frame shorter than 12-byte header")
	}
	if raw[0] != ProtocolVersion {
		return FrameHeader{}, nil, fmt.Errorf("unsupported binary frame protocol version: %d", raw[0])
	}
	hdr := FrameHeader{
		Version:     raw[0],
		Type:        FrameType(raw[1]),
		Flags:       binary.BigEndian.Uint16(raw[2:4]),
		TimestampUs: binary.BigEndian.Uint64(raw[4:12]),
	}
	return hdr, raw[FrameHeaderSize:], nil
}

func EncodeScreenMetaFrame(tsUs uint64, meta ScreenMeta) []byte {
	var pl [8]byte
	binary.BigEndian.PutUint16(pl[0:2], meta.CodedWidth)
	binary.BigEndian.PutUint16(pl[2:4], meta.CodedHeight)
	binary.BigEndian.PutUint16(pl[4:6], meta.PhysicalWidth)
	binary.BigEndian.PutUint16(pl[6:8], meta.PhysicalHeight)
	return EncodeFrame(FrameScreenMeta, meta.Rotation, tsUs, pl[:])
}

func EncodeJPEGFrame(tsUs uint64, jpegBytes []byte) []byte {
	return EncodeFrame(FrameVideoJPEG, 0, tsUs, jpegBytes)
}

func EncodeTouchFrame(tsUs uint64, ev TouchEvent) []byte {
	var pl [14]byte
	binary.BigEndian.PutUint32(pl[0:4], ev.PointerID)
	binary.BigEndian.PutUint16(pl[4:6], ev.X)
	binary.BigEndian.PutUint16(pl[6:8], ev.Y)
	binary.BigEndian.PutUint16(pl[8:10], ev.ScreenWidth)
	binary.BigEndian.PutUint16(pl[10:12], ev.ScreenHeight)
	binary.BigEndian.PutUint16(pl[12:14], ev.Pressure)
	return EncodeFrame(FrameTouchEvent, ev.Action, tsUs, pl[:])
}

// StreamSocketClient writes 4-byte BE length-prefixed AeroTest binary frames to loopback TCP.
type StreamSocketClient struct {
	conn net.Conn
	mu   sync.Mutex
}

func DialLoopbackStream(streamAddr string, timeout time.Duration) (*StreamSocketClient, error) {
	host, _, err := net.SplitHostPort(streamAddr)
	if err != nil {
		return nil, fmt.Errorf("invalid streamAddr %q: %w", streamAddr, err)
	}
	hostLower := strings.ToLower(strings.TrimSpace(host))
	if hostLower != "127.0.0.1" && hostLower != "localhost" && hostLower != "::1" {
		return nil, fmt.Errorf("non-loopback streamAddr rejected: %q", streamAddr)
	}
	conn, err := net.DialTimeout("tcp", streamAddr, timeout)
	if err != nil {
		return nil, err
	}
	if tcp, ok := conn.(*net.TCPConn); ok {
		_ = tcp.SetNoDelay(true)
	}
	return &StreamSocketClient{conn: conn}, nil
}

func (c *StreamSocketClient) SendFrame(frame []byte) error {
	if len(frame) < FrameHeaderSize || len(frame) > MaxFrameBytes {
		return fmt.Errorf("frame length out of range: %d", len(frame))
	}
	var lenBuf [4]byte
	binary.BigEndian.PutUint32(lenBuf[:], uint32(len(frame)))
	c.mu.Lock()
	defer c.mu.Unlock()
	if _, err := c.conn.Write(lenBuf[:]); err != nil {
		return err
	}
	_, err := c.conn.Write(frame)
	return err
}

func (c *StreamSocketClient) Close() error { return c.conn.Close() }

// --- Minimal Stdio NDJSON JSON-RPC 2.0 Host ---

type rpcRequest struct {
	JSONRPC string          `json:"jsonrpc"`
	ID      json.RawMessage `json:"id,omitempty"`
	Method  string          `json:"method"`
	Params  json.RawMessage `json:"params,omitempty"`
}

type rpcError struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
}

type rpcResponse struct {
	JSONRPC string          `json:"jsonrpc"`
	ID      json.RawMessage `json:"id"`
	Result  any             `json:"result,omitempty"`
	Error   *rpcError       `json:"error,omitempty"`
}

type ATDPServer struct {
	DriverID     string
	Name         string
	Version      string
	Capabilities []string
	StartedAt    time.Time
	handlers     map[string]func(json.RawMessage) (any, error)
}

func NewATDPServer(driverID, name, version string, capabilities []string) *ATDPServer {
	s := &ATDPServer{
		DriverID:     driverID,
		Name:         name,
		Version:      version,
		Capabilities: capabilities,
		StartedAt:    time.Now(),
		handlers:     make(map[string]func(json.RawMessage) (any, error)),
	}
	s.Handle("handshake", func(_ json.RawMessage) (any, error) {
		return map[string]any{
			"protocol":     ATDPProtocolV1,
			"driverId":     s.DriverID,
			"driverName":   s.Name,
			"name":         s.Name,
			"version":      s.Version,
			"capabilities": s.Capabilities,
			"pid":          os.Getpid(),
		}, nil
	})
	s.Handle("health", func(_ json.RawMessage) (any, error) {
		return map[string]any{
			"ok":             true,
			"status":         "healthy",
			"timestamp":      time.Now().UnixMilli(),
			"activeSessions": 0,
			"uptimeSec":      int(time.Since(s.StartedAt).Seconds()),
		}, nil
	})
	return s
}

func (s *ATDPServer) Handle(method string, fn func(json.RawMessage) (any, error)) {
	s.handlers[method] = fn
}

func (s *ATDPServer) ServeStdio() error {
	scanner := bufio.NewScanner(os.Stdin)
	scanner.Buffer(make([]byte, 64*1024), 4*1024*1024)
	enc := json.NewEncoder(os.Stdout)

	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" {
			continue
		}
		var req rpcRequest
		if err := json.Unmarshal([]byte(line), &req); err != nil {
			_ = enc.Encode(rpcResponse{JSONRPC: "2.0", ID: json.RawMessage("null"), Error: &rpcError{Code: -32700, Message: err.Error()}})
			continue
		}
		fn, ok := s.handlers[req.Method]
		if !ok {
			if len(req.ID) > 0 {
				_ = enc.Encode(rpcResponse{JSONRPC: "2.0", ID: req.ID, Error: &rpcError{Code: -32601, Message: "method not found: " + req.Method}})
			}
			continue
		}
		res, err := fn(req.Params)
		if len(req.ID) == 0 {
			continue
		}
		if err != nil {
			_ = enc.Encode(rpcResponse{JSONRPC: "2.0", ID: req.ID, Error: &rpcError{Code: -32603, Message: err.Error()}})
			continue
		}
		_ = enc.Encode(rpcResponse{JSONRPC: "2.0", ID: req.ID, Result: res})
	}
	return scanner.Err()
}

func runSelfTest() error {
	meta := EncodeScreenMetaFrame(1_000_000, ScreenMeta{
		Rotation: 90, CodedWidth: 576, CodedHeight: 1440, PhysicalWidth: 576, PhysicalHeight: 1440,
	})
	if got := hex.EncodeToString(meta); got != "0104005a00000000000f4240024005a0024005a0" {
		return fmt.Errorf("ScreenMeta golden vector mismatch: got %s", got)
	}
	touch := EncodeTouchFrame(2_000_000, TouchEvent{
		Action: 0, PointerID: 1, X: 288, Y: 720, ScreenWidth: 576, ScreenHeight: 1440, Pressure: 65535,
	})
	if got := hex.EncodeToString(touch); got != "0110000000000000001e848000000001012002d0024005a0ffff" {
		return fmt.Errorf("TouchEvent golden vector mismatch: got %s", got)
	}
	return nil
}

func main() {
	if len(os.Args) > 1 && os.Args[1] == "--self-test" {
		if err := runSelfTest(); err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
		fmt.Println("atdp_sdk.go golden vectors OK")
		return
	}

	srv := NewATDPServer("driver-go-starter", "ATDP v1 Go Reference Driver", "1.0.0", []string{"discover"})
	srv.Handle("discover", func(_ json.RawMessage) (any, error) {
		return map[string]any{
			"devices": []map[string]any{
				{
					"serial":         "go-starter-001",
					"platform":       "custom",
					"connectionType": "virtual",
					"brand":          "AeroTest",
					"model":          "Go Reference Device",
					"osVersion":      "1.0",
					"width":          720,
					"height":         1280,
					"battery":        100,
					"state":          "IDLE",
				},
			},
		}, nil
	})
	if err := srv.ServeStdio(); err != nil {
		fmt.Fprintln(os.Stderr, "atdp serve error:", err)
		os.Exit(1)
	}
}
