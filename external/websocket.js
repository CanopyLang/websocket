// Canopy WebSocket FFI — WebSocket lifecycle management
//
// Imported in WebSocket module via:
//   foreign import javascript "external/websocket.js" as WebSocketFFI


// ============================================================================
// CONNECTION MANAGEMENT
// ============================================================================


/**
 * Open a WebSocket connection.
 * Returns a Task that succeeds with a connection handle.
 * The handle is an opaque JS object with {ws, url, timers}.
 *
 * `connectionTimeoutMs` — if > 0, a timer fires this many ms after the
 * WebSocket constructor returns. If the connection has not opened by then,
 * the socket is force-closed and a ConnectError self-message is sent.
 * Pass 0 for no timeout.
 *
 * @canopy-type String -> List String -> (Json.Decode.Value -> a) -> Float -> b
 * @name connect
 */
var connect = F4(function(url, protocols, sendToSelf, connectionTimeoutMs) {
	return _Scheduler_binding(function(callback) {
		try {
			var protocolArray = _List_toArray(protocols);
			var ws = protocolArray.length > 0
				? new WebSocket(url, protocolArray)
				: new WebSocket(url);

			ws.binaryType = 'arraybuffer';

			var handle = {
				ws: ws,
				url: url,
				timers: {},
				closed: false
			};

			// Install connection handshake timeout. If the server accepts TCP but
			// never completes the WebSocket upgrade, this prevents hanging forever.
			if (connectionTimeoutMs > 0) {
				handle.timers.connectTimeout = setTimeout(function() {
					if (!handle.closed) {
						handle.closed = true;
						ws.onopen = null;
						ws.onclose = null;
						ws.onerror = null;
						try { ws.close(); } catch(e) {}
						_Scheduler_rawSpawn(sendToSelf(
							_Json_wrap({ $: 'ConnectError', a: 'connection timeout' })
						));
					}
				}, connectionTimeoutMs);
			}

			ws.onopen = function() {
				// Cancel the handshake timeout — connection succeeded.
				if (handle.timers.connectTimeout) {
					clearTimeout(handle.timers.connectTimeout);
					delete handle.timers.connectTimeout;
				}
				var protocol = ws.protocol || '';
				var extensions = ws.extensions || '';
				_Scheduler_rawSpawn(sendToSelf(
					_Json_wrap({ $: 'Open', a: protocol, b: extensions })
				));
			};

			ws.onmessage = function(event) {
				if (typeof event.data === 'string') {
					_Scheduler_rawSpawn(sendToSelf(
						_Json_wrap({ $: 'Message', a: { $: 'TextMessage', a: event.data } })
					));
				} else {
					// event.data is an ArrayBuffer (ws.binaryType === 'arraybuffer').
					// Wrap in a DataView — the runtime representation of the Bytes type.
					var dv = new DataView(event.data);
					_Scheduler_rawSpawn(sendToSelf(
						_Json_wrap({ $: 'Message', a: { $: 'BinaryMessage', a: dv } })
					));
				}
			};

			ws.onclose = function(event) {
				handle.closed = true;
				_Scheduler_rawSpawn(sendToSelf(
					_Json_wrap({
						$: 'Close',
						a: event.code,
						b: event.reason || ''
					})
				));
			};

			ws.onerror = function() {
				// Error events don't carry useful info; the close event follows.
				// Connection errors surface via onclose with code 1006.
			};

			callback(_Scheduler_succeed(handle));
		} catch (e) {
			// Construction itself threw — invalid URL, security policy, etc.
			// Send a synthetic ConnectError self-message so the effect manager
			// can surface the failure through onStatus instead of silently
			// dropping into a null handle that will never fire events.
			_Scheduler_rawSpawn(sendToSelf(
				_Json_wrap({ $: 'ConnectError', a: e.message || String(e) })
			));
			callback(_Scheduler_succeed({ ws: null, url: url, timers: {}, closed: true, failed: true }));
		}
	});
});


/**
 * Send a text message on an open connection.
 * Returns a Task that succeeds with () or fails silently if not connected.
 *
 * @canopy-type a -> String -> Task Never ()
 * @name sendText
 */
var sendText = F2(function(handle, message) {
	return _Scheduler_binding(function(callback) {
		try {
			if (handle && handle.ws && handle.ws.readyState === 1) {
				handle.ws.send(message);
			}
		} catch (e) {
			// Silently ignore send errors
		}
		callback(_Scheduler_succeed(_Utils_Tuple0));
	});
});


