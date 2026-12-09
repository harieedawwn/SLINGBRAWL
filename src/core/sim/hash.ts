import type { Snapshot } from './types';

/** FNV-1a over the JSON of a snapshot; equal states give equal hashes. */
export function hashSnapshot(snap: Snapshot): string {
  const str = JSON.stringify(snap);
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
