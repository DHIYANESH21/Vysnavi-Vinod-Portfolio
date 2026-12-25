import { useEffect, useRef } from 'react';

// Draws a page (or half of a spread) while active, and frees the canvas when not
export default function PdfPage({ doc, number, half, width, height, active }) {
  const box = useRef(null);
  useEffect(() => {
    if (!active) return;
    let task, cancelled = false;
    const canvas = document.createElement('canvas');
    (async () => {
      const page = await doc.getPage(number);
      if (cancelled) return;
      const base = page.getViewport({ scale: 1 });
      const pageW = base.width / (half === undefined ? 1 : 2);
      const scale = Math.min(width / pageW, height / base.height);
      const cssW = pageW * scale, cssH = base.height * scale;
            const dpr = Math.min((window.devicePixelRatio || 1) * 2, 4, 4096 / Math.max(cssW, cssH));
      canvas.width = Math.floor(cssW * dpr); canvas.height = Math.floor(cssH * dpr);
            // Close gaps of a few pixels so no white edge shows at the spine
      const snap = (size, full) => Math.abs(full - size) < 3 ? full + 0.5 : size;
      canvas.style.cssText = `width:${snap(cssW, width)}px;height:${snap(cssH, height)}px;flex:none`;
      task = page.render({ canvasContext: canvas.getContext('2d'), viewport: page.getViewport({ scale: scale * dpr }),
        transform: half ? [1, 0, 0, 1, -canvas.width, 0] : null });
      await task.promise;
      if (!cancelled) box.current.replaceChildren(canvas);
    })().catch(e => !cancelled && console.error(e));
    return () => { cancelled = true; task?.cancel(); canvas.width = 0; canvas.remove(); };
  }, [doc, number, half, width, height, active]);
  return <div ref={box} className="pdf" style={{ width, height }} />;
}