/**
 * Send a binary message (Bytes) on an open connection.
 *
 * `bytes` is a DataView (the runtime representation of the Bytes type).
 * Bytes.buffer extracts the underlying ArrayBuffer for ws.send().
 * No per-byte validation is needed — the Bytes type guarantees validity.
 *
 * @canopy-type a -> Bytes -> Task Never ()
 * @name sendBinary
 */
var sendBinary = F2(function(handle, bytes) {
	return _Scheduler_binding(function(callback) {
		try {
			if (handle && handle.ws && handle.ws.readyState === 1) {
				handle.ws.send(bytes.buffer);
			}
		} catch (e) {
			// Silently ignore send errors
		}
		callback(_Scheduler_succeed(_Utils_Tuple0));
	});
});


/**
 * Close a WebSocket connection with a code and reason.
 *
 * @canopy-type a -> Int -> String -> Task Never ()
 * @name closeConnection
 */
var closeConnection = F3(function(handle, code, reason) {
	return _Scheduler_binding(function(callback) {
		try {
			if (handle && handle.ws && !handle.closed) {
				handle.closed = true;
				// Clear all timers
				for (var key in handle.timers) {
					clearTimeout(handle.timers[key]);
					clearInterval(handle.timers[key]);
				}
				handle.timers = {};
				handle.ws.close(code, reason);
			}
		} catch (e) {
			// Ignore close errors
		}
		callback(_Scheduler_succeed(_Utils_Tuple0));
	});
});


/**
 * Destroy a connection handle, forcefully cleaning up all resources.
 *
 * @canopy-type a -> Task Never ()
 * @name destroy
 */
var destroy = function(handle) {
	return _Scheduler_binding(function(callback) {
		try {
			if (handle) {
				handle.closed = true;
				for (var key in handle.timers) {
					clearTimeout(handle.timers[key]);
					clearInterval(handle.timers[key]);
				}
				handle.timers = {};
				if (handle.ws) {
					handle.ws.onopen = null;
					handle.ws.onmessage = null;
					handle.ws.onclose = null;
					handle.ws.onerror = null;
					handle._originalOnMessage = undefined;
					try { handle.ws.close(); } catch(e) {}
				}
			}
		} catch (e) {
			// Ignore cleanup errors
		}
		callback(_Scheduler_succeed(_Utils_Tuple0));
	});
};


/**
 * Schedule a delayed task. Returns a timer ID.
 *
 * @canopy-type Float -> Task Never () -> Task Never ()
 * @name delay
 */
var delay = F2(function(ms, task) {
	return _Scheduler_binding(function(callback) {
		var id = setTimeout(function() {
			_Scheduler_rawSpawn(task);
		}, ms);
		callback(_Scheduler_succeed(_Utils_Tuple0));
	});
});


/**
 * Start a heartbeat interval on a connection handle.
 * Sends the given ping message at the given interval.
 *
 * When `expectPong` is true and a `pongMessage` is provided, the heartbeat
 * implementation tracks the last pong time. If `pongTimeout` ms elapses
 * after sending a ping without receiving the pong, the connection is closed
 * with code 1001 (Going Away) to trigger reconnection.
 *
 * @canopy-type a -> Float -> String -> Task Never ()
 * @name startHeartbeat
 */
var startHeartbeat = F3(function(handle, interval, message) {
	return _Scheduler_binding(function(callback) {
		if (handle && handle.ws) {
			if (handle.timers.heartbeat) {
				clearInterval(handle.timers.heartbeat);
			}
			handle.timers.heartbeat = setInterval(function() {
				try {
					if (handle.ws && handle.ws.readyState === 1) {
						handle.ws.send(message);
					}
				} catch (e) {
					// Ignore
				}
			}, interval);
		}
		callback(_Scheduler_succeed(_Utils_Tuple0));
	});
});


/**
 * Start a heartbeat interval with pong expectation.
 * Sends ping at `interval` ms. If `expectPong` is true, starts a
 * `pongTimeout` timer after each ping. If the pong message is not received
 * before the timeout, the connection is forcibly closed with code 1001 to
 * trigger reconnection.
 *
 * @canopy-type a -> Float -> String -> Bool -> String -> Float -> Task Never ()
 * @name startHeartbeatWithPong
 */
