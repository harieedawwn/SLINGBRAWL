/** One 24x24 stroke SVG per relic id (file name = id). Inline only; never an image request. */
const files = import.meta.glob('./*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export const RELIC_ICONS: Record<string, string> = {};
for (const [path, svg] of Object.entries(files)) {
  const id = path.replace(/^\.\//, '').replace(/\.svg$/, '');
  RELIC_ICONS[id] = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
}
