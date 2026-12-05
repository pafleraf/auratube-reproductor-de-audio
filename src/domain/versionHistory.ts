export interface VersionReleaseEntry {
  version: string;
  date: string;
  title: string;
  highlights: ReadonlyArray<string>;
}

export const APP_VERSION = '2.8.4';
export const APP_RELEASE_DATE = '2026-12-04';

/**
 * Internal application changelog and release history kept in source code.
 * NOTE: Intentionally not rendered or exposed in the UI until explicitly requested.
 */
export const VERSION_HISTORY: ReadonlyArray<VersionReleaseEntry> = [
  {
    version: '2.8.4',
    date: '2026-12-04',
    title: 'Transiciones direccionales suaves (izquierda/derecha) y navegación por gesto táctil (swipe)',
    highlights: [
      'Animaciones direccionales de 240 ms con deslizamiento lateral (+28 px al avanzar a la derecha, -28 px al retroceder a la izquierda) y fundido.',
      'Re-disparo garantizado de la transición en cada cambio entre Reproduciendo, Biblioteca y Canales, además de soporte para deslizar el dedo horizontalmente en móvil.',
    ],
  },
  {
    version: '2.8.3',
    date: '2026-12-04',
    title: 'Botones de cabecera compactos solo con icono en Cola y Listas',
    highlights: [
      'Conversión de los botones "Guardar como lista" (cabecera de Cola), "Actual" y "Reproducir" (cabecera de Lista activa) en botones compactos de 36×36 px solo con icono.',
    ],
  },
  {
    version: '2.8.2',
    date: '2026-12-04',
    title: 'Menú contextual único (⋯) y títulos de dos líneas en Cola de reproducción y Canales',
    highlights: [
      'Sustitución de los 4–5 botones en línea de cada fila en la hoja de Cola de reproducción y en Canales por un único botón de menú contextual (⋯).',
      'Títulos en hasta dos líneas (line-clamp-2) y tirador de arrastre compacto en la Cola para aprovechar todo el ancho en pantallas móviles.',
    ],
  },
  {
    version: '2.8.1',
    date: '2026-12-04',
    title: 'Optimización de espacio en Biblioteca móvil con menú contextual por pista y títulos en dos líneas',
    highlights: [
      'Sustitución de las hileras de 4–5 botones por fila en Listas e Historial por un único botón de menú contextual (⋯) de 44×44 px.',
      'Títulos de pistas con soporte de hasta dos líneas (line-clamp-2) para lectura completa en pantallas estrechas de teléfono.',
      'Eliminación de los controles manuales de subir/bajar en el Historial para mantener el orden cronológico natural y cabecera adaptable con flex-wrap en la lista activa.',
    ],
  },
  {
    version: '2.8.0',
    date: '2026-12-04',
    title: 'Rediseño del reproductor, navegación de 3 pestañas, ajustes simplificados y estética sobria',
    highlights: [
      'Reproductor despejado sin barra de estado superior, portada grande con doble toque ±10 s, título (18–20 px) y canal (14 px) debajo junto a fila compacta Guardar/Seguir, y hojas inferiores para Cola y Más (velocidad, temporizador y repetir).',
      'Reducción de la barra de navegación a 3 pestañas (Reproduciendo, Biblioteca con Listas + Historial unificados, y Canales con punto indicador de episodios nuevos).',
      'Popover de carga simplificado con botón Pegar (lectura directa del portapapeles) y enlace discreto Abrir archivo .vgm.',
      'Ajustes reducidos a Tema, interruptor Igualar volumen entre pistas y Copia de seguridad JSON.',
      'Tipografía única DM Sans con tabular-nums, ámbar reservado para Play/progreso/activo, objetivos táctiles de 44 px y reemplazo de Recharts por gráfico nativo ligero en CSS.',
    ],
  },
  {
    version: '2.7.0',
    date: '2026-12-04',
    title: 'Limpieza del repositorio, TypeScript estricto, CI y validación de dominios',
    highlights: [
      'Eliminación de copias duplicadas en skills/, configuración residual de Firebase, código muerto de Piped y plugin copy-unbundled-src-assets.',
      'Reorganización de package.json (auratube, herramientas de compilación en devDependencies y eliminación de @google/genai, dotenv y firebase).',
      'Activación de strict: true en tsconfig.json, flujo de integración continua en GitHub Actions (.github/workflows/ci.yml) y validación estricta de dominios en extractYouTubeId.',
    ],
  },
  {
    version: '2.6.0',
    date: '2026-12-04',
    title: 'Optimización de build, activos PWA pregenerados y arranque en producción',
    highlights: [
      'Iconos PWA y portadora silent-carrier.wav versionados en public/ y verificados antes de vite build mediante scripts/generate-static-assets.mjs.',
      'Arranque de producción (npm start) configurado con NODE_ENV=production y tsx para servir dist/ directamente en Node 22.',
      'Lectura dinámica del puerto mediante process.env.PORT con fallback a 3000.',
    ],
  },
  {
    version: '2.5.0',
    date: '2026-12-04',
    title: 'Optimización de estado en tiempo real y modularización de componentes',
    highlights: [
      'Acumulación de segundos de escucha diarios en useRef con volcado cada 30 segundos o al pausar, eliminando re-renderizados y escrituras en localStorage por segundo.',
      'Recorte automático del registro dailyListeningSeconds a una ventana máxima de los últimos 90 días.',
      'División de PlayerStage, SettingsModal, useLibrary y App.tsx en subcomponentes y hooks especializados.',
    ],
  },
  {
    version: '2.4.0',
    date: '2026-12-04',
    title: 'Eliminación del proxy de audio y portadora estática silenciosa en bucle',
    highlights: [
      'Eliminación del endpoint /api/youtube/stream, de @distube/ytdl-core, de la caché de URLs directas y del parseo manual de cabeceras Range.',
      'Sustitución de la portadora <audio> por un archivo estático corto de silencio en bucle (/silent-carrier.wav, con respaldo en cliente) para mantener viva MediaSession sin eco audible ni doble consumo de ancho de banda.',
      'Limitación de tasa por IP en las rutas de consulta de metadatos (/api/youtube/info y /api/youtube/channel/feed).',
    ],
  },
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
