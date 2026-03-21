# canopy/websocket

Managed WebSocket client with typed messages, automatic reconnection, and heartbeat support for Canopy applications.

## Overview

This package provides a fully managed WebSocket client as an effect module. Declare subscriptions and the runtime handles connecting, reconnecting, and cleanup automatically.

## Installation

```
canopy install canopy/websocket
```

## Quick Start

```canopy
import WebSocket
import WebSocket.Connection as Connection exposing (MessageEvent(..))
import WebSocket.Status as Status exposing (Status(..))

type Msg
    = StatusChanged Status
    | MessageReceived MessageEvent

subscriptions : Model -> Sub Msg
subscriptions model =
    WebSocket.listen
        { url = "wss://echo.websocket.org"
        , protocols = []
        , reconnect = Connection.ReconnectWithBackoff Connection.defaultBackoff
        , heartbeat = Nothing
        , onStatus = StatusChanged
        , onMessage = MessageReceived
        }

update : Msg -> Model -> ( Model, Cmd Msg )
update msg model =
    case msg of
        StatusChanged status ->
            ( { model | status = status }, Cmd.none )

        MessageReceived (TextMessage text) ->
            ( { model | messages = text :: model.messages }, Cmd.none )

        MessageReceived (BinaryMessage _) ->
            ( model, Cmd.none )
```

## Modules

### WebSocket

The main effect module. Provides subscriptions for receiving messages and commands for sending.

- **`listen`** — Subscribe to a WebSocket connection. Creates the connection if needed, closes it when the subscription is removed.
- **`sendText`** — Send a text message to an open connection.
- **`sendJson`** — Send a JSON-encoded value as a text message.
- **`close`** — Explicitly close a connection with a close code and reason.

### WebSocket.Connection

Configuration types and helpers.

- **`Config`** — Connection configuration record (url, protocols, reconnect policy, heartbeat, callbacks).
- **`MessageEvent`** — `TextMessage String | BinaryMessage (List Int)` — an incoming WebSocket message.
- **`ReconnectPolicy`** — `NoReconnect | ReconnectWithBackoff BackoffConfig`.
- **`BackoffConfig`** — Exponential backoff settings (initialDelay, maxDelay, multiplier, maxAttempts).
- **`Heartbeat`** — Keep-alive ping configuration.
- **`defaultBackoff`** — Sensible production defaults (1s initial, 30s max, 2x multiplier, unlimited attempts by default).
- **`defaultHeartbeat`** — Default ping configuration (30s interval, "ping" message).
- **`nextDelay`** — Calculate reconnection delay for a given attempt.
- **`shouldReconnect`** — Whether to attempt reconnection given policy, close code, and attempt count.
- **`decodeTextMessage`** — Decode a text message using a JSON decoder.

### WebSocket.Status

Connection lifecycle status.

- **`Status`** — `Connecting | Connected String | Disconnecting | Disconnected CloseCode String | Reconnecting Int Float | ReconnectFailed`
- **`isConnected`**, **`isConnecting`**, **`isTerminal`** — Status query helpers.
- **`toString`** — Human-readable status string.

### WebSocket.CloseCode

RFC 6455 close codes modeled as a proper ADT.

- **`CloseCode`** — `NormalClosure | GoingAway | ProtocolError | ... | Custom Int`
- **`fromInt`**, **`toInt`** — Convert between integer codes and the ADT.
- **`isError`**, **`isRecoverable`** — Classification helpers.
- **`toString`** — Human-readable description.

## Reconnection

The package supports automatic reconnection with exponential backoff:

```canopy
reconnectPolicy =
    Connection.ReconnectWithBackoff
        { initialDelay = 1000
        , maxDelay = 30000
        , multiplier = 2.0
        , maxAttempts = Just 10
        }
```

Only recoverable close codes trigger reconnection: abnormal closure, going away (rolling deploys/proxy restarts), internal error, service restart, try again later, bad gateway, and custom codes. Protocol errors and policy violations do not.

## Heartbeat

Keep connections alive through proxies and load balancers:

```canopy
heartbeat =
    Just
        { interval = 30000
        , message = "ping"
        , expectPong = False
        , pongMessage = "pong"
        , pongTimeout = 5000
        }
```

Set `expectPong = True` and configure `pongMessage` to match your server's reply. The connection will close and reconnect if no matching pong is received within `pongTimeout` milliseconds.

## Limitations

### One subscription per URL

`listen` calls sharing the same URL share one underlying WebSocket connection. Only the callbacks registered by the most recent `listen` call for that URL are active. If two components both subscribe to the same URL, the first component's `onMessage` and `onStatus` callbacks are silently replaced by the second. Avoid concurrent subscriptions to the same URL from separate components; instead, centralize that subscription and distribute messages from your model.

### Message queuing

Messages sent while the connection is in `Connecting` or `Reconnecting` states are held in an outbound queue. The queue has configurable capacity and an overflow strategy:

- `DropOldest` — discard the oldest queued message to make room for the new one
- `DropNewest` — discard the incoming message; the queue is unchanged
- `DropAll` — clear the entire queue and discard the incoming message

In `Disconnected`, `ReconnectFailed`, and `Disconnecting` states, messages are dropped immediately without queuing. There is no delivery guarantee across connection loss.

### Heartbeat pong matching

When `expectPong = True`, the runtime compares each incoming message against the configured `pongMessage` string using exact equality. A partial match, a message with extra whitespace, or any other deviation does not reset the pong timer. If your server wraps the pong in a JSON envelope, disable `expectPong` and handle liveness detection in application logic instead.

### Mixed-content blocking

Browsers block `ws://` connections initiated from an HTTPS page under the mixed-content policy. The connection attempt fails immediately, and the browser does not surface a meaningful error event — Canopy receives a generic close event with no actionable close code. Always use `wss://` in production. When testing locally over HTTP, `ws://` is permitted.

### Binary frame typing

Binary frames are delivered as `BinaryMessage (List Int)`, where each `Int` is a byte value in the range 0–255. The browser's WebSocket API presents binary data as either a `Blob` or an `ArrayBuffer` depending on `binaryType`, but Canopy normalises both to `List Int`. There is no way to distinguish the original subtype at the Canopy level.

### No backpressure

The browser's WebSocket send buffer is unbounded from Canopy's perspective. The queue configuration described above applies only to messages waiting for the connection to open — it does not throttle data already handed to the browser. If you send faster than the network can drain, the browser-side buffer will grow without bound. Rate-limit or batch high-frequency sends in application code.

## License

BSD-3-Clause
