export const isConnected: (p0: Status) => boolean;

export const isConnecting: (p0: Status) => boolean;

export const isTerminal: (p0: Status) => boolean;

export const toString: (p0: Status) => string;

export type Status = { readonly $: 'Connecting' } | { readonly $: 'Connected'; readonly a: string; readonly b: string } | { readonly $: 'Disconnecting' } | { readonly $: 'Disconnected'; readonly a: CloseCode; readonly b: string } | { readonly $: 'Reconnecting'; readonly a: { readonly attempt: number; readonly disconnectedAt: number; readonly nextRetryMs: number } } | { readonly $: 'ReconnectFailed' } | { readonly $: 'QueueOverflow'; readonly a: Status };

export type ReconnectingInfo = { readonly attempt: number; readonly disconnectedAt: number; readonly nextRetryMs: number };

