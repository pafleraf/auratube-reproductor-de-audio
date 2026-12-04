import React from 'react';
import { Monitor, Moon, Sun, Volume2 } from 'lucide-react';
import { ThemeMode } from '../../domain/storageKeys';
import {
  COMPRESSOR_PRESETS,
  DynamicCompressorSettings,
} from '../../hooks/useAudioCompressor';

interface AppearanceSettingsSectionProps {
  themeMode: ThemeMode;
  systemPrefersDark: boolean;
  compressorSettings: DynamicCompressorSettings;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onChangeCompressorSettings: React.Dispatch<React.SetStateAction<DynamicCompressorSettings>>;
  onNotify: (text: string, type?: 'info' | 'error') => void;
}

export const AppearanceSettingsSection: React.FC<AppearanceSettingsSectionProps> = ({
  themeMode,
  systemPrefersDark,
  compressorSettings,
  onChangeThemeMode,
  onChangeCompressorSettings,
  onNotify,
}) => {
  const handleToggleVolumeLeveling = () => {
    const nextEnabled = !compressorSettings.enabled;
    onChangeCompressorSettings({
      enabled: nextEnabled,
      ...COMPRESSOR_PRESETS.balanced,
    });
    onNotify(
      nextEnabled
        ? 'Igualación de volumen entre pistas activada'
        : 'Igualación de volumen desactivada'
    );
  };

  return (
    <div className="space-y-5">
      {/* 1. Theme Mode Selector: Claro / Oscuro / Sistema */}
      <div className="space-y-2">
        <span className="block text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-white">
          Tema
        </span>
        <div
          role="group"
          aria-label="Seleccionar tema de interfaz"
          className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-[#090A0F] p-1 rounded-xl border border-slate-200 dark:border-white/10"
        >
          {(
            [
              {
                id: 'light',
                label: 'Claro',
                Icon: Sun,
              },
              {
                id: 'dark',
                label: 'Oscuro',
                Icon: Moon,
              },
              {
                id: 'system',
                label: 'Sistema',
                Icon: Monitor,
              },
            ] as const
          ).map(({ id, label, Icon }) => {
            const isSelected = themeMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onChangeThemeMode(id);
                  onNotify(
                    id === 'light'
                      ? 'Tema claro activado'
                      : id === 'dark'
                      ? 'Tema oscuro activado'
                      : `Tema según sistema (${systemPrefersDark ? 'Oscuro' : 'Claro'})`
                  );
                }}
                aria-pressed={isSelected}
                className={`min-h-[44px] px-3 rounded-lg text-xs sm:text-[13px] font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 font-semibold shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Audio Volume Leveling Switch ("Igualar volumen entre pistas") */}
      <div className="pt-4 border-t border-slate-200 dark:border-white/10">
        <button
          type="button"
          role="switch"
          aria-checked={compressorSettings.enabled}
          onClick={handleToggleVolumeLeveling}
          className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 hover:bg-slate-100/80 dark:hover:bg-white/[0.04] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Volume2 className="w-4.5 h-4.5 text-slate-500 dark:text-slate-400 shrink-0" />
            <div className="min-w-0">
              <span className="block text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-white">
                Igualar volumen entre pistas
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Suaviza las diferencias de volumen entre vídeos y episodios
              </span>
            </div>
          </div>

          <span
            className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
              compressorSettings.enabled
                ? 'bg-amber-500 justify-end'
                : 'bg-slate-300 dark:bg-slate-700 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
          </span>
        </button>
      </div>
    </div>
  );
};
