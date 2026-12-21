/** Early, field-specific diagnostics for the same article bundles the publisher writes. */
import fs from 'node:fs';
import path from 'node:path';
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function rejectSymlinks(root) {
  if (!fs.existsSync(root)) return;
  for (const e of fs.readdirSync(root, {withFileTypes:true})) {
    const file = path.join(root, e.name);
    if (e.isSymbolicLink()) throw Error(`Source symlink is not publishable: ${file}`);
    if (e.isDirectory()) rejectSymlinks(file);
  }
}
export function validateArticle(p, file, categories) {
  const fail = (field, expected) => {throw Error(`${file}: ${field}: ${expected}`);};
  if (!p || typeof p !== 'object' || Array.isArray(p)) fail('article', 'expected a JSON object');
  for (const key of ['slug', 'publicSlug']) {
    if (key === 'publicSlug' && p[key] === undefined) continue;
    if (typeof p[key] !== 'string' || !slug.test(p[key]) || (key === 'publicSlug' && p[key].length > 100)) fail(key, 'expected a lowercase hyphenated route');
  }
  if (p.redirectTo !== undefined && (typeof p.redirectTo !== 'string' || !slug.test(p.redirectTo) || p.redirectTo === p.slug)) fail('redirectTo', 'expected a different lowercase article slug');
  if (p.slug !== path.basename(path.dirname(file))) fail('slug', 'must match the source bundle directory');
  if (!Object.hasOwn(categories, p.category)) fail('category', 'expected a configured topic key');
  for (const key of ['title', 'description', 'image', 'thumbnail']) if (typeof p[key] !== 'string' || !p[key].trim()) fail(key, 'expected a nonempty string');
  for (const key of ['sections', 'sources']) if (!Array.isArray(p[key]) || !p[key].length) fail(key, 'expected a nonempty array');
  // Inline images are optional; the cover and thumbnail remain required above.
  if (!Array.isArray(p.images)) fail('images', 'expected an array (which may be empty)');
  const ids = new Set();
  for (const [i, source] of p.sources.entries()) {
    if (!source || !((typeof source.id === 'string' && source.id.trim()) || (Number.isInteger(source.id) && source.id > 0)) || ids.has(source.id)) fail(`sources[${i}].id`, 'expected a unique nonempty ID');
    ids.add(source.id);
    try {const u = new URL(source.url); if (!['https:', 'http:'].includes(u.protocol) || u.username || u.password) throw Error();} catch {fail(`sources[${i}].url`, 'expected a public HTTP(S) source URL');}
  }
  for (const [i, section] of p.sections.entries()) {
    if (!section || typeof section.heading !== 'string' || !section.heading.trim()) fail(`sections[${i}].heading`, 'expected a nonempty string');
    if (!Array.isArray(section.paragraphs) || !section.paragraphs.length) fail(`sections[${i}].paragraphs`, 'expected a nonempty array');
    for (const [j, para] of section.paragraphs.entries()) if (!para || typeof para.text !== 'string' || !para.text.trim() || !Array.isArray(para.sourceIds) || !para.sourceIds.length || para.sourceIds.some(id => !ids.has(id))) fail(`sections[${i}].paragraphs[${j}]`, 'expected text and valid sourceIds');
  }
  for (const [i, image] of p.images.entries()) if (!image || typeof image.src !== 'string') fail(`images[${i}].src`, 'expected an image path');
  for (const key of ['datePublished', 'dateModified']) if (typeof p[key] !== 'string' || !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(p[key]) || !Number.isFinite(Date.parse(p[key]))) fail(key, 'expected an ISO datetime with timezone');
}
