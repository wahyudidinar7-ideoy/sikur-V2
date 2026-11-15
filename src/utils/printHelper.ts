import { domToCanvas } from 'modern-screenshot';
import { jsPDF } from 'jspdf';

export interface PrintOptions {
  title?: string;
  orientation?: 'portrait' | 'landscape' | 'auto';
}

const FALLBACK_PIXEL_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

function sanitizeFileName(rawTitle: string, extension: '.pdf' | '.doc' = '.pdf'): string {
  const cleaned = rawTitle
    .replace(/[^a-zA-Z0-9_\-\s]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  return `${cleaned || 'Dokumen_SI_Kurikulum_TK_Ceria'}${extension}`;
}

async function toDataUrlSafe(url: string): Promise<string | false> {
  if (!url || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, { mode: 'cors', signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return false;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('FileReader error'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return false;
  }
}

async function inlineCloneImages(root: HTMLElement): Promise<void> {
  const imgs = Array.from(root.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async (img) => {
      const src = img.getAttribute('src') || '';
      if (!src || src.startsWith('data:')) return;
      const dataUrl = await toDataUrlSafe(src);
      if (dataUrl) {
        img.setAttribute('src', dataUrl);
      } else {
        img.setAttribute('src', FALLBACK_PIXEL_DATA_URL);
      }
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          setTimeout(done, 1500);
        });
      }
    })
  );
}

async function waitForFontsAndLayout(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => setTimeout(resolve, 1000)),
    ]);
  }
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

interface BlockInterval {
  top: number;
  bottom: number;
}

/**
 * Mengumpulkan daftar blok konten (baris tabel, kartu, gambar, paragraf, tanda tangan)
 * agar pemotongan halaman PDF tidak pernah memotong isi teks atau baris di tengah.
 */
function collectAtomicBlockIntervals(
  rootEl: HTMLElement,
  maxBlockHeightCss: number
): BlockInterval[] {
  const rootRect = rootEl.getBoundingClientRect();
  const intervals: BlockInterval[] = [];

  const candidateSelectors = [
    'tr',
    '.break-inside-avoid',
    'img',
    'h1',
    'h2',
    'h3',
    'h4',
    'p',
    'li',
    '.grid > div',
  ].join(', ');

  const elements = Array.from(rootEl.querySelectorAll<HTMLElement>(candidateSelectors));
  for (const el of elements) {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;

    // Abaikan container raksasa yang lebih tinggi dari 65% halaman agar bisa memotong di antar-anaknya
    if (rect.height > maxBlockHeightCss) continue;

    const top = Math.max(0, rect.top - rootRect.top);
    const bottom = Math.max(top, rect.bottom - rootRect.top);
    if (bottom > top) {
      intervals.push({ top, bottom });
    }
  }

  return intervals.sort((a, b) => a.top - b.top);
}

/**
 * Menghitung titik potong Y (dalam piksel canvas) yang aman antar-blok.
 */
function computeSmartCanvasBreaks(
  canvasHeight: number,
  cssWidth: number,
  cssHeight: number,
  printableWidthMm: number,
  printableHeightMm: number,
  atomicBlocksCss: BlockInterval[]
): number[] {
  if (canvasHeight <= 0 || cssHeight <= 0 || cssWidth <= 0) {
    return [0, canvasHeight];
  }

  // Sedikit margin aman (98.5%) agar pembulatan tidak melebihi batas halaman
  const pageHeightCss = cssWidth * (printableHeightMm / printableWidthMm) * 0.985;
  const scaleY = canvasHeight / cssHeight;
  const maxPageSliceCanvasPx = Math.floor((canvasHeight / cssHeight) * pageHeightCss);

  const cutPointsCanvas: number[] = [0];
  let currentTopCss = 0;

  while (currentTopCss < cssHeight - 2) {
    const remainingCss = cssHeight - currentTopCss;
    if (remainingCss <= pageHeightCss) {
      break;
    }

    let candidateCutCss = currentTopCss + pageHeightCss;
    const minProgressCss = currentTopCss + pageHeightCss * 0.22;

    // Cari blok yang terpotong oleh garis batas halaman dan geser batas ke atas blok tsb
    for (let iter = 0; iter < 25; iter++) {
      let earliestStraddleTop: number | null = null;
      for (const block of atomicBlocksCss) {
        if (block.top < candidateCutCss - 1 && block.bottom > candidateCutCss + 1) {
          if (block.top > minProgressCss) {
            if (earliestStraddleTop === null || block.top < earliestStraddleTop) {
              earliestStraddleTop = block.top;
            }
          }
        }
      }
      if (earliestStraddleTop !== null) {
        candidateCutCss = Math.max(minProgressCss, earliestStraddleTop - 2);
      } else {
        break;
      }
    }

    const prevCanvasY = cutPointsCanvas[cutPointsCanvas.length - 1];
    let nextCanvasY = Math.round(candidateCutCss * scaleY);

    // Pastikan progres selalu maju dan tidak melebihi tinggi maksimal 1 halaman
    if (nextCanvasY <= prevCanvasY) {
      nextCanvasY = Math.min(canvasHeight, prevCanvasY + maxPageSliceCanvasPx);
    } else if (nextCanvasY - prevCanvasY > maxPageSliceCanvasPx) {
      nextCanvasY = Math.min(canvasHeight, prevCanvasY + maxPageSliceCanvasPx);
    }

    if (nextCanvasY >= canvasHeight - 4) {
      break;
    }

    cutPointsCanvas.push(nextCanvasY);
    currentTopCss = nextCanvasY / scaleY;
  }

  cutPointsCanvas.push(canvasHeight);
  return cutPointsCanvas;
}

