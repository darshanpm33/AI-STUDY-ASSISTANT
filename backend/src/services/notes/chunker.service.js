const chunkPages = (pages, { chunkSize = 1000, overlap = 200 } = {}) => {
  if (!Array.isArray(pages) || pages.length === 0) {
    return [];
  }

  const safeOverlap = Math.min(overlap, Math.floor(chunkSize / 2));
  const step = Math.max(chunkSize - safeOverlap, 100);
  const chunks = [];
  let globalIndex = 0;

  for (const page of pages) {
    const text = (page.text || '').trim();
    if (!text) continue;

    if (text.length <= chunkSize) {
      chunks.push({
        chunkIndex: globalIndex++,
        pageNumber: page.pageNumber || 1,
        text,
      });
      continue;
    }

    let start = 0;
    while (start < text.length) {
      const end = Math.min(start + chunkSize, text.length);
      let slice = text.slice(start, end);

      // Try to end on a word boundary if not at the end of the page
      if (end < text.length) {
        const lastSpace = slice.lastIndexOf(' ');
        if (lastSpace > chunkSize * 0.6) {
          slice = slice.slice(0, lastSpace);
        }
      }

      const trimmed = slice.trim();
      if (trimmed) {
        chunks.push({
          chunkIndex: globalIndex++,
          pageNumber: page.pageNumber || 1,
          text: trimmed,
        });
      }

      if (end >= text.length) break;
      start += Math.max(slice.length - safeOverlap, step);
    }
  }

  return chunks;
};

module.exports = { chunkPages };
