import React from 'react';
import { Columns2 } from 'lucide-react';
import { ButtonScale } from '../../domain/storageKeys';

interface LayoutSettingsSectionProps {
  isSplitLayout: boolean;
  leftSplitPct: number;
  rightBtnScale: ButtonScale;
  onChangeLeftSplitPct: (pct: number) => void;
  onChangeRightBtnScale: (scale: ButtonScale) => void;
  onNotify: (text: string, type?: 'info' | 'error') => void;
}

export const LayoutSettingsSection: React.FC<LayoutSettingsSectionProps> = ({
  isSplitLayout,
  leftSplitPct,
  rightBtnScale,
  onChangeLeftSplitPct,
  onChangeRightBtnScale,
  onNotify,
}) => {
  return (
    <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs sm:text-sm font-semibold font-display text-slate-900 dark:text-white flex items-center gap-1.5">
          <Columns2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <span>02. Diseño y Visualización</span>
        </h3>
        <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
          {isSplitLayout ? `${leftSplitPct}% / ${100 - leftSplitPct}%` : 'Vista vertical'}
        </span>
      </div>

      {/* Split Ratio Selector: 35/65, 42/58, 50/50 */}
      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
          Proporción de paneles (Reproductor / Biblioteca)
        </span>
        <div
          role="group"
          aria-label="Ajustar proporción de ancho entre reproductor y biblioteca"
          className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-[#090A0F] p-1 rounded-xl border border-slate-200 dark:border-white/10"
        >
          {[
            { label: '35/65', pct: 35, desc: 'Más espacio para listas' },
            { label: '42/58', pct: 42, desc: 'Equilibrio estudio' },
            { label: '50/50', pct: 50, desc: 'Columnas iguales' },
          ].map((preset) => {
            const isSelected = Math.abs(leftSplitPct - preset.pct) <= 3;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  onChangeLeftSplitPct(preset.pct);
                  onNotify(`Proporción de pantalla ajustada a ${preset.label}`);
                }}
                title={preset.desc}
                aria-pressed={isSelected}
                className={`min-h-[38px] px-2.5 rounded-lg text-xs font-mono-tabular transition-all cursor-pointer flex flex-col items-center justify-center ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Se aplica en escritorio y móvil horizontal. También puedes arrastrar la barra divisoria central.
        </p>
      </div>

      {/* Button & List Row Scale Selector: S / M / L */}
      <div className="space-y-1.5 pt-1">
        <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
          Tamaño de botones y filas en biblioteca
        </span>
        <div
          role="group"
          aria-label="Tamaño de botones en listas"
          className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-[#090A0F] p-1 rounded-xl border border-slate-200 dark:border-white/10"
        >
          {(
            [
              { id: 'sm', label: 'S · Compacto' },
              { id: 'md', label: 'M · Estándar' },
              { id: 'lg', label: 'L · Grande' },
            ] as const
          ).map((sz) => {
            const isSelected = rightBtnScale === sz.id;
            return (
              <button
                key={sz.id}
                type="button"
                onClick={() => {
                  onChangeRightBtnScale(sz.id);
                  onNotify(`Tamaño de controles ajustado a ${sz.label}`);
                }}
                aria-pressed={isSelected}
                className={`min-h-[36px] px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 font-semibold shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {sz.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