function appendSmartCanvasPagesToPdf(
  pdf: jsPDF,
  canvas: HTMLCanvasElement,
  cutPointsCanvas: number[],
  isFirstPageRef: { value: boolean },
  marginMm = 10
): void {
  const pageWidthMm = pdf.internal.pageSize.getWidth();
  const printableWidthMm = pageWidthMm - marginMm * 2;
  const pxPerMm = canvas.width / printableWidthMm;

  for (let i = 0; i < cutPointsCanvas.length - 1; i++) {
    const startY = cutPointsCanvas[i];
    const endY = cutPointsCanvas[i + 1];
    const sliceHeightPx = endY - startY;

    // Abaikan sisa whitespace tipis di akhir dokumen (< 8px)
    if (sliceHeightPx < 8 && i > 0) continue;

    const sliceCanvas = document.createElement('canvas');
    sliceCanvas.width = canvas.width;
    sliceCanvas.height = sliceHeightPx;

    const ctx = sliceCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
      ctx.drawImage(
        canvas,
        0,
        startY,
        canvas.width,
        sliceHeightPx,
        0,
        0,
        canvas.width,
        sliceHeightPx
      );
    }

    const sliceHeightMm = sliceHeightPx / pxPerMm;
    const imgData = sliceCanvas.toDataURL('image/jpeg', 0.94);

    if (!isFirstPageRef.value) {
      pdf.addPage();
    }
    isFirstPageRef.value = false;

    pdf.addImage(
      imgData,
      'JPEG',
      marginMm,
      marginMm,
      printableWidthMm,
      sliceHeightMm,
      undefined,
      'FAST'
    );
  }
}

function prepareOffscreenStage(
  element: HTMLElement,
  initialWidthPx: number
): { stage: HTMLDivElement; clone: HTMLElement } {
  const stage = document.createElement('div');
  stage.setAttribute('aria-hidden', 'true');
  stage.style.position = 'fixed';
  stage.style.left = '0';
  stage.style.top = '0';
  stage.style.width = `${initialWidthPx}px`;
  stage.style.backgroundColor = '#ffffff';
  stage.style.padding = '8px';
  stage.style.margin = '0';
  stage.style.boxSizing = 'border-box';
  stage.style.opacity = '0';
  stage.style.zIndex = '-9999';
  stage.style.pointerEvents = 'none';

  const clone = element.cloneNode(true) as HTMLElement;
  clone.style.marginTop = '0';
  clone.style.marginBottom = '0';
  clone.style.maxWidth = '100%';
  clone.style.width = '100%';
  clone.style.boxSizing = 'border-box';
  clone.style.backgroundColor = '#ffffff';

  clone.querySelectorAll('.no-print').forEach((el) => el.remove());

  // Buka scroll wrapper agar tabel lebar/panjang tampil penuh tanpa terpotong
  clone.querySelectorAll<HTMLElement>('.overflow-x-auto, .overflow-y-auto').forEach((el) => {
    el.style.overflow = 'visible';
    el.style.maxHeight = 'none';
  });

  // Pastikan tabel menyesuaikan lebar halaman dan membungkus teks rapi
  clone.querySelectorAll<HTMLTableElement>('table').forEach((table) => {
    table.style.width = '100%';
    table.style.borderCollapse = 'collapse';
  });

  stage.appendChild(clone);
  document.body.appendChild(stage);

  return { stage, clone };
}

