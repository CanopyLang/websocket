export const decodeTextMessage: (p0: Decoder<A>, p1: MessageEvent) => { readonly $: 'Ok'; readonly a: A } | { readonly $: 'Err'; readonly a: string };

export const defaultBackoff: { readonly initialDelay: number; readonly initialJitter: { readonly $: 'Just'; readonly a: number } | { readonly $: 'Nothing' }; readonly maxAttempts: { readonly $: 'Just'; readonly a: number } | { readonly $: 'Nothing' }; readonly maxDelay: number; readonly minUptime: number; readonly multiplier: number };

export const defaultHeartbeat: { readonly expectPong: boolean; readonly interval: number; readonly message: string; readonly pongMessage: string; readonly pongTimeout: number };

export const defaultQueue: { readonly capacity: number; readonly strategy: QueueOverflowStrategy };

export const isEffectivelyTerminal: (p0: ReconnectPolicy, p1: Status) => boolean;

export const nextDelay: (p0: { readonly initialDelay: number; readonly initialJitter: { readonly $: 'Just'; readonly a: number } | { readonly $: 'Nothing' }; readonly maxAttempts: { readonly $: 'Just'; readonly a: number } | { readonly $: 'Nothing' }; readonly maxDelay: number; readonly minUptime: number; readonly multiplier: number }, p1: number) => number;

export const nextDelayWithJitter: (p0: { readonly initialDelay: number; readonly initialJitter: { readonly $: 'Just'; readonly a: number } | { readonly $: 'Nothing' }; readonly maxAttempts: { readonly $: 'Just'; readonly a: number } | { readonly $: 'Nothing' }; readonly maxDelay: number; readonly minUptime: number; readonly multiplier: number }, p1: number, p2: number) => number;

export const shouldReconnect: (p0: ReconnectPolicy, p1: CloseCode, p2: number) => boolean;

export type MessageEvent = { readonly $: 'TextMessage'; readonly a: string } | { readonly $: 'BinaryMessage'; readonly a: Bytes };

export type QueueOverflowStrategy = { readonly $: 'DropOldest' } | { readonly $: 'DropNewest' } | { readonly $: 'DropAll' };

export type ReconnectPolicy = { readonly $: 'NoReconnect' } | { readonly $: 'ReconnectWithBackoff'; readonly a: { readonly initialDelay: number; readonly initialJitter: { readonly $: 'Just'; readonly a: number } | { readonly $: 'Nothing' }; readonly maxAttempts: { readonly $: 'Just'; readonly a: number } | { readonly $: 'Nothing' }; readonly maxDelay: number; readonly minUptime: number; readonly multiplier: number } };

export type BackoffConfig = { readonly initialDelay: number; readonly initialJitter: { readonly $: 'Just'; readonly a: number } | { readonly $: 'Nothing' }; readonly maxAttempts: { readonly $: 'Just'; readonly a: number } | { readonly $: 'Nothing' }; readonly maxDelay: number; readonly minUptime: number; readonly multiplier: number };

export type Config<MSG> = { readonly connectionTimeout: { readonly $: 'Just'; readonly a: number } | { readonly $: 'Nothing' }; readonly heartbeat: { readonly $: 'Just'; readonly a: { readonly expectPong: boolean; readonly interval: number; readonly message: string; readonly pongMessage: string; readonly pongTimeout: number } } | { readonly $: 'Nothing' }; readonly onMessage: (p0: MessageEvent) => MSG; readonly onStatus: (p0: Status) => MSG; readonly protocols: ReadonlyArray<string>; readonly queue: { readonly capacity: number; readonly strategy: QueueOverflowStrategy }; readonly reconnect: ReconnectPolicy; readonly url: string };

export type Heartbeat = { readonly expectPong: boolean; readonly interval: number; readonly message: string; readonly pongMessage: string; readonly pongTimeout: number };

export type QueueConfig = { readonly capacity: number; readonly strategy: QueueOverflowStrategy };

