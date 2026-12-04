import React, { useMemo } from 'react';
import { HistoryItem } from '../types';

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function buildInitialDailyListeningSeconds(): Record<string, number> {
  const now = new Date();
  const sampleDailySeconds = [3900, 5400, 2700, 6300, 4500, 7200, 2400];
  const initialMap: Record<string, number> = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = getLocalDateKey(d);
    initialMap[key] = sampleDailySeconds[6 - i] || 1800;
  }
  return initialMap;
}

interface DailyPoint {
  dateKey: string;
  dayLabel: string;
  fullDateLabel: string;
  hours: number;
  minutes: number;
  totalSeconds: number;
  isToday: boolean;
}

interface ListeningHistoryChartProps {
  dailyListeningSeconds: Record<string, number>;
  history: HistoryItem[];
}

const SHORT_WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function formatListeningSummary(totalSec: number): string {
  const totalMinutes = Math.round(totalSec / 60);
  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }
  const hrs = (totalSec / 3600).toFixed(1);
  return `${hrs} h`;
}

export const ListeningHistoryChart: React.FC<ListeningHistoryChartProps> = ({
  dailyListeningSeconds,
  history,
}) => {
  const { chartData, maxSec, total7DaysSec, avgDailySec } = useMemo(() => {
    const now = new Date();
    const todayKey = getLocalDateKey(now);

    const historySecByDate: Record<string, number> = {};
    for (const item of history) {
      const k = getLocalDateKey(new Date(item.playedAt));
      const listenedSec = Math.max(item.lastPosition || 0, 180);
      historySecByDate[k] = (historySecByDate[k] || 0) + listenedSec;
    }

    const points: DailyPoint[] = [];
    let sumSec = 0;
    let peakSec = 1800;

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = getLocalDateKey(d);
      const storedSec = dailyListeningSeconds[key] ?? 0;
      const effectiveSec = Math.max(storedSec, historySecByDate[key] ?? 0);
      sumSec += effectiveSec;
      if (effectiveSec > peakSec) peakSec = effectiveSec;

      points.push({
        dateKey: key,
        dayLabel: key === todayKey ? 'Hoy' : SHORT_WEEKDAYS[d.getDay()],
        fullDateLabel: d.toLocaleDateString('es-ES', {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
        }),
        hours: Number((effectiveSec / 3600).toFixed(1)),
        minutes: Math.round(effectiveSec / 60),
        totalSeconds: effectiveSec,
        isToday: key === todayKey,
      });
    }

    return {
      chartData: points,
      maxSec: peakSec,
      total7DaysSec: sumSec,
      avgDailySec: Math.round(sumSec / 7),
    };
  }, [dailyListeningSeconds, history]);

  return (
    <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50 dark:bg-[#090A0F]/80 border border-slate-200/80 dark:border-white/[0.06] space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs sm:text-[13px] font-medium text-slate-700 dark:text-slate-300">
          Últimos 7 días
        </span>
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
          <span>
            Total <strong className="text-slate-900 dark:text-white">{formatListeningSummary(total7DaysSec)}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Media <strong className="text-slate-700 dark:text-slate-300">{formatListeningSummary(avgDailySec)}/día</strong>
          </span>
        </div>
      </div>

      {/* Lightweight Native CSS Bar Chart (Replaces Recharts) */}
      <div className="grid grid-cols-7 gap-2 items-end h-24 pt-2">
        {chartData.map((point) => {
          const heightPct =
            point.totalSeconds > 0
              ? Math.max(10, Math.round((point.totalSeconds / maxSec) * 100))
              : 4;
          return (
            <div
              key={point.dateKey}
              className="flex flex-col items-center justify-end h-full gap-1.5"
              title={`${point.fullDateLabel}: ${formatListeningSummary(point.totalSeconds)}`}
            >
              <span className="text-[12px] text-slate-500 dark:text-slate-400 font-mono-tabular leading-none">
                {point.totalSeconds >= 3600 ? `${point.hours}h` : `${point.minutes}m`}
              </span>
              <div className="w-full max-w-[28px] flex-1 flex items-end bg-slate-200/70 dark:bg-white/[0.06] rounded-md overflow-hidden">
                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full rounded-md transition-all duration-300 ${
                    point.isToday
                      ? 'bg-amber-500'
                      : 'bg-slate-400 dark:bg-slate-600'
                  }`}
                />
              </div>
              <span
                className={`text-xs font-mono-tabular leading-none ${
                  point.isToday
                    ? 'font-semibold text-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {point.dayLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
