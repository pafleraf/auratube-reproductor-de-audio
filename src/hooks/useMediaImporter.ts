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
        notify('Pega un enlace de YouTube válido primero', 'error');
        return;
      }

      const extractedId = extractYouTubeIdClient(raw);
      if (!extractedId) {
        notify('Formato no reconocido. Usa un enlace de youtube.com o youtu.be', 'error');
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
          notify(`Reproduciendo audio: ${resolvedTrack.title}`);
        } else {
          enqueueSingleTrack(resolvedTrack, 'La pista ya está en la cola de reproducción');
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Error al extraer el audio', 'error');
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

  const handleImportVgmFiles = useCallback(
    async (fileList: FileList | File[], mode: 'play' | 'queue' = 'play') => {
      const files = Array.from(fileList).filter((f) => /\.(vgm|vgz)$/i.test(f.name));
      if (files.length === 0) {
        notify('Selecciona archivos válidos con extensión .vgm o .vgz', 'error');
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
          startPlaybackForTrack(firstTrack, true, 0);
          const chipSummary = firstTrack.vgmMetadata?.chips.join(' + ') || 'VGM';
          notify(
            parsedTracks.length === 1
              ? `VGM cargado: ${firstTrack.title} (${chipSummary})`
              : `${parsedTracks.length} pistas VGM/VGZ cargadas (reproduciendo ${firstTrack.title})`
          );
        } else {
          appendTracks(parsedTracks, true);
          notify(
            parsedTracks.length === 1
              ? `Añadido a la cola VGM: ${firstTrack.title}`
              : `${parsedTracks.length} archivos VGM/VGZ añadidos a la cola`
          );
        }
      } catch (err) {
        notify(
          err instanceof Error ? err.message : 'Error al procesar el archivo VGM/VGZ',
          'error'
        );
      } finally {
        setIsParsingVgm(false);
      }
    },
    [prependTracksAndSelect, startPlaybackForTrack, appendTracks, notify]
  );

  return {
    urlInput,
    setUrlInput,
    showUrlPopover,
    setShowUrlPopover,
    isResolving,
    isParsingVgm,
    handleAddUrl,
    handleImportVgmFiles,
  };
}
