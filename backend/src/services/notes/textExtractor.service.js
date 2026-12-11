const pdfParse = require('pdf-parse');
const ApiError = require('../../utils/ApiError');

const normalizeWhitespace = (text) =>
  String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const extractTextFromBuffer = async (buffer, fileType) => {
  if (!buffer || buffer.length === 0) {
    throw new ApiError(400, 'Uploaded file is empty');
  }

  if (fileType === 'txt') {
    const text = normalizeWhitespace(buffer.toString('utf8'));
    if (!text) {
      throw new ApiError(400, 'Uploaded TXT file contains no readable text');
    }
    return {
      fullText: text,
      pages: [{ pageNumber: 1, text }],
      pageCount: 1,
    };
  }

  if (fileType === 'pdf') {
    const pages = [];
    let currentPage = 0;

    const options = {
      pagerender: async (pageData) => {
        currentPage += 1;
        const pageNum = currentPage;
        const textContent = await pageData.getTextContent();
        const pageText = normalizeWhitespace(
          textContent.items.map((item) => item.str).join(' ')
        );
        if (pageText) {
          pages.push({ pageNumber: pageNum, text: pageText });
        }
        return pageText;
      },
    };

    const parsed = await pdfParse(buffer, options);
    const fullText = pages.length
      ? pages.map((p) => p.text).join('\n\n')
      : normalizeWhitespace(parsed.text);

    if (!fullText) {
      throw new ApiError(
        400,
        'No extractable text found in this PDF. Scanned or image-only PDFs are not supported.'
      );
    }

    const finalPages = pages.length ? pages : [{ pageNumber: 1, text: fullText }];
    return {
      fullText,
      pages: finalPages,
      pageCount: parsed.numpages || finalPages.length,
    };
  }

  throw new ApiError(400, `Unsupported file type: ${fileType}`);
};

module.exports = {
  extractTextFromBuffer,
  normalizeWhitespace,
};
