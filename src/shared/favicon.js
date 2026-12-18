// Favicons through Chrome's local favicon cache (the "favicon" permission),
// so no request ever leaves the machine.
export function faviconUrl(domain, size = 32) {
  const url = new URL(chrome.runtime.getURL('/_favicon/'));
  url.searchParams.set('pageUrl', `https://${domain}`);
  url.searchParams.set('size', String(size));
  return url.toString();
}

/** A favicon tile that shows the site's first letter until the icon loads. */
export function faviconImg(domain, size = 32) {
  const wrap = document.createElement('span');
  wrap.className = 'favicon';
  wrap.textContent = domain.charAt(0).toUpperCase();
  const img = document.createElement('img');
  img.alt = '';
  img.width = 16;
  img.height = 16;
  img.src = faviconUrl(domain, size);
  img.addEventListener('load', () => {
    if (img.naturalWidth > 0) {
      wrap.textContent = '';
      wrap.appendChild(img);
    }
  });
  return wrap;
}
