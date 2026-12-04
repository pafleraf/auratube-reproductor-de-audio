import { useCallback, useState } from 'react';
import { ActiveTab, Track } from '../types';
import { extractYouTubeIdClient, resolveYouTubeTrack } from '../utils/youtube';
import { parseLocalVgmFile } from '../utils/vgmParser';

interface UseMediaImporterOptions {
  prependTracksAndSelect: (tracks: Track[]) => void;
  appendTracks: (tracks: Track[], replaceExisting?: boolean) => { addedCount: number };
  enqueueSingleTrack: (track: Track, duplicateMsg?: string) => boolean;
  startPlaybackForTrack: (track: Track, autoPlay?: boolean, resumeSec?: number) => void;
  setActiveTab: (tab: ActiveTab) => void;
  notify: (text: string, type?: 'info' | 'error') => void;
}

export function useMediaImporter({
  prependTracksAndSelect,
  appendTracks,
  enqueueSingleTrack,
  startPlaybackForTrack,
  setActiveTab,
  notify,
}: UseMediaImporterOptions) {
  const [urlInput, setUrlInput] = useState('');
  const [showUrlPopover, setShowUrlPopover] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [isParsingVgm, setIsParsingVgm] = useState(false);

  const handleAddUrl = useCallback(
    async (mode: 'play' | 'queue' = 'play', explicitUrl?: string) => {
      const raw = (explicitUrl ?? urlInput).trim();
      if (!raw) {
        notify('Introduce o pega un enlace de YouTube válido', 'error');
        return;
      }

      const extractedId = extractYouTubeIdClient(raw);
      if (!extractedId) {
        notify('Enlace no reconocido. Usa una dirección de youtube.com o youtu.be', 'error');
        return;
      }

      setIsResolving(true);
      try {
        const resolvedTrack = await resolveYouTubeTrack(raw);
        setUrlInput('');
        setShowUrlPopover(false);

        if (mode === 'play') {
          prependTracksAndSelect([resolvedTrack]);
          setActiveTab('player');
          startPlaybackForTrack(resolvedTrack, true, 0);
          notify(`Reproduciendo: ${resolvedTrack.title}`);
        } else {
          enqueueSingleTrack(resolvedTrack, 'La pista ya está en la cola');
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Error al cargar el audio', 'error');
      } finally {
        setIsResolving(false);
      }
    },
    [
      urlInput,
      prependTracksAndSelect,
      setActiveTab,
      startPlaybackForTrack,
      enqueueSingleTrack,
      notify,
    ]
  );

  const handlePasteAndLoadClipboard = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.readText) {
      notify('El navegador no permite leer el portapapeles directamente', 'error');
      return;
    }
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (!text) {
        notify('El portapapeles está vacío', 'error');
        return;
      }
      setUrlInput(text);
      if (extractYouTubeIdClient(text)) {
        await handleAddUrl('play', text);
      } else {
        notify('El texto del portapapeles no es un enlace de YouTube válido', 'error');
      }
    } catch {
      notify('Pega el enlace manualmente en el campo de texto', 'error');
    }
  }, [handleAddUrl, notify]);

  const handleImportVgmFiles = useCallback(
    async (fileList: FileList | File[], mode: 'play' | 'queue' = 'play') => {
      const files = Array.from(fileList).filter((f) => /\.(vgm|vgz)$/i.test(f.name));
      if (files.length === 0) {
        notify('Selecciona un archivo con extensión .vgm o .vgz', 'error');
        return;
      }

      setIsParsingVgm(true);
      try {
        const parsedTracks: Track[] = [];
        for (const file of files) {
          parsedTracks.push(await parseLocalVgmFile(file));
        }

        if (parsedTracks.length === 0) return;
        setShowUrlPopover(false);

        const firstTrack = parsedTracks[0];
        if (mode === 'play') {
          prependTracksAndSelect(parsedTracks);
          setActiveTab('player');
          startPlaybackForTrack(firstTrack, true, 0);
          notify(
            parsedTracks.length === 1
              ? `Reproduciendo: ${firstTrack.title}`
              : `${parsedTracks.length} pistas cargadas`
          );
        } else {
          appendTracks(parsedTracks, true);
          notify(
            parsedTracks.length === 1
              ? `Añadido a la cola: ${firstTrack.title}`
              : `${parsedTracks.length} archivos añadidos a la cola`
          );
        }
      } catch (err) {
        notify(
          err instanceof Error ? err.message : 'Error al abrir el archivo .vgm',
          'error'
        );
      } finally {
        setIsParsingVgm(false);
      }
    },
    [prependTracksAndSelect, setActiveTab, startPlaybackForTrack, appendTracks, notify]
  );

  return {
    urlInput,
    setUrlInput,
    showUrlPopover,
    setShowUrlPopover,
    isResolving,
    isParsingVgm,
    handleAddUrl,
    handlePasteAndLoadClipboard,
    handleImportVgmFiles,
  };
}
