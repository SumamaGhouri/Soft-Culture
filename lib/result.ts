export type Result = { ok: true; message?: string } | { ok: false; error: string };
export const ok = (message?: string): Result => ({ ok: true, message });
export const fail = (error: string): Result => ({ ok: false, error });
