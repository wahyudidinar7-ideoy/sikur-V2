// Aset grafis vektor (SVG Data URL) untuk Logo PGRI serta utilitas simpan & ekspor logo sampul raport PAUD
// Disimpan sebagai data URL agar tetap tajam pada pratinjau layar, cetak F4/A4, ekspor PDF, dan ekspor Word (.doc).

export const COVER_LOGO_STORAGE_KEY = 'si_kurikulum_raport_cover_logo_v1';
export const COVER_LOGO_UPDATED_EVENT = 'si-kurikulum-cover-logo-updated';

export const LOGO_PGRI_SVG = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 220 220" width="220" height="220">
  <defs>
    <linearGradient id="pgriGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FDE047"/>
      <stop offset="50%" stop-color="#F59E0B"/>
      <stop offset="100%" stop-color="#B45309"/>
    </linearGradient>
    <linearGradient id="pgriGreen" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#059669"/>
      <stop offset="100%" stop-color="#064E3B"/>
    </linearGradient>
    <linearGradient id="pgriFlame" x1="0%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="#DC2626"/>
      <stop offset="55%" stop-color="#F97316"/>
      <stop offset="100%" stop-color="#FDE047"/>
    </linearGradient>
    <path id="pgriTopArc" d="M 38,112 A 72,72 0 0,1 182,112"/>
  </defs>

  <!-- Lingkaran Cakra / Roda Gigi Luar PGRI -->
  <circle cx="110" cy="110" r="102" fill="#FFFFFF" stroke="#065F46" stroke-width="5"/>
  <circle cx="110" cy="110" r="95" fill="none" stroke="url(#pgriGold)" stroke-width="2.5" stroke-dasharray="6 4"/>

  <!-- Perisai Segi Lima (Pancasila) -->
  <polygon points="110,22 184,74 156,164 64,164 36,74" fill="url(#pgriGreen)" stroke="url(#pgriGold)" stroke-width="4.5" stroke-linejoin="round"/>
  <polygon points="110,30 176,77 151,156 69,156 44,77" fill="none" stroke="#ECFDF5" stroke-width="1.4" opacity="0.75"/>

  <!-- Sayap 5 Helai Kiri & Kanan (Lambang Pengabdian Guru) -->
  <g fill="#FFFFFF" stroke="#D97706" stroke-width="1">
    <!-- Kiri -->
    <path d="M105,112 C84,108 62,96 49,80 C66,85 83,92 105,103 Z"/>
    <path d="M105,118 C82,115 62,107 52,95 C68,99 84,105 105,111 Z"/>
    <path d="M105,124 C85,123 68,118 58,109 C72,111 86,115 105,119 Z"/>
    <path d="M105,130 C89,130 74,127 65,120 C77,121 89,124 105,126 Z"/>
    <path d="M105,135 C92,136 80,134 73,129 C82,130 93,131 105,132 Z"/>
    <!-- Kanan -->
    <path d="M115,112 C136,108 158,96 171,80 C154,85 137,92 115,103 Z"/>
    <path d="M115,118 C138,115 158,107 168,95 C152,99 136,105 115,111 Z"/>
    <path d="M115,124 C135,123 152,118 162,109 C148,111 134,115 115,119 Z"/>
    <path d="M115,130 C131,130 146,127 155,120 C143,121 131,124 115,126 Z"/>
    <path d="M115,135 C128,136 140,134 147,129 C138,130 127,131 115,132 Z"/>
  </g>

  <!-- Sinar Cahaya Obor -->
  <g stroke="#FDE047" stroke-width="2" stroke-linecap="round" opacity="0.9">
    <line x1="110" y1="36" x2="110" y2="45"/>
    <line x1="88" y1="44" x2="94" y2="52"/>
    <line x1="132" y1="44" x2="126" y2="52"/>
    <line x1="77" y1="62" x2="86" y2="66"/>
    <line x1="143" y1="62" x2="134" y2="66"/>
  </g>

  <!-- Obor / Suluh Pendidikan -->
  <path d="M110,48 C118,61 124,71 118,82 C115,87 105,87 102,82 C96,71 102,61 110,48 Z" fill="url(#pgriFlame)"/>
  <path d="M110,59 C114,67 116,74 113,80 C111,83 109,83 107,80 C104,74 106,67 110,59 Z" fill="#FEF08A"/>
  <rect x="104" y="84" width="12" height="5" rx="2" fill="url(#pgriGold)"/>
  <polygon points="105,89 115,89 113,124 107,124" fill="url(#pgriGold)" stroke="#92400E" stroke-width="0.8"/>

  <!-- Buku Terbuka (Sumber Ilmu) -->
  <path d="M78,128 Q94,121 110,130 Q126,121 142,128 L139,147 Q125,140 110,148 Q95,140 81,147 Z" fill="#FFFFFF" stroke="#065F46" stroke-width="1.8"/>
  <line x1="110" y1="130" x2="110" y2="148" stroke="#065F46" stroke-width="1.6"/>
  <line x1="85" y1="134" x2="104" y2="135" stroke="#94A3B8" stroke-width="1.2"/>
  <line x1="85" y1="139" x2="104" y2="140" stroke="#94A3B8" stroke-width="1.2"/>
  <line x1="116" y1="135" x2="135" y2="134" stroke="#94A3B8" stroke-width="1.2"/>
  <line x1="116" y1="140" x2="135" y2="139" stroke="#94A3B8" stroke-width="1.2"/>

  <!-- Pita Merah Putih & Tulisan PGRI -->
  <path d="M46,160 Q110,174 174,160 L169,184 Q110,198 51,184 Z" fill="#B91C1C" stroke="url(#pgriGold)" stroke-width="2"/>
  <path d="M51,173 Q110,187 169,173 L167,183 Q110,196 53,183 Z" fill="#FFFFFF"/>
  <rect x="78" y="156" width="64" height="24" rx="8" fill="#065F46" stroke="url(#pgriGold)" stroke-width="2"/>
  <text x="110" y="173" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="14" font-weight="900" letter-spacing="1.5" fill="#FFFFFF">PGRI</text>

  <!-- Teks Melingkar Atas -->
  <text font-family="Arial, Helvetica, sans-serif" font-size="8.4" font-weight="800" fill="#064E3B" letter-spacing="0.9">
    <textPath href="#pgriTopArc" xlink:href="#pgriTopArc" startOffset="50%" text-anchor="middle">PERSATUAN GURU REPUBLIK INDONESIA</textPath>
  </text>
