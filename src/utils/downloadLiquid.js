/**
 * Trigger a clean UTF-8 .liquid file download using Blob & URL.createObjectURL.
 */
export function downloadLiquidFile(rawCode, filename = 'shopify-section.liquid') {
  const content = String(rawCode ?? '');
  if (!content) {
    throw new Error('Liquid source code is empty.');
  }

  const cleanName = String(filename || 'shopify-section.liquid')
    .replace(/[/\\?%*:|"<>]/g, '-')
    .replace(/(\.(txt|html))+$/i, '');
  const finalName = cleanName.toLowerCase().endsWith('.liquid')
    ? cleanName
    : `${cleanName}.liquid`;

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = finalName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1500);

  return finalName;
}
