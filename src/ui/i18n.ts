import { fillTemplate, getData, type LocaleTree } from '../data';

function lookup(path: string): string | string[] | LocaleTree | undefined {
  let node: string | string[] | LocaleTree | undefined = getData().locale;
  for (const key of path.split('.')) {
    if (!node || typeof node === 'string' || Array.isArray(node)) return undefined;
    node = node[key];
  }
  return node;
}

/** UI text from src/locales/vi.json, `{param}` filled. Missing keys return the path so they show up in review. */
export function t(path: string, params?: Record<string, string | number>): string {
  const v = lookup(path);
  return typeof v === 'string' ? fillTemplate(v, params) : path;
}

/** A string list from the locale file (option labels, tutorial lines). */
export function tList(path: string): string[] {
  const v = lookup(path);
  return Array.isArray(v) ? v : [];
}
