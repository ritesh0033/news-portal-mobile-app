import { Platform, TurboModuleRegistry } from 'react-native';

const mockEnv = {
  googleWebClientId: '123.apps.googleusercontent.com',
  googleIosClientId: '',
};

const mockConfigure = jest.fn();
const mockHasPlayServices = jest.fn();
const mockSignIn = jest.fn();
const mockSignOut = jest.fn();
const mockHasPreviousSignIn = jest.fn();

const mockGoogleSignInPackage = {
  GoogleSignin: {
    configure: mockConfigure,
    hasPlayServices: mockHasPlayServices,
    signIn: mockSignIn,
    signOut: mockSignOut,
    hasPreviousSignIn: mockHasPreviousSignIn,
  },
  statusCodes: {
    SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
    IN_PROGRESS: 'IN_PROGRESS',
    PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
    SIGN_IN_REQUIRED: 'SIGN_IN_REQUIRED',
    NULL_PRESENTER: 'NULL_PRESENTER',
  },
  isCancelledResponse: (r: { type?: string }) => r?.type === 'cancelled',
  isSuccessResponse: (r: { type?: string }) => r?.type === 'success',
  isErrorWithCode: (e: unknown) => Boolean(e && typeof e === 'object' && 'code' in e),
};

jest.mock('@/config/env', () => ({
  get env() {
    return mockEnv;
  },
}));
jest.mock('@react-native-google-signin/google-signin', () => ({
  get GoogleSignin() {
    return mockGoogleSignInPackage.GoogleSignin;
  },
  get statusCodes() {
    return mockGoogleSignInPackage.statusCodes;
  },
  isCancelledResponse: (r: { type?: string }) => r?.type === 'cancelled',
  isSuccessResponse: (r: { type?: string }) => r?.type === 'success',
  isErrorWithCode: (e: unknown) => Boolean(e && typeof e === 'object' && 'code' in e),
}));

import { promptGoogleIdToken, signOutGoogle } from './google';

describe('promptGoogleIdToken', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    Platform.OS = 'android';
    mockEnv.googleWebClientId = '123.apps.googleusercontent.com';
    mockEnv.googleIosClientId = '';
    mockHasPlayServices.mockResolvedValue(true);
    mockHasPreviousSignIn.mockReturnValue(false);
  });

  afterAll(() => {
    Platform.OS = originalOS;
  });

  it('throws GOOGLE_CLIENT_ID_MISSING when client ID is unset or placeholder', async () => {
    mockEnv.googleWebClientId = '';
    await expect(promptGoogleIdToken()).rejects.toThrow('GOOGLE_CLIENT_ID_MISSING');

    mockEnv.googleWebClientId = 'paste-your-client-id-here';
    await expect(promptGoogleIdToken()).rejects.toThrow('GOOGLE_CLIENT_ID_MISSING');
  });

  it('throws GOOGLE_NATIVE_MODULE_MISSING when the native module is absent', async () => {
    const spy = jest.spyOn(TurboModuleRegistry, 'get').mockReturnValueOnce(null);
    await expect(promptGoogleIdToken()).rejects.toThrow('GOOGLE_NATIVE_MODULE_MISSING');
    spy.mockRestore();
  });

  it('configures with webClientId, checks Play Services on Android, and returns idToken', async () => {
    const spy = jest.spyOn(TurboModuleRegistry, 'get').mockReturnValueOnce({} as never);
    mockSignIn.mockResolvedValueOnce({ type: 'success', data: { idToken: 'jwt-id-token' } });

    await expect(promptGoogleIdToken()).resolves.toBe('jwt-id-token');
    expect(mockConfigure).toHaveBeenCalledWith({ webClientId: '123.apps.googleusercontent.com' });
    expect(mockHasPlayServices).toHaveBeenCalledWith({ showPlayServicesUpdateDialog: true });
    expect(mockSignIn).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it('returns null when user cancels or sign-in is already in progress', async () => {
    mockSignIn.mockResolvedValueOnce({ type: 'cancelled', data: null });
    await expect(promptGoogleIdToken()).resolves.toBeNull();

    mockSignIn.mockRejectedValueOnce({ code: 'SIGN_IN_CANCELLED' });
    await expect(promptGoogleIdToken()).resolves.toBeNull();

    mockSignIn.mockRejectedValueOnce({ code: 'IN_PROGRESS' });
    await expect(promptGoogleIdToken()).resolves.toBeNull();
  });

  it('maps Play Services, developer error, and missing idToken cleanly', async () => {
    mockSignIn.mockRejectedValueOnce({ code: 'PLAY_SERVICES_NOT_AVAILABLE' });
    await expect(promptGoogleIdToken()).rejects.toThrow('GOOGLE_PLAY_SERVICES_UNAVAILABLE');

    mockSignIn.mockRejectedValueOnce({ code: '10' });
    await expect(promptGoogleIdToken()).rejects.toThrow('GOOGLE_DEVELOPER_ERROR');

    mockSignIn.mockResolvedValueOnce({ type: 'success', data: { idToken: null } });
    await expect(promptGoogleIdToken()).rejects.toThrow('GOOGLE_TOKEN_MISSING');
  });

  it('signs out of Google best-effort only when previously signed in', async () => {
    await signOutGoogle();
    expect(mockSignOut).not.toHaveBeenCalled();

    mockHasPreviousSignIn.mockReturnValueOnce(true);
    await signOutGoogle();
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });
});