</svg>`;

const CORNER_ORNAMENT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <path d="M6,58 L6,18 Q6,6 18,6 L58,6" fill="none" stroke="#059669" stroke-width="4" stroke-linecap="round"/>
  <path d="M13,48 L13,20 Q13,13 20,13 L48,13" fill="none" stroke="#F59E0B" stroke-width="2.2" stroke-linecap="round"/>
  <circle cx="16" cy="16" r="5" fill="#FBBF24" stroke="#B45309" stroke-width="1.2"/>
  <circle cx="29" cy="11" r="2.6" fill="#10B981"/>
  <circle cx="11" cy="29" r="2.6" fill="#10B981"/>
  <path d="M22,22 Q30,18 32,26 Q24,30 22,22 Z" fill="#34D399" opacity="0.85"/>
</svg>`;

export const LOGO_PGRI_DATA_URL = `data:image/svg+xml;utf8,${encodeURIComponent(LOGO_PGRI_SVG)}`;
export const CORNER_ORNAMENT_DATA_URL = `data:image/svg+xml;utf8,${encodeURIComponent(CORNER_ORNAMENT_SVG)}`;

export function loadSavedCoverLogo(): string | null {
  try {
    const val = localStorage.getItem(COVER_LOGO_STORAGE_KEY);
    return val && val.trim().length > 0 ? val : null;
  } catch {
    return null;
  }
}

export function getActiveCoverLogo(): string {
  return loadSavedCoverLogo() || LOGO_PGRI_DATA_URL;
}

export function saveCoverLogo(dataUrl: string | null): void {
  const normalized = dataUrl && dataUrl.trim().length > 0 ? dataUrl : null;
  try {
    if (normalized) {
      localStorage.setItem(COVER_LOGO_STORAGE_KEY, normalized);
    } else {
      localStorage.removeItem(COVER_LOGO_STORAGE_KEY);
    }
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi
  }
  try {
    window.dispatchEvent(new CustomEvent(COVER_LOGO_UPDATED_EVENT, { detail: normalized }));
  } catch {
    // Abaikan jika environment tidak mendukung CustomEvent
  }
}

function triggerFileDownload(blobOrUrl: Blob | string, fileName: string): void {
  const isBlob = typeof blobOrUrl !== 'string';
  const url = isBlob ? URL.createObjectURL(blobOrUrl) : blobOrUrl;
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (isBlob) {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export async function exportLogoAsPng(
  logoSrc: string,
  fileName = 'logo-sampul-raport.png'
): Promise<void> {
  const src = logoSrc || LOGO_PGRI_DATA_URL;
  await new Promise<void>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = 512;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const iw = img.naturalWidth || size;
        const ih = img.naturalHeight || size;
        const ratio = Math.min(size / iw, size / ih);
        const drawW = Math.round(iw * ratio);
        const drawH = Math.round(ih * ratio);
        const offsetX = Math.round((size - drawW) / 2);
        const offsetY = Math.round((size - drawH) / 2);
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      }
      canvas.toBlob((blob) => {
        if (blob) {
          triggerFileDownload(blob, fileName);
        } else {
          triggerFileDownload(src, fileName);
        }
        resolve();
      }, 'image/png');
    };
    img.onerror = () => {
      triggerFileDownload(src, fileName);
      resolve();
    };
    img.src = src;
  });
}

export function exportPgriLogoAsSvg(fileName = 'logo-pgri-sampul-raport.svg'): void {
  const blob = new Blob([LOGO_PGRI_SVG], { type: 'image/svg+xml;charset=utf-8' });
  triggerFileDownload(blob, fileName);
}
