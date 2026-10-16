export const PREFIX = '/muser_faw';
export const CATEGORIES = {
  ai: 'Artificial intelligence', computing: 'Computing', security: 'Security',
  connected: 'Connected world', web: 'The web', eee: 'Electrical & electronic engineering'
};
export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const fail = (status, message) => { throw new HttpError(status, message); };
export const hex = bytes => Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2, '0')).join('');
export const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export const sha256 = async text => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
export function equal(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  let difference = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) difference |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return difference === 0;
}
export async function passwordHash(password, salt, iterations = 100000) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations, hash: 'SHA-256' }, key, 256));
}
function text(value, name, min, max) {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value)) fail(400, `${name}: use ${min}–${max} characters.`);
  return value.trim();
}
function list(value, name, min, max) {
  if (!Array.isArray(value) || value.length < min || value.length > max) fail(400, `${name}: use ${min}–${max} items.`);
  return value;
}
function sourceUrl(value) {
  const url = text(value, 'Source URL', 8, 2000);
  try { const parsed = new URL(url); if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password) throw Error(); }
  catch { fail(400, 'Source links must be valid HTTP or HTTPS addresses.'); }
  return url;
}
function image(value, name, inline = false, sectionCount = 1) {
  if (!value || typeof value !== 'object') fail(400, `${name} is required.`);
  // No external image URLs, SVG, raw HTML, file paths or arbitrary repository files.
  const data = text(value.data, `${name} data`, 24, 327680);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data) || data.length % 4) fail(400, 'Invalid image encoding.');
  let bytes; try { bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0)); } catch { fail(400, 'Invalid image encoding.'); }
  if (bytes.length > 245760 || bytes.length < 16) fail(400, 'Each image must be at most 240 KiB.');
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const png = hex(bytes.slice(0, 8)) === '89504e470d0a1a0a';
  const webp = String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
  if (!jpeg && !png && !webp) fail(400, 'Only JPEG, PNG and WebP images are accepted.');
  const width = Number(value.width), height = Number(value.height);
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > 10000 || height > 10000 || width * height > 40000000) fail(400, 'Invalid image dimensions.');
  const normalized = { data, extension: jpeg ? 'jpg' : png ? 'png' : 'webp', width, height,
    alt: text(value.alt, `${name} alternative text`, 3, 300), caption: text(value.caption, `${name} caption / credit`, 3, 700) };
  if (inline) {
    const afterSection = Number(value.afterSection);
    if (!Number.isInteger(afterSection) || afterSection < 0 || afterSection >= sectionCount) fail(400, 'Choose a valid section for each inline image.');
    normalized.afterSection = afterSection;
  }
  return normalized;
}
export function validatePost(value) {
  if (!value || typeof value !== 'object') fail(400, 'A post is required.');
  const title = text(value.title, 'Title', 5, 180);
  const description = text(value.description, 'Summary', 20, 400);
  if (!Object.hasOwn(CATEGORIES, value.category)) fail(400, 'Choose a supported category.');
  const sources = list(value.sources, 'Sources', 1, 20).map((s, i) => ({ id: i + 1,
    title: text(s.title, 'Source title', 3, 300), url: sourceUrl(s.url), publisher: text(s.publisher, 'Publisher', 2, 120) }));
  const sections = list(value.sections, 'Sections', 1, 30).map(s => {
    const ids = [...new Set(list(s.sourceIds, 'Section source numbers', 1, 20))];
    if (ids.some(id => !Number.isInteger(id) || id < 1 || id > sources.length)) fail(400, 'A section refers to a source number that does not exist.');
    return { heading: text(s.heading, 'Section heading', 3, 180), sourceIds: ids,
      paragraphs: list(s.paragraphs, 'Paragraphs', 1, 30).map(p => text(p, 'Paragraph', 10, 6000)) };
  });
  const keywords = list(value.keywords, 'Keywords', 1, 12).map(k => text(k, 'Keyword', 2, 60));
  const takeaways = list(value.takeaways, 'Key takeaways', 1, 6).map(t => text(t, 'Takeaway', 5, 400));
  const cover = image(value.cover, 'Cover image');
  const images = list(value.images || [], 'Inline images', 0, 3).map((im, i) => image(im, `Image ${i + 1}`, true, sections.length));
  const post = { title, description, category: value.category, keywords, takeaways, sources, sections, cover, images };
  if (JSON.stringify(post).length > 1450000) fail(413, 'This post is too large. Use fewer or smaller images.');
  return post;
}
export function articleFiles(row, post, displayName, now) {
  const dir = `blogposts/${row.slug}/`, hero = dir + `images/cover.${post.cover.extension}`;
  const fileImages = [{ path: hero, content: post.cover.data, encoding: 'base64' }];
  const images = post.images.map((im, i) => {
    const src = dir + `images/inline-${i + 1}.${im.extension}`;
    fileImages.push({ path: src, content: im.data, encoding: 'base64' });
    return { src, alt: im.alt, caption: im.caption, width: im.width, height: im.height, afterSection: im.afterSection, kind: 'editor-upload' };
  });
  const article = {
    slug: row.slug, title: post.title, description: post.description, category: post.category,
    keywords: post.keywords, takeaways: post.takeaways, kind: 'explainer', author: displayName,
    publicationChannel: 'restricted-admin', adminOrigin: { postId: row.id, ownerId: row.owner_id },
    editorial: { status: 'editor-authored', humanReviewed: true, assistance: 'Written and uploaded through the restricted editorial desk.' },
    datePublished: row.published_at || now, dateModified: now,
    image: hero, thumbnail: hero, imageAlt: post.cover.alt, imageCaption: post.cover.caption,
    imageWidth: post.cover.width, imageHeight: post.cover.height, images,
    sources: post.sources.map(s => ({ ...s, accessedAt: now.slice(0, 10) })),
    sections: post.sections.map(s => ({ heading: s.heading, paragraphs: s.paragraphs.map(t => ({ text: t, sourceIds: s.sourceIds })) })), faq: []
  };
  return [...fileImages, { path: dir + 'article.json', content: JSON.stringify(article, null, 2) + '\n', encoding: 'utf-8' }];
}
