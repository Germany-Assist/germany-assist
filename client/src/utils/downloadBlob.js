/**
 * Save an authenticated blob response to disk. Plain anchors cannot attach the
 * bearer token, so the API is fetched through axios and handed to a temporary
 * object URL instead.
 */
export function downloadBlob(blob, filename = "document") {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
