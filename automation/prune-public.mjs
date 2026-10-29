/** Remove only previously registered, recognizably generated HTML no longer built.
 * Never remove source article JSON/images, arbitrary paths, or unrecognized hand-written pages. */
import fs from 'node:fs';
import path from 'node:path';
export function prunePublic(root, previous, current) {
  const keep = new Set(current), removed = [];
  for (const rel of previous) {
    if (typeof rel !== 'string' || keep.has(rel) || !/^(?:blogposts|posts|topics|articles|author|about|editorial|privacy|terms|contact|updates|students|404)\/(?:[a-z0-9-]+\/)*index\.html$/.test(rel)) continue;
    const file = path.join(root, rel);
    // Both parent directories and the file must be real, contained files, never links.
    if (!fs.existsSync(file) || fs.lstatSync(file).isSymbolicLink() || !fs.realpathSync(file).startsWith(fs.realpathSync(root) + path.sep)) continue;
    if (!fs.readFileSync(file, 'utf8').includes('data-design-release="')) continue;
    fs.unlinkSync(file);removed.push(rel);
  }
  return removed;
}
