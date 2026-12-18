import { Platform } from 'react-native';
import { CHANDRASURYA_RADIO, usePlayerStore } from '@/stores/player.store';
import { playRadio, RADIO_NATIVE_MISSING_ERROR } from './radio';

const mockPlayer = {
  addListener: jest.fn(),
  play: jest.fn(),
  pause: jest.fn(),
  replace: jest.fn(),
  remove: jest.fn(),
};

jest.mock('expo', () => ({
  requireOptionalNativeModule: jest.fn(() => null),
}));

jest.mock('expo-audio', () => ({
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
  createAudioPlayer: jest.fn(() => mockPlayer),
}));

describe('radio service', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    usePlayerStore.getState().reset();
    jest.clearAllMocks();
    Platform.OS = originalOS;
  });

  afterAll(() => {
    Platform.OS = originalOS;
  });

  it('sets an in-app error status on native when ExpoAudio native module is absent', async () => {
    Platform.OS = 'android';
    await playRadio(CHANDRASURYA_RADIO);
    expect(usePlayerStore.getState().status).toBe('error');
    expect(usePlayerStore.getState().error).toBe(RADIO_NATIVE_MISSING_ERROR);
  });

  it('uses expo-audio web player on web even when requireOptionalNativeModule returns null', async () => {
    Platform.OS = 'web';
    await playRadio(CHANDRASURYA_RADIO);
    expect(mockPlayer.play).toHaveBeenCalledTimes(1);
    expect(usePlayerStore.getState().error).toBeNull();
  });
});
