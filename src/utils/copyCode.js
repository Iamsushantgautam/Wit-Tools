/**
 * Copy raw UTF-8 text to clipboard cleanly without any formatting or line numbers.
 */
export async function copyCodeToClipboard(rawText) {
  const text = String(rawText ?? '');
  if (!text) {
    throw new Error('No code available to copy.');
  }

  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    await navigator.clipboard.writeText(text);
    return true;
  }

  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.top = '-9999px';
  area.style.left = '-9999px';
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(area);

  if (!ok) {
    throw new Error('Clipboard access was denied by the browser.');
  }
  return true;
}
