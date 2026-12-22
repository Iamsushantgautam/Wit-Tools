import {
  inspectPdfDocument,
  groupTextItemsIntoLines,
  buildStructuredParagraphs,
} from '../PdfToWord/pdfToWordEngine';

export { inspectPdfDocument };

function formatRunsToMarkdown(runs, includeInlineStyles = true) {
  if (!runs || !runs.length) return '';

  return runs
    .map((run) => {
      const raw = run.text || '';
      if (!raw.trim()) return raw;

      const lead = raw.match(/^\s*/)?.[0] || '';
      const trail = raw.match(/\s*$/)?.[0] || '';
      const core = raw.trim();
      if (!includeInlineStyles) return raw;

      if (run.bold && run.italic) return `${lead}***${core}***${trail}`;
      if (run.bold) return `${lead}**${core}**${trail}`;
      if (run.italic) return `${lead}*${core}*${trail}`;
      return raw;
    })
    .join('')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function blockToMarkdown(block) {
  if (block.kind === 'heading1') {
    const clean = block.text.replace(/\s+/g, ' ').trim();
    return clean ? `# ${clean}` : '';
  }

  if (block.kind === 'heading2') {
    const clean = block.text.replace(/\s+/g, ' ').trim();
    return clean ? `## ${clean}` : '';
  }

  if (block.kind === 'list') {
    const formatted = formatRunsToMarkdown(block.runs, true) || block.text.trim();
    if (/^\d+[.)]\s+/.test(formatted)) {
      return formatted.replace(/^(\d+)[.)]\s+/, '$1. ');
    }
    return formatted.replace(/^[•●◦▪\-*]+\s*/, '- ');
  }

  return formatRunsToMarkdown(block.runs, true) || block.text.trim();
}

/**
 * Converts a PDF file into clean structured Markdown (.md) completely in the browser.
 */
export async function convertPdfToMarkdown({ file, onProgress }) {
  const { pdf, numPages } = await inspectPdfDocument(file);
  const pageSections = [];
  let totalWords = 0;

  for (let pageNum = 1; pageNum <= numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();
    const lines = groupTextItemsIntoLines(textContent);
    const blocks = buildStructuredParagraphs(lines);

    const mdLines = blocks
      .map(blockToMarkdown)
      .filter((line) => line.length > 0);

    if (mdLines.length) {
      pageSections.push(mdLines.join('\n\n'));
      totalWords += blocks.reduce(
        (acc, b) => acc + b.text.split(/\s+/).filter(Boolean).length,
        0
      );
    }

    onProgress?.(Math.round((pageNum / numPages) * 100), pageNum, numPages);
  }

  const markdown = pageSections.join('\n\n---\n\n');
  const mdBlob = new Blob([markdown || ''], { type: 'text/markdown;charset=utf-8' });

  return {
    markdown,
    mdBlob,
    pageCount: numPages,
    totalWords,
  };
}
