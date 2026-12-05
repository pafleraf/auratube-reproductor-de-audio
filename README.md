# AuraTube

Reproductor web para escuchar enlaces de YouTube como audio, con la pantalla apagada o usando otras apps, y con los controles en la pantalla de bloqueo y en la barra de notificaciones. Está pensado para instalarse en el móvil como aplicación web (PWA) y tiene modo oscuro.

Versión actual: 2.8.4. El historial de cambios se ve en los ajustes de la app (`src/domain/versionHistory.ts`). Los términos que usa el código están definidos en [GLOSSARY.md](GLOSSARY.md).

## Qué hace

- Pegas un enlace de YouTube (`youtube.com/watch?v=…`, `youtu.be/…`) y lo añade a la cola con título, autor y miniatura.
- Cola de reproducción, listas, historial de escucha (últimas 60 pistas) con punto de reanudación y una gráfica de los últimos 7 días.
- Suscripción a canales de YouTube por nombre, @usuario o enlace, para ver los episodios nuevos desde la última visita.
- Reproduce archivos locales de música de videojuegos `.vgm` y `.vgz` (chips SN76489, YM2612, YM2413, YM2151, Game Boy y NES).
- Temporizador de apagado, con fundido de 5 segundos o al terminar la pista.
- Normalizador de volumen con perfiles Suave, Normalizado y Estudio/Noche.
- Atenuador nocturno y fondo negro puro para pantallas OLED, automático según la hora.
- Copia de seguridad en JSON de listas, cola, suscripciones e historial, con restauración por fusión o sustitución.

Todos los datos se guardan en el navegador (`localStorage`). No hay cuentas de usuario.

Los controles del sistema salen de la Media Session API. Para que iOS y Android no corten la sesión de audio, la app reproduce además una pista de silencio en paralelo. Aun así, cada sistema decide cuándo suspende una web en segundo plano, y el comportamiento puede variar según la versión del sistema y del navegador.

## Cómo está montado

AuraTube tiene dos partes y necesita las dos:

- La web (React + Vite), que es lo que ves.
- Un servidor pequeño en Node.js (`server.ts`, con Express) que consulta a YouTube los datos de cada enlace (`/api/youtube/info`) y los episodios de los canales (`/api/youtube/channel/feed`). Tiene un límite de 60 consultas por minuto por IP.

En desarrollo, el mismo servidor sirve la web a través de Vite. En producción sirve la carpeta `dist/`. Por eso no basta con un alojamiento solo estático como GitHub Pages o Netlify: hace falta un sitio que ejecute Node.js.

## Requisitos

