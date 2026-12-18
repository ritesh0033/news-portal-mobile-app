import { requireOptionalNativeModule } from 'expo';
import type { AudioPlayer, AudioStatus } from 'expo-audio';
import { Platform } from 'react-native';
import { CHANDRASURYA_RADIO, type RadioStation, usePlayerStore } from '@/stores/player.store';

export const RADIO_NATIVE_MISSING_ERROR = 'RADIO_NATIVE_MODULE_MISSING';

type ExpoAudioModule = typeof import('expo-audio');

let cachedExpoAudio: ExpoAudioModule | null = null;
let playerInstance: AudioPlayer | null = null;
let loadedUrl: string | null = null;
let audioModeReady = false;

function getExpoAudio(): ExpoAudioModule | null {
  if (cachedExpoAudio) return cachedExpoAudio;
  // On native, check the registry first so Metro never evaluates expo-audio when missing from the binary.
  // On web, requireOptionalNativeModule returns null because expo-audio uses its built-in HTML5 web module.
  if (Platform.OS !== 'web' && !requireOptionalNativeModule('ExpoAudio')) {
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedExpoAudio = require('expo-audio') as ExpoAudioModule;
    return cachedExpoAudio;
  } catch {
    return null;
  }
}

async function ensureAudioMode(audio: ExpoAudioModule): Promise<void> {
  if (audioModeReady) return;
  try {
    await audio.setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
    audioModeReady = true;
  } catch {
    // Non-fatal on runtimes that restrict background audio mode configuration.
  }
}

function attachListeners(player: AudioPlayer): void {
  player.addListener('playbackStatusUpdate', (status: AudioStatus) => {
    const store = usePlayerStore.getState();
    if (store.status === 'idle') return;

    const errMsg = (status as AudioStatus & { error?: string }).error;
    if (errMsg) {
      store.setPlayback({ status: 'error', error: errMsg });
      return;
    }

    if (status.playing) {
      store.setPlayback({ status: 'playing', error: null });
    } else if (status.isBuffering) {
      store.setPlayback({ status: 'loading', error: null });
    } else if (status.isLoaded && !status.isBuffering && store.status === 'playing') {
      store.setPlayback({ status: 'paused' });
    }
  });
}

export async function playRadio(station: RadioStation = CHANDRASURYA_RADIO): Promise<void> {
  const store = usePlayerStore.getState();
  store.setPlayback({ station, status: 'loading', error: null });

  try {
    const audio = getExpoAudio();
    if (!audio) {
      store.setPlayback({ station, status: 'error', error: RADIO_NATIVE_MISSING_ERROR });
      return;
    }

    await ensureAudioMode(audio);

    if (!playerInstance) {
      playerInstance = audio.createAudioPlayer({ uri: station.streamUrl }, {
        updateInterval: 500,
        keepAudioSessionActive: true,
      });
      loadedUrl = station.streamUrl;
      attachListeners(playerInstance);
    } else if (loadedUrl !== station.streamUrl) {
      playerInstance.replace({ uri: station.streamUrl });
      loadedUrl = station.streamUrl;
    }

    playerInstance.play();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to start radio stream.';
    usePlayerStore.getState().setPlayback({ station, status: 'error', error: message });
  }
}

export function pauseRadio(): void {
  if (!playerInstance) return;
  try {
    playerInstance.pause();
    usePlayerStore.getState().setPlayback({ status: 'paused' });
  } catch {
    // Ignore pause errors if player was already torn down.
  }
}

export function stopRadio(): void {
  if (playerInstance) {
    try {
      playerInstance.pause();
      playerInstance.remove();
    } catch {
      // Ignore cleanup errors.
    }
    playerInstance = null;
    loadedUrl = null;
  }
  usePlayerStore.getState().reset();
}

export async function toggleRadio(station: RadioStation = CHANDRASURYA_RADIO): Promise<void> {
  const { station: current, status } = usePlayerStore.getState();
  if (current?.id === station.id && (status === 'playing' || status === 'loading')) {
    pauseRadio();
    return;
  }
  await playRadio(station);
}
