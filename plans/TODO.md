# canopy/websocket — TODO

## Status: Production Ready (v1.0.0)

WebSocket with effect module, reconnection logic, exponential backoff, heartbeat, RFC 6455 compliance.

---

## Features to Add

- [x] Binary message support (send/receive Bytes) — fixed Array.from decode bug
- [x] Message queuing during reconnection — covers both Connecting and Reconnecting
- [ ] Per-message compression (permessage-deflate)
- [ ] Connection pool — manage multiple WebSocket connections
- [ ] Ping/pong frame handling
- [ ] Subprotocol negotiation
- [ ] Connection metrics (latency, message count, bytes transferred)

---

## Test Improvements

- [ ] Good coverage (4 test files) — maintain for new additions
