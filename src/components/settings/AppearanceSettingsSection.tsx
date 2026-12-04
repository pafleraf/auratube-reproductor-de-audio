import React from 'react';
import { Clock, Monitor, Moon, Sun } from 'lucide-react';
import { NightDimSettings, ThemeMode } from '../../domain/storageKeys';

interface AppearanceSettingsSectionProps {
  themeMode: ThemeMode;
  systemPrefersDark: boolean;
  isDarkTheme: boolean;
  nightDim: NightDimSettings;
  isNightDimActive: boolean;
  systemClock: { hour: number; formatted: string };
  onChangeThemeMode: (mode: ThemeMode) => void;
  onChangeNightDim: React.Dispatch<React.SetStateAction<NightDimSettings>>;
  onNotify: (text: string, type?: 'info' | 'error') => void;
}

export const AppearanceSettingsSection: React.FC<AppearanceSettingsSectionProps> = ({
  themeMode,
  systemPrefersDark,
  isDarkTheme,
  nightDim,
  isNightDimActive,
  systemClock,
  onChangeThemeMode,
  onChangeNightDim,
  onNotify,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs sm:text-sm font-semibold font-display text-slate-900 dark:text-white">
          01. Apariencia y Brillo Nocturno
        </h3>
        <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-mono-tabular">
          <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
          <span>{systemClock.formatted}</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-600 dark:text-amber-300">
            {isDarkTheme ? 'Modo Oscuro' : 'Modo Claro'}
          </span>
        </span>
      </div>

      {/* Theme Mode Selector: Claro / Oscuro / Sistema */}
      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
          Tema de interfaz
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
                title: 'Interfaz clara (Blanco alabastro)',
              },
              {
                id: 'dark',
                label: 'Oscuro',
                Icon: Moon,
                title: 'Interfaz oscura (Estudio nocturno)',
              },
              {
                id: 'system',
                label: 'Sistema',
                Icon: Monitor,
                title: 'Tema automático según sistema',
              },
            ] as const
          ).map(({ id, label, Icon, title }) => {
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
                title={title}
                aria-pressed={isSelected}
                className={`min-h-[38px] px-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 font-semibold shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Nocturnal Dimmer Mode Selector: Auto (Hora) / Forzar / Apagado */}
      <div className="space-y-1.5 pt-2 border-t border-slate-200/80 dark:border-white/[0.07]">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Atenuación nocturna (Modo oscuro)
          </span>
          {isNightDimActive && (
            <span className="font-mono-tabular text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
              Activa (-{nightDim.dimLevelPct}%)
            </span>
          )}
        </div>
        <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-[#090A0F] p-1 rounded-xl border border-slate-200 dark:border-white/10">
          {(
            [
              { id: 'auto', label: 'Auto (Hora)' },
              { id: 'forced', label: 'Forzar' },
              { id: 'off', label: 'Apagado' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                onChangeNightDim((prev) => ({ ...prev, mode: m.id }));
                if (m.id === 'forced' && !isDarkTheme) {
                  onChangeThemeMode('dark');
                }
                onNotify(
                  m.id === 'auto'
                    ? `Atenuación automática (${String(nightDim.startHour).padStart(
                        2,
                        '0'
                      )}:00 - ${String(nightDim.endHour).padStart(2, '0')}:00)`
                    : m.id === 'forced'
                    ? 'Tema oscuro OLED y atenuación forzados'
                    : 'Atenuación nocturna desactivada'
                );
              }}
              className={`min-h-[36px] px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                nightDim.mode === m.id
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Automatic System Hour Window Selector */}
      {nightDim.mode === 'auto' && (
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
              Activar desde
            </label>
            <select
              value={nightDim.startHour}
              onChange={(e) =>
                onChangeNightDim((prev) => ({
                  ...prev,
                  startHour: parseInt(e.target.value, 10),
                }))
              }
              className="w-full h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-slate-100 font-mono-tabular focus:outline-none focus:border-amber-500"
            >
              {[18, 19, 20, 21, 22, 23, 0].map((hr) => (
                <option key={hr} value={hr}>
                  {String(hr).padStart(2, '0')}:00
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
              Hasta las
            </label>
            <select
              value={nightDim.endHour}
              onChange={(e) =>
                onChangeNightDim((prev) => ({
                  ...prev,
                  endHour: parseInt(e.target.value, 10),
                }))
              }
              className="w-full h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-slate-100 font-mono-tabular focus:outline-none focus:border-amber-500"
            >
              {[5, 6, 7, 8, 9, 10].map((hr) => (
                <option key={hr} value={hr}>
                  {String(hr).padStart(2, '0')}:00
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Brightness Attenuation Slider & Pure OLED Black Toggle */}
      <div className="space-y-2.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-700 dark:text-slate-300">
              Nivel de atenuación de brillo
            </span>
            <span className="text-amber-600 dark:text-amber-400 font-mono-tabular font-semibold">
              -{nightDim.dimLevelPct}%
            </span>
          </div>
          <input
            type="range"
            min={15}
            max={75}
            step={5}
            value={nightDim.dimLevelPct}
            onChange={(e) =>
              onChangeNightDim((prev) => ({
                ...prev,
                dimLevelPct: parseInt(e.target.value, 10),
              }))
            }
            className="w-full h-5 audio-scrubber bg-slate-200 dark:bg-white/10 rounded-full"
            aria-label="Nivel de atenuación de brillo"
          />
        </div>

        <button
          type="button"
          onClick={() =>
            onChangeNightDim((prev) => ({
              ...prev,
              pureOledBlack: !prev.pureOledBlack,
            }))
          }
          className="w-full min-h-[38px] px-3 rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 hover:border-amber-500/40 flex items-center justify-between text-xs text-slate-800 dark:text-slate-200 cursor-pointer transition-colors"
        >
          <span>Tema OLED Negro Puro (#000000)</span>
          <span
            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold font-mono-tabular ${
              nightDim.pureOledBlack
                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                : 'bg-slate-200 dark:bg-white/5 text-slate-600 dark:text-slate-400'
            }`}
          >
            {nightDim.pureOledBlack ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>
    </div>
  );
};
