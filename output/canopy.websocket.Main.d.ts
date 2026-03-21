export const main: Program<void, { readonly messages: ReadonlyArray<string>; readonly phase: number; readonly statuses: ReadonlyArray<string> }, Msg>;

export type Model = { readonly messages: ReadonlyArray<string>; readonly phase: number; readonly statuses: ReadonlyArray<string> };

