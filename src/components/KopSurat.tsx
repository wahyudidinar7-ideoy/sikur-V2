import React from 'react';

interface KopSuratProps {
  className?: string;
}

export const KopSurat: React.FC<KopSuratProps> = ({ className = '' }) => {
  return (
    <div className={`border-b-2 border-slate-900 pb-3 text-center ${className}`.trim()}>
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
  );
};
