export const fromInt: (p0: number) => CloseCode;

export const isError: (p0: CloseCode) => boolean;

export const isRecoverable: (p0: CloseCode) => boolean;

export const toInt: (p0: CloseCode) => number;

export const toString: (p0: CloseCode) => string;

export type CloseCode = { readonly $: 'NormalClosure' } | { readonly $: 'GoingAway' } | { readonly $: 'ProtocolError' } | { readonly $: 'UnsupportedData' } | { readonly $: 'AbnormalClosure' } | { readonly $: 'InvalidPayload' } | { readonly $: 'PolicyViolation' } | { readonly $: 'MessageTooBig' } | { readonly $: 'MissingExtension' } | { readonly $: 'InternalError' } | { readonly $: 'ServiceRestart' } | { readonly $: 'TryAgainLater' } | { readonly $: 'BadGateway' } | { readonly $: 'TlsHandshakeFailed' } | { readonly $: 'Unauthorized' } | { readonly $: 'Forbidden' } | { readonly $: 'Timeout' } | { readonly $: 'Custom'; readonly a: number };

