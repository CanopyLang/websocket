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

## License

BSD-3-Clause
