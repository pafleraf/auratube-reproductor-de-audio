export interface VersionReleaseEntry {
  version: string;
  date: string;
  title: string;
  highlights: ReadonlyArray<string>;
}

export const APP_VERSION = '2.3.0';
export const APP_RELEASE_DATE = '2026-12-02';

/**
 * Internal application changelog and release history kept in source code.
 * NOTE: Intentionally not rendered or exposed in the UI until explicitly requested.
 */
export const VERSION_HISTORY: ReadonlyArray<VersionReleaseEntry> = [
  {
    version: '2.3.0',
    date: '2026-12-02',
    title: 'Registro interno de versiones e indicador discreto en Ajustes',
    highlights: [
      'Incorporación del registro histórico completo de versiones en el dominio del código.',
      'Visualización discreta del número de versión actual al final del panel de Ajustes sin exponer el historial en la interfaz.',
    ],
  },
  {
    version: '2.2.0',
    date: '2026-12-02',
    title: 'Almacenamiento 100% localStorage y copia de seguridad en archivo JSON',
    highlights: [
      'Eliminación completa de la dependencia y sincronización con Google Drive.',
      'Persistencia reactiva de listas, cola, canales, historial y posiciones en localStorage.',
      'Exportación e importación de biblioteca completa en archivo JSON (modos fusionar y reemplazar) integrada en Ajustes.',
    ],
  },
  {
    version: '2.1.0',
    date: '2026-12-02',
    title: 'Interfaz principal despejada y panel unificado de Ajustes',
    highlights: [
      'Nuevo modal de Ajustes accesible desde el botón de engranaje en la cabecera.',
      'Reubicación en Ajustes del selector de tema (Claro, Oscuro, Sistema), atenuación nocturna OLED, proporción de paneles (35/65, 42/58, 50/50) y escala de botones (S / M / L).',
      'Eliminación del botón manual de instalación PWA en la cabecera conservando la capacidad de instalación nativa del navegador.',
    ],
  },
  {
    version: '2.0.0',
    date: '2026-12-02',
    title: 'Refactorización arquitectónica en módulos profundos y pruebas unitarias',
    highlights: [
      'Desacoplamiento de la lógica de negocio en módulos de dominio puros (playback, library, storageKeys).',
      'Extracción de hooks especializados (usePlaybackEngine, useLibrary, useAppearance) y componentes de vista.',
      'Configuración de suite de pruebas automatizadas con Vitest y documentación del vocabulario en GLOSSARY.md.',
    ],
  },
  {
    version: '1.5.0',
    date: '2026-11-30',
    title: 'Soporte Progressive Web App (PWA) instalable',
    highlights: [
      'Integración de Web App Manifest, iconos dedicados y Service Worker para funcionamiento como aplicación instalable.',
    ],
  },
  {
    version: '1.4.0',
    date: '2026-11-28',
    title: 'Diseño adaptativo, temas y atenuación nocturna OLED',
    highlights: [
      'Soporte de tema Claro, Oscuro y automático según sistema.',
      'Atenuación nocturna programable por reloj del sistema y modo Negro Puro OLED (#000000).',
      'Vista dividida redimensionable para escritorio y móvil horizontal con controles adaptables S / M / L.',
    ],
  },
  {
    version: '1.3.0',
    date: '2026-11-25',
    title: 'Motor de síntesis retro local VGM y VGZ',
    highlights: [
      'Analizador y sintetizador PCM en navegador para archivos .vgm y .vgz (SN76489 PSG, YM2612 FM, YM2413, Game Boy DMG, NES APU).',
      'Extracción de etiquetas GD3 y carga por selector o Drag & Drop sobre la cola.',
    ],
  },
  {
    version: '1.2.0',
    date: '2026-11-22',
    title: 'Normalizador dinámico de volumen y temporizador de apagado',
    highlights: [
      'Compresor y nivelador dinámico con perfiles Suave, Normalizado y Estudio / Noche e indicador de reducción en dB.',
      'Temporizador de apagado automático (Sleep Timer) con fundido progresivo de 5 segundos o parada al finalizar la pista.',
    ],
  },
  {
    version: '1.1.0',
    date: '2026-11-18',
    title: 'Suscripciones a canales de YouTube y seguimiento de episodios',
    highlights: [
      'Suscripción a canales mediante @handle, nombre o URL.',
      'Detección automática de episodios nuevos desde la última conexión y marcado de episodios vistos.',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-11-15',
    title: 'Lanzamiento inicial de AuraTube Audio Player',
    highlights: [
      'Reproductor de audio de YouTube enfocado en segundo plano con integración MediaSession API.',
      'Gestión de cola de reproducción, listas personalizadas, historial de escucha y gráfica de actividad de 7 días.',
    ],
  },
];
