import { useEffect, useState } from 'react';
import * as pdfjs from 'pdfjs-dist';
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import Flipbook from './Flipbook.jsx';
import { PDF_URL } from './config.js';
pdfjs.GlobalWorkerOptions.workerSrc = worker;

export default function App() {
  const [state, set] = useState({});
  useEffect(() => {
    let alive = true;
    console.log(PDF_URL);
    const task = pdfjs.getDocument(PDF_URL);
    task.promise.then(async doc => {
      const ratios = [];
      for (let n = 1; n <= doc.numPages; n++) {
        const { width, height } = (await doc.getPage(n)).getViewport({ scale: 1 });
        ratios.push(width / height);
      }
      const ratio = Math.min(...ratios);
      // A page much wider than the narrowest one is a spread: split it into two book pages
      const pages = ratios.flatMap((r, i) => r > ratio * 1.6
        ? [{ number: i + 1, half: 0 }, { number: i + 1, half: 1 }] : [{ number: i + 1 }]);
      if (alive) set({ doc, ratio, pages });
    }).catch(() => alive && set({ error: true }));
    return () => { alive = false; task.destroy(); };
  }, []);
  if (!state.doc) return <p className="status">{state.error ? 'Could not open public/sample.pdf. Check that the file exists and is a valid PDF.' : 'Opening the book'}</p>;
  return <Flipbook {...state} />;
}
