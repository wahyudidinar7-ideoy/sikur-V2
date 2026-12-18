import React, { useEffect, useState } from 'react';
import {
  COVER_LOGO_STORAGE_KEY,
  COVER_LOGO_UPDATED_EVENT,
  getActiveCoverLogo,
} from '../utils/coverArt';

interface KopSuratProps {
  className?: string;
}

export const KopSurat: React.FC<KopSuratProps> = ({ className = '' }) => {
  const [logoSrc, setLogoSrc] = useState<string>(() => getActiveCoverLogo());

  useEffect(() => {
    const syncLogo = () => {
      setLogoSrc(getActiveCoverLogo());
    };

    const handleStorage = (e: StorageEvent) => {
      if (!e.key || e.key === COVER_LOGO_STORAGE_KEY) {
        syncLogo();
      }
    };

    window.addEventListener(COVER_LOGO_UPDATED_EVENT, syncLogo);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(COVER_LOGO_UPDATED_EVENT, syncLogo);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return (
    <div className={`border-b-2 border-slate-900 pb-3 ${className}`.trim()}>
      <div className="flex flex-row items-center justify-between gap-3">
        <div className="w-16 sm:w-[72px] shrink-0 flex items-center justify-center">
          <img
            src={logoSrc}
            alt="Logo TK PGRI Putra Harapan"
            className="w-14 h-14 sm:w-16 sm:h-16 object-contain"
          />
        </div>

        <div className="flex-1 min-w-0 text-center">
          <p className="text-[11px] uppercase tracking-wider font-sans font-bold text-slate-700 leading-tight">
            YAYASAN PERWAKILAN YPLP PGRI KABUPATEN PANGANDARAN
          </p>
          <h2 className="font-display font-extrabold text-lg lg:text-xl text-slate-900 uppercase tracking-wide mt-0.5 leading-tight">
            TK PGRI PUTRA HARAPAN
          </h2>
          <p className="text-[11px] font-sans font-bold text-slate-700 mt-0.5 leading-tight">
            NPSN: 69887121
          </p>
          <p className="text-[11px] font-sans text-slate-600 mt-0.5 leading-snug">
            Dusun Ciawitali RT. 01 RW. 08, Desa Pamotan, Kec. Kalipucang, Kab. Pangandaran, Prov. Jawa Barat 46397
          </p>
          <p className="text-[11px] font-sans text-slate-600 mt-0.5 leading-tight">
            Email: tkputraharapankalipucang@gmail.com • Telp./HP: 082128794544
          </p>
        </div>

        <div className="w-16 sm:w-[72px] h-1 shrink-0" aria-hidden="true" />
      </div>
    </div>
  );
};
