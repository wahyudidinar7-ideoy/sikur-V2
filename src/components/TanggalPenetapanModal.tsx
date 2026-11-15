import React, { useState, useEffect } from 'react';
import { Calendar, Check } from 'lucide-react';

interface TanggalPenetapanModalProps {
  isOpen: boolean;
  title: string;
  initialValue: string;
  placeholder?: string;
  helperText?: string;
  cityPrefix?: string;
  applyAllLabel?: string;
  onClose: () => void;
  onSave: (value: string, applyAll?: boolean) => void;
}

const BULAN_INDO = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function formatDateToIndonesian(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  const monthName = BULAN_INDO[monthIdx] || parts[1];
  return `${day} ${monthName} ${year}`;
}

export const TanggalPenetapanModal: React.FC<TanggalPenetapanModalProps> = ({
  isOpen,
  title,
  initialValue,
  placeholder = 'Contoh: 14 Juli 2026',
  helperText,
  cityPrefix,
  applyAllLabel,
  onClose,
  onSave,
}) => {
  const [tanggalText, setTanggalText] = useState(initialValue);
  const [pickerDate, setPickerDate] = useState('');
  const [applyAll, setApplyAll] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTanggalText(initialValue);
      setPickerDate('');
      setApplyAll(false);
    }
  }, [isOpen, initialValue]);

  if (!isOpen) return null;

  const handleDatePickerChange = (iso: string) => {
    setPickerDate(iso);
    if (!iso) return;
    const formatted = formatDateToIndonesian(iso);
    setTanggalText(cityPrefix ? `${cityPrefix}, ${formatted}` : formatted);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs no-print">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-amber-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <h3 className="font-display font-bold text-lg text-slate-800">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center text-sm"
          >
            ✕
          </button>
        </div>

        <div className="space-y-3.5 my-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Tanggal Penetapan Dokumen
            </label>
            <input
              type="text"
              placeholder={placeholder}
              value={tanggalText}
              onChange={(e) => setTanggalText(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:outline-hidden font-semibold text-slate-800"
            />
            {helperText && (
              <p className="text-[11px] text-slate-500 mt-1">{helperText}</p>
            )}
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Atau Pilih dari Kalender
            </label>
            <input
              type="date"
              value={pickerDate}
              onChange={(e) => handleDatePickerChange(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:outline-hidden text-slate-700"
            />
          </div>

          {applyAllLabel && (
            <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={applyAll}
                onChange={(e) => setApplyAll(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-xs font-medium text-slate-700">{applyAllLabel}</span>
            </label>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => onSave(tanggalText, applyAll)}
            className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Simpan Tanggal</span>
          </button>
        </div>
      </div>
    </div>
  );
};