var startHeartbeatWithPong = F6(function(handle, interval, pingMessage, expectPong, pongMessage, pongTimeout) {
	return _Scheduler_binding(function(callback) {
		if (!handle || !handle.ws) {
			callback(_Scheduler_succeed(_Utils_Tuple0));
			return;
		}

		// Clear any existing heartbeat
		if (handle.timers.heartbeat) {
			clearInterval(handle.timers.heartbeat);
		}
		if (handle.timers.pongTimeout) {
			clearTimeout(handle.timers.pongTimeout);
			delete handle.timers.pongTimeout;
		}

		handle.lastPong = Date.now();

		if (expectPong) {
			// Restore the original handler before reinstalling to support config
			// updates without unbounded wrapper nesting. On the first install
			// _originalOnMessage is undefined, so onmessage is used as-is.
			if (handle._originalOnMessage !== undefined) {
				handle.ws.onmessage = handle._originalOnMessage;
			}
			var originalOnMessage = handle.ws.onmessage;
			handle._originalOnMessage = originalOnMessage;
			handle.timers.pongInstalled = true;
			handle.ws.onmessage = function(event) {
				if (typeof event.data === 'string' && event.data === pongMessage) {
					handle.lastPong = Date.now();
					if (handle.timers.pongTimeout) {
						clearTimeout(handle.timers.pongTimeout);
						delete handle.timers.pongTimeout;
					}
				} else if (originalOnMessage) {
					try {
						originalOnMessage(event);
					} catch(e) {
						// Canopy runtime handles JS exceptions; do not rethrow
					}
				}
			};
		}

		handle.timers.heartbeat = setInterval(function() {
			try {
				if (handle.ws && handle.ws.readyState === 1) {
					handle.ws.send(pingMessage);

					if (expectPong) {
						// Set pong timeout: if pong not received within pongTimeout ms, close
						handle.timers.pongTimeout = setTimeout(function() {
							if (handle.ws && handle.ws.readyState === 1) {
								try {
									handle.ws.close(1001, 'pong timeout');
								} catch (e) {}
							}
						}, pongTimeout);
					}
				}
			} catch (e) {
				// Ignore send errors
			}
		}, interval);

		callback(_Scheduler_succeed(_Utils_Tuple0));
	});
});


/**
 * Stop the heartbeat interval on a connection handle.
 *
 * @canopy-type a -> Task Never ()
 * @name stopHeartbeat
 */
var stopHeartbeat = function(handle) {
	return _Scheduler_binding(function(callback) {
		if (handle && handle.timers && handle.timers.heartbeat) {
			clearInterval(handle.timers.heartbeat);
			delete handle.timers.heartbeat;
		}
		if (handle && handle.timers && handle.timers.pongTimeout) {
			clearTimeout(handle.timers.pongTimeout);
			delete handle.timers.pongTimeout;
		}
		callback(_Scheduler_succeed(_Utils_Tuple0));
	});
};


/**
 * Generate a uniformly-distributed random float in [0, 1).
 *
 * Uses Math.random() which is independent of wall-clock time, giving genuine
 * per-client spread even when many clients reconnect simultaneously after a
 * server restart (where all clocks are synchronized and a clock-derived seed
 * would collapse jitter to near zero across the fleet).
 *
 * @canopy-type () -> Task Never Float
 * @name randomFloat
 */
var randomFloat = function(_unit) {
	return _Scheduler_binding(function(callback) {
		callback(_Scheduler_succeed(Math.random()));
	});
};


/**
 * Coerce a Json.Decode.Value to Bytes.
 *
 * At runtime, Bytes is a DataView. When a DataView is stored in the
 * self-message envelope and decoded with Json.Decode.value, the result
 * is the same DataView object. This function makes the type explicit
 * for Canopy's type checker without any runtime conversion.
 *
 * @canopy-type Json.Decode.Value -> Bytes
 * @name valueToBytes
 */
var valueToBytes = function(v) { return v; };


/**
 * Decode a self-message event value.
 *
 * @canopy-type Json.Decode.Decoder msg -> Json.Decode.Value -> Maybe msg
 * @name decodeSelfMsg
 */
var decodeSelfMsg = F2(function(decoder, value) {
	var result = _Json_runHelp(decoder, value);
	return _Result_isOk(result) ? _Maybe_Just(result.a) : _Maybe_Nothing;
});
