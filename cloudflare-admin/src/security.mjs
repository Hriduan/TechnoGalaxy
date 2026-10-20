export const PREFIX = '/muser_faw';
// Per-post safety ceilings; actual counts are selected by the author, not a template quota.
export const CONTENT_LIMITS = Object.freeze({ sources: 100, sections: 100, inlineImages: 20, postBytes: 1450000 });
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
export function image(value, name, inline = false, sectionCount = 1, allowedImages = new Set()) {
  if (!value || typeof value !== 'object') fail(400, `${name} is required.`);
  if (value.existingPath) {
    if (!allowedImages.has(value.existingPath)) fail(403, 'This image does not belong to the imported article.');
    const result = { existingPath: value.existingPath, width: Number(value.width) || 1376, height: Number(value.height) || 768,
      alt: text(value.alt, `${name} alternative text`, 3, 300), caption: text(value.caption, `${name} caption / credit`, 3, 700) };
    if (inline) { const n = Number(value.afterSection); if (!Number.isInteger(n) || n < 0 || n >= sectionCount) fail(400, 'Choose a valid section for the image.'); result.afterSection = n; }
    return result;
  }
  // New files accept only bounded raster image bytes, never URLs or paths.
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
export function validatePost(value, { allowedImages = new Set(), imageLimit = CONTENT_LIMITS.inlineImages, categories = CATEGORIES } = {}) {
  if (!value || typeof value !== 'object') fail(400, 'A post is required.');
  const title = text(value.title, 'Title', 5, 180);
  const description = text(value.description, 'Summary', 20, 400);
  if (!Object.hasOwn(categories, value.category)) fail(400, 'Choose a supported category.');
  const sources = list(value.sources, 'Sources', 1, CONTENT_LIMITS.sources).map((s, i) => ({ id: i + 1,
    title: text(s.title, 'Source title', 3, 300), url: sourceUrl(s.url), publisher: text(s.publisher, 'Publisher', 2, 120) }));
  const sections = list(value.sections, 'Sections', 1, CONTENT_LIMITS.sections).map(s => {
    const ids = [...new Set(list(s.sourceIds, 'Section source numbers', 1, CONTENT_LIMITS.sources))];
    if (ids.some(id => !Number.isInteger(id) || id < 1 || id > sources.length)) fail(400, 'A section refers to a source number that does not exist.');
    const paragraphs = list(s.paragraphs, 'Paragraphs', 1, 30).map(p => text(p, 'Paragraph', 10, 6000));
    const result = { heading: text(s.heading, 'Section heading', 3, 180), sourceIds: ids, paragraphs };
    if (s.paragraphSourceIds?.length) {
      if (s.paragraphSourceIds.length !== paragraphs.length) fail(400, 'Per-paragraph source lines must match the number of paragraphs, or clear that optional field.');
      result.paragraphSourceIds = s.paragraphSourceIds.map(refs => {
        const values = [...new Set(list(refs, 'Paragraph source numbers', 1, CONTENT_LIMITS.sources))];
        if (values.some(id => !Number.isInteger(id) || id < 1 || id > sources.length)) fail(400, 'A paragraph refers to a missing source number.');
        return values;
      });
    }
    return result;
  });
  const keywords = list(value.keywords, 'Keywords', 1, 12).map(k => text(k, 'Keyword', 2, 60));
  const takeaways = list(value.takeaways, 'Key takeaways', 1, 6).map(t => text(t, 'Takeaway', 5, 400));
  const faq = list(value.faq || [], 'FAQ entries', 0, 20).map(f => {
    const ids = [...new Set(list(f.sourceIds, 'FAQ source numbers', 1, CONTENT_LIMITS.sources))];
    if (ids.some(id => !Number.isInteger(id) || id < 1 || id > sources.length)) fail(400, 'An FAQ refers to a missing source number.');
    return { question: text(f.question, 'FAQ question', 3, 300), answer: text(f.answer, 'FAQ answer', 10, 3000), sourceIds: ids };
  });
  const cover = image(value.cover, 'Cover image', false, sections.length, allowedImages);
  const images = list(value.images || [], 'Inline images', 0, imageLimit).map((im, i) => image(im, `Image ${i + 1}`, true, sections.length, allowedImages));
  const post = { title, description, category: value.category, keywords, takeaways, sources, sections, cover, images, faq };
  if(value.byline!=null){
    if(typeof value.byline!=='object'||Array.isArray(value.byline))fail(400,'Invalid article author details.');
    const name=text(value.byline.name||'','Author name',0,120),organization=text(value.byline.organization||'','Author organisation',0,160);
    post.byline={name,organization,...(value.byline.explicit===true?{explicit:true}:{})};
  }
  if (new TextEncoder().encode(JSON.stringify(post)).byteLength > CONTENT_LIMITS.postBytes) fail(413, 'This post is too large. Use fewer or smaller images.');
  return post;
}
export function imageOptions(row) {
  const source = row.source_json ? JSON.parse(row.source_json) : null;
  return { allowedImages: new Set(source ? [source.image, source.thumbnail, ...(source.images || []).map(im => im.src)] : []), imageLimit: Math.max(CONTENT_LIMITS.inlineImages, source?.images?.length || 0) };
}
export function editableArticle(article) {
  const sourceIds = new Map(article.sources.map((s, i) => [s.id, i + 1]));
  return {
    title: article.title, description: article.description, category: article.category,
    ...(article.byline?{byline:article.byline}:{}), keywords: article.keywords, takeaways: article.takeaways,
    sources: article.sources.map(s => ({ title: s.title, url: s.url, publisher: s.publisher || 'Source' })),
    sections: article.sections.map(s => ({ heading: s.heading, paragraphs: s.paragraphs.map(p => p.text),
      sourceIds: [...new Set(s.paragraphs.flatMap(p => p.sourceIds.map(id => sourceIds.get(id))))],
      paragraphSourceIds: s.paragraphs.map(p => p.sourceIds.map(id => sourceIds.get(id))) })),
    cover: { existingPath: article.image, width: article.imageWidth || 1376, height: article.imageHeight || 768, alt: article.imageAlt, caption: article.imageCaption },
    images: (article.images || []).map(im => ({ existingPath: im.src, width: im.width || 1376, height: im.height || 768, alt: im.alt, caption: im.caption, afterSection: im.afterSection })),
    faq: (article.faq || []).map(f => ({ ...f, sourceIds: f.sourceIds.map(id => sourceIds.get(id)) }))
  };
}
export function articleFiles(row, post, displayName, now) {
  const original = row.source_json ? JSON.parse(row.source_json) : null;
  const dir = `blogposts/${row.slug}/`, hero = post.cover.existingPath || dir + `images/cover.${post.cover.extension}`;
  const fileImages = post.cover.existingPath ? [] : [{ path: hero, content: post.cover.data, encoding: 'base64' }];
  const images = post.images.map((im, i) => {
    const src = im.existingPath || dir + `images/inline-${i + 1}.${im.extension}`;
    if (!im.existingPath) fileImages.push({ path: src, content: im.data, encoding: 'base64' });
    const previous = original?.images?.find(x => x.src === src);
    return { ...previous, src, alt: im.alt, caption: im.caption, width: im.width, height: im.height, afterSection: im.afterSection, kind: previous?.kind || 'editor-upload' };
  });
  const unchangedSources = original && JSON.stringify(original.sources.map(s => ({ title: s.title, url: s.url, publisher: s.publisher || 'Source' }))) === JSON.stringify(post.sources.map(({ title, url, publisher }) => ({ title, url, publisher })));
  const article = {
    ...original,
    slug: row.slug, publicSlug: row.public_slug || row.slug, title: post.title, description: post.description, category: post.category,
    byline: post.byline || null, keywords: post.keywords, takeaways: post.takeaways, kind: original?.kind || 'explainer', author: original?.author || displayName,
    publicationChannel: original?.publicationChannel || (original ? 'master-managed' : 'restricted-admin'),
    adminOrigin: original?.adminOrigin || { postId: row.id, ownerId: row.owner_id },
    deskRevision: { postId: row.id, version: row.version },
    editorial: original?.editorial || { status: 'editor-authored', humanReviewed: true, assistance: 'Written through the restricted editorial desk.' },
    datePublished: row.published_at || original?.datePublished || row.planned_date || now, dateModified: row.published_at || original?.datePublished ? now : (row.planned_date || now),
    image: hero, thumbnail: original && post.cover.existingPath === original.image ? (original.thumbnail || hero) : hero,
    imageAlt: post.cover.alt, imageCaption: post.cover.caption,
    imageWidth: post.cover.width, imageHeight: post.cover.height, images,
    sources: post.sources.map(s => ({ ...s, accessedAt: original?.sources?.find(x => x.url === s.url)?.accessedAt || now.slice(0, 10) })),
    sections: post.sections.map((s, i) => ({ heading: s.heading, paragraphs: s.paragraphs.map((t, j) => {
      const old = unchangedSources && original.sections[i]?.paragraphs.find(p => p.text === t);
      return { text: t, sourceIds: s.paragraphSourceIds?.[j] || (old ? old.sourceIds : s.sourceIds) };
    }) })), faq: post.faq || []
  };
  if (!post.cover.existingPath) delete article.coverDesign;
  return [...fileImages, { path: dir + 'article.json', content: JSON.stringify(article, null, 2) + '\n', encoding: 'utf-8' }];
}

export function assertPublishable(post) {
  // The same named ad breaks as the original 25 posts remain after sections 4 and 8.
  if (post.sections.length < 8) fail(400, 'Add at least 8 complete sections before publishing or scheduling. This preserves the publication’s fixed section-4 and section-8 advertisement slots. Shorter drafts can still be saved.');
  return post;
}
