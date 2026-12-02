/**
 * ShareAdapter — Handles PNG Snapshot Pier export on Web (Download + Web Share API).
 * Ready to swap to @capacitor/share + Filesystem on Android.
 */

export class WebShareAdapter {
  async shareOrDownloadPng(canvas, filename = 'lantern-pier-snapshot.png', shareText = 'My Lantern Pier') {
    const blob = await new Promise((resolve) => {
      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob((b) => resolve(b), 'image/png');
      } else {
        resolve(null);
      }
    });

    // Try native Web Share with File on mobile browsers that support it
    if (blob && typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File === 'function') {
      try {
        const file = new File([blob], filename, { type: 'image/png' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'Lantern Pier',
            text: shareText,
            files: [file],
          });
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
}
