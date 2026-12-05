import { useCallback, useEffect, useState } from 'react';
import { ActiveTab } from '../types';
import { STORAGE_KEYS, ThemeMode } from '../domain/storageKeys';
import { usePersistedState } from './usePersistedState';

interface UseAppearanceOptions {
  notify: (text: string, type?: 'info' | 'error') => void;
}

export function useAppearance({ notify }: UseAppearanceOptions) {
  const [isMobileLandscape, setIsMobileLandscape] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth > window.innerHeight &&
      (window.innerHeight <= 560 || window.innerWidth < 1024)
    );
  });

  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth >= 1024;
  });

  const [activeTab, setActiveTabState] = useState<ActiveTab>('player');
  const [tabTransitionDir, setTabTransitionDir] = useState<'forward' | 'backward'>('forward');
  const [tabTransitionTick, setTabTransitionTick] = useState<0 | 1>(0);

  const setActiveTab = useCallback((next: ActiveTab | ((prev: ActiveTab) => ActiveTab)) => {
    setActiveTabState((prev) => {
      const resolved = typeof next === 'function' ? next(prev) : next;
      if (resolved !== prev) {
        const order: Record<ActiveTab, number> = {
          player: 0,
          library: 1,
          channels: 2,
        };
        setTabTransitionDir(order[resolved] >= order[prev] ? 'forward' : 'backward');
        setTabTransitionTick((t) => (t === 0 ? 1 : 0));
      }
      return resolved;
    });
  }, []);

  const swipeTab = useCallback((direction: 'next' | 'prev') => {
    const orderedTabs: ReadonlyArray<ActiveTab> = ['player', 'library', 'channels'];
    setActiveTabState((prev) => {
      const currentIdx = orderedTabs.indexOf(prev);
      const nextIdx =
        direction === 'next'
          ? Math.min(orderedTabs.length - 1, currentIdx + 1)
          : Math.max(0, currentIdx - 1);
      const resolved = orderedTabs[nextIdx];
      if (resolved && resolved !== prev) {
        setTabTransitionDir(direction === 'next' ? 'forward' : 'backward');
        setTabTransitionTick((t) => (t === 0 ? 1 : 0));
        return resolved;
      }
      return prev;
    });
  }, []);

  const tabTransitionClass =
    tabTransitionDir === 'forward'
      ? tabTransitionTick === 0
        ? 'tab-transition-forward-a'
        : 'tab-transition-forward-b'
      : tabTransitionTick === 0
      ? 'tab-transition-backward-a'
      : 'tab-transition-backward-b';

  useEffect(() => {
    const updateViewportMode = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const mobileLand = w > h && (h <= 560 || w < 1024);
      const desk = w >= 1024 && !mobileLand;
      setIsMobileLandscape(mobileLand);
      setIsDesktop(desk);
    };

    updateViewportMode();
    window.addEventListener('resize', updateViewportMode);
    window.addEventListener('orientationchange', updateViewportMode);
    return () => {
      window.removeEventListener('resize', updateViewportMode);
      window.removeEventListener('orientationchange', updateViewportMode);
    };
  }, []);

  const isSplitLayout = isMobileLandscape || isDesktop;
  const rightActiveTab: Exclude<ActiveTab, 'player'> =
    activeTab === 'channels' ? 'channels' : 'library';

  // Standard 44px minimum touch target classes recommended by Apple & Google
  const rActionBtnClass = 'min-h-[44px] px-3.5 text-xs sm:text-sm rounded-xl';
  const rIconBtnClass = 'min-h-[44px] min-w-[44px] rounded-xl';
  const rRowArtworkClass = 'w-11 h-11 rounded-xl';

  // Theme Mode & System Dark Preference
  const [themeMode, setThemeMode] = usePersistedState<ThemeMode>(
    STORAGE_KEYS.THEME_MODE,
    'system',
    {
      debounceMs: 50,
      serialize: (val) => val,
      deserialize: (raw) =>
        raw === 'light' || raw === 'dark' || raw === 'system' ? raw : 'system',
    }
  );

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemPrefersDark(e.matches);
    };
    setSystemPrefersDark(mql.matches);
    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, []);

  const isDarkTheme = themeMode === 'dark' || (themeMode === 'system' && systemPrefersDark);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', isDarkTheme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDarkTheme ? '#090A0F' : '#F8FAFC');
    }
  }, [isDarkTheme]);

  // Real-time network connectivity state monitoring navigator.onLine
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    if (typeof navigator === 'undefined') return true;
    return navigator.onLine;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => {
      setIsOnline(true);
      notify('Conexión restablecida');
    };
    const handleOffline = () => {
      setIsOnline(false);
      notify('Sin conexión a Internet. El streaming de audio puede detenerse.', 'error');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [notify]);

  return {
    isMobileLandscape,
    isDesktop,
    isSplitLayout,
    activeTab,
    setActiveTab,
    swipeTab,
    rightActiveTab,
    tabTransitionClass,
    rActionBtnClass,
    rIconBtnClass,
    rRowArtworkClass,
    themeMode,
    setThemeMode,
    systemPrefersDark,
    isDarkTheme,
    isOnline,
  };
}
