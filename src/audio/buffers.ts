/** Static audio files (bgm.mp3, combo tiers): fetched once, decoded to AudioBuffers, silent on any failure. */
export interface Loader {
  fetch(url: string): Promise<{ ok: boolean; headers: { get(k: string): string | null }; arrayBuffer(): Promise<ArrayBuffer> }>;
  decode(data: ArrayBuffer): Promise<AudioBuffer>;
}

/** Resolves with the decoded buffer, or null on 404, an HTML fallback page, a network error or a decode error. Never rejects. */
export async function loadBuffer(io: Loader, url: string): Promise<AudioBuffer | null> {
  try {
    const res = await io.fetch(url);
    if (!res.ok) return null;
    const type = res.headers.get('content-type') ?? '';
    if (type.includes('text/html')) return null; // dev/preview servers answer a missing file with index.html
    return await io.decode(await res.arrayBuffer());
  } catch {
    return null;
  }
}

export const ioFor = (ctx: BaseAudioContext): Loader => ({
  fetch: (u) => fetch(u),
  decode: (d) => ctx.decodeAudioData(d),
});

const base = (): string => (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
export const audioUrl = (path: string): string => `${base()}audio/${path}`;
