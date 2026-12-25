import { createContext, forwardRef, useContext, useEffect, useMemo, useRef, useState } from 'react';
import HTMLFlipBook from 'react-pageflip';
import PdfPage from './PdfPage.jsx';
import { TITLE, PDF_URL ,MOUSE_TURN } from './config.js';

const View = createContext();
const Leaf = forwardRef(({ index }, ref) => {
  const { doc, pages, current, w, h } = useContext(View);
  // Soft shadow along the spine; covers have none
  const side = index === 0 || index === pages.length - 1 ? '' : index % 2 ? 'left' : 'right';
  return <div ref={ref} className="leaf">
    <PdfPage doc={doc} {...pages[index]} width={w} height={h} active={Math.abs(index - current) <= 3} />
    {side && <div className={`gutter ${side}`} />}
  </div>;
});

const icons = {
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  in: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm5 12 5 5M8 11h6M11 8v6',
  out: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm5 12 5 5M8 11h6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 20h16',
  full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  left: 'M15 4l-8 8 8 8', right: 'M9 4l8 8-8 8',
  first: 'M17 5l-7 7 7 7M7 5v14', last: 'M7 5l7 7-7 7M17 5v14',
};
const Icon = ({ name }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[name]} /></svg>;
const Button = ({ name, label, ...rest }) => <button aria-label={label} title={label} {...rest}><Icon name={name} /></button>;

function Thumb({ index, ratio, onClick, selected, doc, pages }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return <button ref={ref} className={`thumb ${selected ? 'on' : ''}`} onClick={onClick} aria-label={`Go to page ${index + 1}`}>
    <PdfPage doc={doc} {...pages[index]} width={90} height={90 / ratio} active={seen} />
  </button>;
}

export default function Flipbook({ doc, ratio, pages }) {
  const area = useRef(null), book = useRef(null);
  const [box, setBox] = useState(null);
  const [current, setCurrent] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [thumbs, setThumbs] = useState(false);
  const total = pages.length;

  useEffect(() => {
    const o = new ResizeObserver(([e]) => setBox({ W: e.contentRect.width, H: e.contentRect.height }));
    o.observe(area.current);
    return () => o.disconnect();
  }, []);

  const single = !!box && box.W < 640;
  const fit = box ? Math.max(100, Math.min(box.W / (single ? 1 : 2), box.H * ratio)) : 0;
  const w = Math.floor(fit * zoom), h = Math.floor(w / ratio);
  const atStart = current === 0;
  const atEnd = current >= total - (!single && total % 2 === 1 ? 2 : 1);

  const sync = () => setCurrent(book.current.pageFlip().getCurrentPageIndex());
  const goTo = i => { book.current?.pageFlip().turnToPage(i); sync(); };
  const flip = dir => {
    const api = book.current?.pageFlip();
    if (!api || (dir < 0 ? atStart : atEnd)) return;
    if (zoom > 1) { dir > 0 ? api.turnToNextPage() : api.turnToPrevPage(); sync(); }
    else dir > 0 ? api.flipNext() : api.flipPrev();
  };
  useEffect(() => {
    const key = e => { if (e.key === 'ArrowRight') flip(1); if (e.key === 'ArrowLeft') flip(-1); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const leaves = useMemo(() => pages.map((_, i) => <Leaf key={i} index={i} />), [pages]);
  const closedEnd = current === total - 1 && total % 2 === 0;
    const shift = single ? 0 : atStart ? -Math.round(w / 2) : closedEnd ? Math.round(w / 2) : 0;
  const label = single || atStart || current >= total - 1 ? `page ${current + 1}` : `pages ${current + 1} - ${current + 2}`;

  return <div className="viewer">
    <header><strong>{TITLE}</strong><span>{label} of {total}</span></header>
    <main>
      <div className="side">
        <Button name="left" label="Previous page" className="arrow" onClick={() => flip(-1)} disabled={atStart} />
        <Button name="first" label="First page" onClick={() => goTo(0)} disabled={atStart} />
      </div>
      <div className="area" ref={area}>
        <div className="scroll" style={{ overflow: zoom > 1 ? 'auto' : 'visible' }}>
          {box && <View.Provider value={{ doc, pages, current, w, h }}>
            <div className={`book ${single ? 'single' : ''}`} style={{ width: single ? w : w * 2, transform: `translateX(${shift}px)` }}>
              <HTMLFlipBook key={`${w}-${h}-${single}-${zoom}`} ref={book} width={w} height={h} size="fixed" showCover usePortrait={single}
                startPage={current} flippingTime={700} maxShadowOpacity={0.3} mobileScrollSupport useMouseEvents={MOUSE_TURN && zoom === 1}
                onFlip={e => setCurrent(e.data)}>{leaves}</HTMLFlipBook>
            </div>
          </View.Provider>}
        </div>
      </div>
      <div className="side">
        <Button name="right" label="Next page" className="arrow" onClick={() => flip(1)} disabled={atEnd} />
        <Button name="last" label="Last page" onClick={() => goTo(total - 1)} disabled={atEnd} />
      </div>
    </main>
    {thumbs && <div className="thumbs">
      {pages.map((_, i) => <Thumb key={i} index={i} doc={doc} pages={pages} ratio={ratio} selected={i === current} onClick={() => goTo(i)} />)}
    </div>}
    <footer>
      <Button name="grid" label="All pages" onClick={() => setThumbs(t => !t)} />
      <Button name="out" label="Zoom out" onClick={() => setZoom(z => Math.max(1, z - 0.5))} disabled={zoom === 1} />
      <Button name="in" label="Zoom in" onClick={() => setZoom(z => Math.min(2.5, z + 0.5))} disabled={zoom === 2.5} />
      <a href={PDF_URL} download="Vysnavi Vinod - Architecture Portfolio.pdf" aria-label="Download PDF" title="Download PDF"><Icon name="download" /></a>
      <Button name="full" label="Fullscreen" onClick={() => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()} />
    </footer>
  </div>;
}
