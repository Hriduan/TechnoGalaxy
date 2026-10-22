// Dependency-free editorial article fixture. Never published.
export function fixture() {
  return { title: 'A useful test story about technology', description: 'An accurate and useful summary for this technology article.', category: 'web',
    keywords: ['Technology', 'Testing'], takeaways: ['Keep the sources visible for your readers.'],
    sources: [{ title: 'Public documentation', url: 'https://example.com/documentation', publisher: 'Example publisher' }],
    sections: Array.from({ length: 8 }, (_, i) => ({ heading: 'Why the details matter ' + (i + 1), paragraphs: ['This paragraph has enough detail for our source-linked publishing test, section ' + (i + 1) + '.'], sourceIds: [1] })),
    cover: { data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZfQAAAAASUVORK5CYII=', extension: 'png', width: 1, height: 1, alt: 'A test pixel for the automated check', caption: 'Test fixture only, not a published editorial image.' }, images: [] };
}