- [Node.js](https://nodejs.org/) 22 (el mismo que usa la integración continua)
- [Git](https://git-scm.com/)

## Instalación en el ordenador

### Windows

1. En PowerShell:
   ```powershell
   winget install OpenJS.NodeJS.LTS
   winget install Git.Git
   ```
   Cierra y vuelve a abrir PowerShell.
2. Descarga y arranca en modo desarrollo:
   ```powershell
   git clone https://github.com/pafleraf/auratube-reproductor-de-audio.git
   cd auratube-reproductor-de-audio
   npm install
   npm run dev
   ```
3. Abre `http://localhost:3000`.

Para la versión de producción en Windows, `npm start` no funciona tal cual porque usa la sintaxis de variables de Linux/macOS. Usa esto en PowerShell:
```powershell
npm run build
$env:NODE_ENV="production"; npx tsx server.ts
```

### macOS

1. Con [Homebrew](https://brew.sh/):
   ```bash
   brew install node git
   ```
2. En Terminal:
   ```bash
   git clone https://github.com/pafleraf/auratube-reproductor-de-audio.git
   cd auratube-reproductor-de-audio
   npm install
   npm run dev
   ```
3. Abre `http://localhost:3000`.

Versión de producción:
```bash
npm run build
npm start
```

### Linux

1. Instala Node.js 22. En Debian/Ubuntu, con [nvm](https://github.com/nvm-sh/nvm):
   ```bash
   sudo apt install git curl
   curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
   source ~/.bashrc
   nvm install 22
   ```
   En Fedora: `sudo dnf install nodejs git`. En Arch: `sudo pacman -S nodejs npm git`.
2. Igual que en macOS (`npm install`, `npm run dev`, y para producción `npm run build` y `npm start`).

Para dejarlo funcionando de forma permanente en un servidor Linux, se puede lanzar `npm start` con un servicio de systemd o con [pm2](https://pm2.keymetrics.io/) y ponerlo detrás de un proxy con HTTPS (Caddy o Nginx).

El puerto se cambia con la variable `PORT` (por defecto 3000). Hay un ejemplo en `.env.example`.

## Publicarlo en internet

Para usarlo en el móvil fuera de casa hace falta publicarlo con HTTPS en un servicio que ejecute Node.js, por ejemplo Render, Railway o Fly.io. La configuración habitual:

- Comando de instalación y compilación: `npm install && npm run build`
- Comando de arranque: `npm start`
- Variable `PORT`: la que indique el servicio (la mayoría la pone sola)

## En el móvil

### iPhone y iPad (iOS / iPadOS)

1. Abre la dirección publicada (con HTTPS) en **Safari**.
2. Compartir > **Añadir a pantalla de inicio**.
3. Abre AuraTube desde el icono. Así funciona como app independiente y los controles aparecen en la pantalla de bloqueo y en el Centro de control.

iOS solo deja instalar webs y mantener el audio de fondo desde Safari o desde la app instalada en la pantalla de inicio. La primera reproducción tiene que empezar con un toque tuyo.

### Android

1. Abre la dirección publicada en **Chrome**.
2. Usa el botón de instalar de la propia app, o menú ⋮ > **Instalar aplicación**.
3. Los controles aparecen en la barra de notificaciones y en la pantalla de bloqueo.

Si el audio se corta al apagar la pantalla, revisa en Ajustes > Aplicaciones > Chrome (o AuraTube) > Batería que no esté en modo restringido.

### Probar en el móvil sin publicar

Con el móvil en la misma wifi que el ordenador, arranca `npm run dev` y abre `http://IP-DEL-ORDENADOR:3000`. Sirve para probar la interfaz, pero sin HTTPS no se instala como app y el segundo plano puede no funcionar.

## Instalarla como app en el ordenador

Con la web publicada en HTTPS (o en `localhost`), en Chrome o Edge aparece un icono de instalar en la barra de direcciones (Windows, macOS y Linux). En Safari para Mac (macOS 14 o posterior): Archivo > **Añadir al Dock**.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor Express + Vite en modo desarrollo |
| `npm run build` | Genera los iconos que falten y compila la web en `dist/` |
| `npm start` | Servidor de producción (macOS/Linux) |
| `npm test` | Pruebas con Vitest |
| `npm run lint` | Comprobación de tipos con TypeScript |

En cada push a `main` y en cada pull request, GitHub Actions comprueba tipos, pasa las pruebas y compila (`.github/workflows/ci.yml`).

## Estructura

- `server.ts`: servidor Express y endpoints de metadatos de YouTube
- `src/components/`: interfaz (reproductor, cola, listas, historial, canales, ajustes)
- `src/hooks/`: motor de reproducción, Media Session, temporizador, compresor de audio, biblioteca, instalación PWA
- `src/domain/`: lógica de biblioteca y reproducción, con sus pruebas
- `src/utils/vgmParser.ts`: lectura de archivos VGM/VGZ
- `src/shared/youtubeId.ts`: extracción del identificador de vídeo, compartida por la web y el servidor
- `scripts/generate-static-assets.mjs`: crea los iconos PWA si faltan
- `skills/`: instrucciones para agentes de programación (Claude Code, Codex) que se usan al trabajar en el código; no forman parte de la app

## Tecnología

React 19, TypeScript, Vite, Tailwind CSS 4, Motion, Express, vite-plugin-pwa y Vitest.
