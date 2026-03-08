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
 * @canopy-type String -> List String -> (Json.Decode.Value -> a) -> b
 * @name connect
 */
var connect = F3(function(url, protocols, sendToSelf) {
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

			ws.onopen = function() {
				var protocol = ws.protocol || '';
				_Scheduler_rawSpawn(sendToSelf(
					_Json_wrap({ $: 'Open', a: protocol })
				));
			};

			ws.onmessage = function(event) {
				if (typeof event.data === 'string') {
					_Scheduler_rawSpawn(sendToSelf(
						_Json_wrap({ $: 'Message', a: { $: 'TextMessage', a: event.data } })
					));
				} else {
					_Scheduler_rawSpawn(sendToSelf(
						_Json_wrap({ $: 'Message', a: { $: 'BinaryMessage' } })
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
				// Error events don't carry useful info; the close event follows
			};

			callback(_Scheduler_succeed(handle));
		} catch (e) {
			callback(_Scheduler_succeed(null));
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
 * Sends the given message at the given interval.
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
		callback(_Scheduler_succeed(_Utils_Tuple0));
	});
};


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
