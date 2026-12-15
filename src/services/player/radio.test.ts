import { CHANDRASURYA_RADIO, usePlayerStore } from '@/stores/player.store';
import { playRadio, RADIO_NATIVE_MISSING_ERROR } from './radio';

jest.mock('expo', () => ({
  requireOptionalNativeModule: jest.fn(() => null),
}));

describe('radio service when ExpoAudio native module is absent', () => {
  beforeEach(() => {
    usePlayerStore.getState().reset();
    jest.clearAllMocks();
  });

  it('sets an in-app error status without redirecting to an external browser', async () => {
    await playRadio(CHANDRASURYA_RADIO);
    expect(usePlayerStore.getState().status).toBe('error');
    expect(usePlayerStore.getState().error).toBe(RADIO_NATIVE_MISSING_ERROR);
  });
});
