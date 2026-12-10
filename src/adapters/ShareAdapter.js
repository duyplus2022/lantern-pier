/**
 * ShareAdapter — Handles PNG Snapshot / Pier Card export + Quick Social Share on Web
 * (Web Share API with PNG + URL, Copy Link, Facebook & X quick share intents).
 * Ready to swap to @capacitor/share + Filesystem on Android.
 */

export class WebShareAdapter {
  async shareOrDownloadPng(
    canvas,
    filename = 'lantern-pier-snapshot.png',
    shareText = 'My Lantern Pier',
    shareUrl = '',
  ) {
    const blob = await new Promise((resolve) => {
      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob((b) => resolve(b), 'image/png');
      } else {
        resolve(null);
      }
    });

    // Try native Web Share with PNG file (+ URL when browser supports combined payload)
    if (blob && typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File === 'function') {
      try {
        const file = new File([blob], filename, { type: 'image/png' });
        const withUrl = shareUrl
          ? { title: 'Lantern Pier', text: shareText, url: shareUrl, files: [file] }
          : null;
        const filesOnly = { title: 'Lantern Pier', text: shareText, files: [file] };

        if (withUrl && (!navigator.canShare || navigator.canShare(withUrl))) {
          await navigator.share(withUrl);
          return { ok: true, method: 'web-share-file-url' };
        }
        if (!navigator.canShare || navigator.canShare(filesOnly)) {
          await navigator.share(filesOnly);
          return { ok: true, method: 'web-share' };
        }
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return { ok: false, method: 'cancelled' };
        }
        // Fallback to direct download below
      }
    }

    // Fallback: direct PNG download
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return { ok: true, method: 'download' };
  }

  async copyShareLink(shareUrl, shareText = '') {
    const payload = shareText ? `${shareText}` : String(shareUrl || '');
    if (!payload) return { ok: false, method: 'empty' };
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(payload);
        return { ok: true, method: 'clipboard-api' };
      }
    } catch {
      // Fallback to execCommand below
    }
    try {
      if (typeof document !== 'undefined') {
        const ta = document.createElement('textarea');
        ta.value = payload;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const copied = typeof document.execCommand === 'function' ? document.execCommand('copy') : false;
        ta.remove();
        if (copied) return { ok: true, method: 'exec-command' };
      }
    } catch {
      // Ignore
    }
    return { ok: false, method: 'unavailable' };
  }

  buildSocialShareUrls(shareText, shareUrl) {
    const cleanUrl = String(shareUrl || '').trim();
    const cleanText = String(shareText || '').trim();
    const encUrl = encodeURIComponent(cleanUrl);
    const encText = encodeURIComponent(cleanText);
    return {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encUrl}&quote=${encText}`,
      x: `https://x.com/intent/tweet?text=${encText}&url=${encUrl}`,
    };
  }
}