/**
 * Menghasilkan file PDF langsung dari konten pratinjau tanpa terpotong dan mengunduhnya ke perangkat pengguna.
 */
export async function downloadElementAsPdf(
  element: HTMLElement | null,
  options: PrintOptions = {}
): Promise<void> {
  if (!element) return;

  const fileName = sanitizeFileName(
    options.title || document.title || 'Dokumen_SI_Kurikulum_TK_Ceria',
    '.pdf'
  );
  const orientation = options.orientation === 'landscape' ? 'landscape' : 'portrait';
  const baseWidthPx = orientation === 'landscape' ? 1123 : 794;

  const { stage, clone } = prepareOffscreenStage(element, baseWidthPx);

  try {
    await inlineCloneImages(clone);
    await waitForFontsAndLayout();

    // Perluas stage jika ada konten/tabel yang lebih lebar dari lebar dasar agar tidak terpotong horizontal
    const contentScrollWidth = Math.ceil(Math.max(clone.scrollWidth, stage.scrollWidth));
    if (contentScrollWidth > baseWidthPx) {
      stage.style.width = `${contentScrollWidth + 16}px`;
      await waitForFontsAndLayout();
    }

    const pdf = new jsPDF({
      orientation: orientation === 'landscape' ? 'l' : 'p',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const marginMm = 10;
    const printableWidthMm = pdf.internal.pageSize.getWidth() - marginMm * 2;
    const printableHeightMm = pdf.internal.pageSize.getHeight() - marginMm * 2;

    const isFirstPageRef = { value: true };
    const hasBatchPageBreaks = Boolean(clone.querySelector(':scope > .page-break'));

    const captureBlock = async (target: HTMLElement) => {
      // Beri padding tipis agar border luar kartu/tabel tidak terpotong 1px
      const prevPadding = target.style.padding;
      if (!prevPadding) {
        target.style.padding = '4px';
        target.style.boxSizing = 'border-box';
      }

      const rect = target.getBoundingClientRect();
      const cssWidth = Math.max(1, Math.ceil(rect.width));
      const cssHeight = Math.max(1, Math.ceil(rect.height));
      const pageHeightCss = cssWidth * (printableHeightMm / printableWidthMm);
      const atomicBlocks = collectAtomicBlockIntervals(target, pageHeightCss * 0.68);

      const canvas = await domToCanvas(target, {
        scale: 2,
        backgroundColor: '#ffffff',
        width: cssWidth,
        height: cssHeight,
        timeout: 15000,
        fetch: {
          placeholderImage: FALLBACK_PIXEL_DATA_URL,
        },
      });

      const cutPoints = computeSmartCanvasBreaks(
        canvas.height,
        cssWidth,
        cssHeight,
        printableWidthMm,
        printableHeightMm,
        atomicBlocks
      );

      appendSmartCanvasPagesToPdf(pdf, canvas, cutPoints, isFirstPageRef, marginMm);
    };

    if (hasBatchPageBreaks) {
      const children = Array.from(clone.children) as HTMLElement[];
      for (const child of children) {
        child.classList.remove('border-b-2', 'border-dashed', 'border-slate-200', 'pb-8');
        child.style.paddingBottom = '4px';
        child.style.borderBottom = 'none';
        await captureBlock(child);
      }
    } else {
      await captureBlock(clone);
    }

    pdf.save(fileName);
  } finally {
    stage.remove();
  }
}

/* ============================================================================
 * EKSPOR WORD (.DOC) DENGAN KONVERSI GRID/FLEX -> TABEL & WARNA STANDAR
 * ========================================================================== */

let colorCanvasCtx: CanvasRenderingContext2D | null = null;
const colorCache = new Map<string, string>();

function normalizeCssColorForWord(rawColor: string): string {
  if (!rawColor || rawColor === 'transparent' || rawColor === 'rgba(0, 0, 0, 0)') {
    return 'transparent';
  }
  const cached = colorCache.get(rawColor);
  if (cached) return cached;

  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(rawColor)) {
    colorCache.set(rawColor, rawColor);
    return rawColor;
  }

  try {
    if (!colorCanvasCtx) {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      colorCanvasCtx = canvas.getContext('2d', { willReadFrequently: true });
    }
    if (colorCanvasCtx) {
      colorCanvasCtx.clearRect(0, 0, 1, 1);
      colorCanvasCtx.fillStyle = '#000000';
      colorCanvasCtx.fillStyle = rawColor;
      colorCanvasCtx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = colorCanvasCtx.getImageData(0, 0, 1, 1).data;
      if (a === 0) {
        colorCache.set(rawColor, 'transparent');
        return 'transparent';
      }
      const hex =
        '#' +
        [r, g, b]
          .map((v) => v.toString(16).padStart(2, '0'))
          .join('');
      colorCache.set(rawColor, hex);
      return hex;
    }
  } catch {
    // Fallback if canvas sampling fails
  }

  return rawColor;
}

function inlineComputedStylesForWord(sourceEl: HTMLElement): void {
  const allElements = [sourceEl, ...Array.from(sourceEl.querySelectorAll<HTMLElement>('*'))];
  const computedMap = new Map<HTMLElement, CSSStyleDeclaration>();
  const rectMap = new Map<HTMLElement, DOMRect>();

  for (const el of allElements) {
    computedMap.set(el, window.getComputedStyle(el));
    rectMap.set(el, el.getBoundingClientRect());
  }

  for (const el of allElements) {
    const cs = computedMap.get(el);
    const rect = rectMap.get(el);
    if (!cs || !rect) continue;

    const styles: string[] = [];
    const tag = el.tagName.toLowerCase();

    const color = normalizeCssColorForWord(cs.color);
    if (color && color !== 'transparent') styles.push(`color:${color}`);

    const bg = normalizeCssColorForWord(cs.backgroundColor);
    if (bg && bg !== 'transparent' && bg !== '#ffffff') {
      styles.push(`background-color:${bg}`);
    }

    if (cs.fontSize) styles.push(`font-size:${cs.fontSize}`);
    if (cs.lineHeight && cs.lineHeight !== 'normal') styles.push(`line-height:${cs.lineHeight}`);
    if (cs.fontWeight && cs.fontWeight !== '400') styles.push(`font-weight:${cs.fontWeight}`);
    if (cs.fontStyle === 'italic') styles.push(`font-style:italic`);
    if (cs.textAlign && cs.textAlign !== 'start') styles.push(`text-align:${cs.textAlign}`);
    if (cs.whiteSpace === 'nowrap') styles.push('white-space:nowrap');
    if (cs.textDecorationLine && cs.textDecorationLine !== 'none') {
      styles.push(`text-decoration:${cs.textDecorationLine}`);
    }

    // Pertahankan border yang terlihat (tabel, kop surat, kartu)
    const sides = ['Top', 'Right', 'Bottom', 'Left'] as const;
    for (const side of sides) {
      const width = parseFloat(cs[`border${side}Width`]);
      const style = cs[`border${side}Style`];
      if (width > 0 && style && style !== 'none') {
        const bColor = normalizeCssColorForWord(cs[`border${side}Color`]);
        if (bColor !== 'transparent') {
          styles.push(`border-${side.toLowerCase()}:${Math.max(1, Math.round(width))}px ${style} ${bColor}`);
        }
      }
    }

    const pt = parseFloat(cs.paddingTop);
    const pr = parseFloat(cs.paddingRight);
    const pb = parseFloat(cs.paddingBottom);
    const pl = parseFloat(cs.paddingLeft);
    if (pt > 0 || pr > 0 || pb > 0 || pl > 0) {
      styles.push(`padding:${Math.round(pt)}px ${Math.round(pr)}px ${Math.round(pb)}px ${Math.round(pl)}px`);
    }

    const mt = parseFloat(cs.marginTop);
    if (mt > 0 && tag !== 'td' && tag !== 'th' && tag !== 'tr') {
      styles.push(`margin-top:${Math.round(mt)}px`);
    }

    const mb = parseFloat(cs.marginBottom);
    if (mb > 0 && tag !== 'td' && tag !== 'th' && tag !== 'tr') {
      styles.push(`margin-bottom:${Math.round(mb)}px`);
    }

    if (tag === 'table') {
      styles.push('width:100%', 'border-collapse:collapse');
    } else if (tag === 'td' || tag === 'th') {
      styles.push('vertical-align:top');
    } else if (tag === 'img') {
      const w = Math.max(24, Math.round(rect.width) || 64);
      const h = Math.max(24, Math.round(rect.height) || 64);
      el.setAttribute('width', String(w));
      el.setAttribute('height', String(h));
      styles.push(`width:${w}px`, `height:${h}px`);
    } else if (tag === 'ul' || tag === 'ol') {
      styles.push('margin-top:2px', 'margin-bottom:4px', 'padding-left:18px');
    } else if (tag === 'li') {
      styles.push('margin-bottom:2px');
    }

    // Tandai grid/flex multi-kolom agar diubah jadi tabel layout Word setelah pembacaan rect
    const isGrid = cs.display === 'grid' || cs.display === 'inline-grid';
    const isRowFlex =
      (cs.display === 'flex' || cs.display === 'inline-flex') &&
      cs.flexDirection.startsWith('row');

    if ((isGrid || isRowFlex) && el.children.length >= 2) {
      const childRects = Array.from(el.children).map((c) => rectMap.get(c as HTMLElement));
      // Cek apakah anak-anaknya benar-benar tersusun berdampingan secara horizontal
      const rows: number[] = [];
      let hasHorizontalRow = false;
      for (let i = 0; i < childRects.length; i++) {
        const cr = childRects[i];
        if (!cr || cr.width < 45) continue;
        const matched = rows.some((topVal) => Math.abs(topVal - cr.top) <= 10);
        if (matched) {
          hasHorizontalRow = true;
          break;
        }
        rows.push(cr.top);
      }
      if (hasHorizontalRow) {
        el.dataset.wordGrid = 'true';
        el.dataset.wordGridTops = Array.from(el.children)
          .map((c) => Math.round(rectMap.get(c as HTMLElement)?.top ?? 0))
          .join(',');
        el.dataset.wordGridWidths = Array.from(el.children)
          .map((c) => Math.round(rectMap.get(c as HTMLElement)?.width ?? 0))
          .join(',');
      }
    }

    if (styles.length > 0) {
      el.setAttribute('style', styles.join(';'));
    }
  }
}

function convertGridsToWordTables(root: HTMLElement): void {
  // Proses dari terdalam ke terluar (bottom-up) agar nested grid tetap rapi
  const gridEls = Array.from(root.querySelectorAll<HTMLElement>('[data-word-grid="true"]')).reverse();

  for (const gridEl of gridEls) {
    const children = Array.from(gridEl.children) as HTMLElement[];
    if (children.length < 2) continue;

    const tops = (gridEl.dataset.wordGridTops || '').split(',').map(Number);
    const widths = (gridEl.dataset.wordGridWidths || '').split(',').map(Number);

    // Kelompokkan anak menjadi baris-baris tabel berdasarkan koordinat Y
    const rows: { el: HTMLElement; width: number }[][] = [];
    children.forEach((child, idx) => {
      const top = tops[idx] ?? 0;
      const width = widths[idx] ?? 100;
      const lastRow = rows[rows.length - 1];
      if (!lastRow || Math.abs((tops[idx - 1] ?? 0) - top) > 12) {
        rows.push([{ el: child, width }]);
      } else {
        lastRow.push({ el: child, width });
      }
    });

    const maxCols = Math.max(...rows.map((r) => r.length));
    if (maxCols < 2) continue;

    const layoutTable = document.createElement('table');
    layoutTable.setAttribute(
      'style',
      'width:100%;border-collapse:collapse;table-layout:fixed;margin-top:4px;margin-bottom:8px;border:none;'
    );
    const tbody = document.createElement('tbody');

    for (const rowItems of rows) {
      const tr = document.createElement('tr');
      const totalRowWidth = rowItems.reduce((sum, item) => sum + Math.max(1, item.width), 0);

      rowItems.forEach((item) => {
        const td = document.createElement('td');
        const pct = Math.max(10, Math.round((Math.max(1, item.width) / totalRowWidth) * 100));
        td.setAttribute(
          'style',
          `width:${pct}%;vertical-align:top;padding:4px 6px;border:none;`
        );
        td.appendChild(item.el);
        tr.appendChild(td);
      });

      // Lengkapi sel kosong jika baris terakhir punya kolom lebih sedikit
      for (let k = rowItems.length; k < maxCols; k++) {
        const emptyTd = document.createElement('td');
        emptyTd.setAttribute('style', 'padding:4px 6px;border:none;');
        tr.appendChild(emptyTd);
      }

      tbody.appendChild(tr);
    }

    layoutTable.appendChild(tbody);
    gridEl.replaceWith(layoutTable);
  }

  // Konversi lencana (badge) agar rapi 1 baris di tengah tanpa menumpuk di Microsoft Word
  const badgeEls = Array.from(root.querySelectorAll<HTMLElement>('[data-word-badge="true"]'));
  for (const badge of badgeEls) {
    const badgeTable = document.createElement('table');
    badgeTable.setAttribute('align', 'center');
    badgeTable.setAttribute(
      'style',
      'width:auto;margin:4px auto 6px auto;border-collapse:collapse;border:none;'
    );
    const tbody = document.createElement('tbody');
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    const existingStyle = badge.getAttribute('style') || '';
    td.setAttribute(
      'style',
      `${existingStyle};text-align:center;white-space:nowrap;vertical-align:middle;`
    );
    td.innerHTML = badge.innerHTML;
    tr.appendChild(td);
    tbody.appendChild(tr);
    badgeTable.appendChild(tbody);
    badge.replaceWith(badgeTable);
  }
}

/**
 * Menghasilkan file Microsoft Word (.doc) langsung dari konten pratinjau dan mengunduhnya ke perangkat pengguna.
 */
export async function downloadElementAsWord(
  element: HTMLElement | null,
  options: PrintOptions = {}
): Promise<void> {
  if (!element) return;

  const rawTitle = options.title || document.title || 'Dokumen_SI_Kurikulum_TK_Ceria';
  const fileName = sanitizeFileName(rawTitle, '.doc');
  const orientation = options.orientation === 'landscape' ? 'landscape' : 'portrait';
  const renderWidthPx = orientation === 'landscape' ? 1050 : 760;

  const { stage, clone } = prepareOffscreenStage(element, renderWidthPx);

  try {
    await inlineCloneImages(clone);
    await waitForFontsAndLayout();

    // Ubah pemisah halaman batch (seperti Raport 1 kelas) menjadi page break Word
    const pageBreakEls = Array.from(clone.querySelectorAll<HTMLElement>('.page-break'));
    pageBreakEls.forEach((el) => {
      el.classList.remove('border-b-2', 'border-dashed', 'border-slate-200', 'pb-8');
      el.style.borderBottom = 'none';
      el.style.paddingBottom = '0';
      const breakMarker = document.createElement('div');
      breakMarker.innerHTML = '<br clear="all" style="page-break-before:always;mso-break-type:page-break;" />';
      el.after(breakMarker);
    });

    inlineComputedStylesForWord(clone);
    convertGridsToWordTables(clone);

    // Bersihkan atribut data-* sementara dan class Tailwind yang tidak diperlukan Word
    clone.querySelectorAll<HTMLElement>('*').forEach((el) => {
      el.removeAttribute('class');
      el.removeAttribute('data-word-grid');
      el.removeAttribute('data-word-grid-tops');
      el.removeAttribute('data-word-grid-widths');
      el.removeAttribute('data-word-badge');
    });
    clone.removeAttribute('class');

    const pageSizeCss =
      orientation === 'landscape'
        ? 'size: 29.7cm 21.0cm; mso-page-orientation: landscape; margin: 1.4cm 1.4cm 1.4cm 1.4cm;'
        : 'size: 21.0cm 29.7cm; mso-page-orientation: portrait; margin: 1.5cm 1.5cm 1.5cm 1.5cm;';

    const wordHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${rawTitle}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page WordSection1 {
      ${pageSizeCss}
    }
    div.WordSection1 {
      page: WordSection1;
    }
    body {
      font-family: "Calibri", "Arial", sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 0;
    }
    table {
      border-collapse: collapse;
      width: 100%;
    }
    tr {
      page-break-inside: avoid;
    }
    img {
      display: inline-block;
    }
  </style>
</head>
<body>
  <div class="WordSection1">
    ${clone.innerHTML}
  </div>
</body>
</html>`;

    const blob = new Blob(['\ufeff', wordHtml], {
      type: 'application/msword;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } finally {
    stage.remove();
  }
}

/**
 * Alias kompatibilitas untuk ekspor PDF.
 */
export async function printElementContent(
  element: HTMLElement | null,
  options: PrintOptions = {}
): Promise<void> {
  await downloadElementAsPdf(element, options);
}
