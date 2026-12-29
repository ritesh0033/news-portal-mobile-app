import { Platform } from 'react-native';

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

jest.mock('@react-native-google-signin/google-signin', () => mockGoogleSignInPackage, { virtual: true });

function loadGoogle(clientId: string, nativeAvailable = true) {
  let mod!: typeof import('./google');
  jest.isolateModules(() => {
    jest.doMock('@/config/env', () => ({
      env: {
        googleWebClientId: clientId,
        googleIosClientId: '',
      },
    }));
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const rn = require('react-native') as typeof import('react-native');
    Object.defineProperty(rn.Platform, 'OS', { value: 'android', configurable: true });
    jest.spyOn(rn.TurboModuleRegistry, 'get').mockReturnValue(nativeAvailable ? ({} as never) : null);
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require('./google') as typeof import('./google');
  });
  return mod;
}

describe('promptGoogleIdToken', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    Platform.OS = 'android';
    mockHasPlayServices.mockResolvedValue(true);
    mockHasPreviousSignIn.mockReturnValue(false);
  });

  afterAll(() => {
    Platform.OS = originalOS;
  });

  it('throws GOOGLE_CLIENT_ID_MISSING when client ID is unset or placeholder', async () => {
    const empty = loadGoogle('');
    await expect(empty.promptGoogleIdToken()).rejects.toThrow('GOOGLE_CLIENT_ID_MISSING');

    const placeholder = loadGoogle('paste-your-client-id-here');
    await expect(placeholder.promptGoogleIdToken()).rejects.toThrow('GOOGLE_CLIENT_ID_MISSING');
  });

  it('throws GOOGLE_NATIVE_MODULE_MISSING when the native module is absent', async () => {
    const google = loadGoogle('123.apps.googleusercontent.com', false);
    await expect(google.promptGoogleIdToken()).rejects.toThrow('GOOGLE_NATIVE_MODULE_MISSING');
  });

  it('configures with webClientId, checks Play Services on Android, and returns idToken', async () => {
    mockSignIn.mockResolvedValueOnce({ type: 'success', data: { idToken: 'jwt-id-token' } });
    const google = loadGoogle('123.apps.googleusercontent.com');

    await expect(google.promptGoogleIdToken()).resolves.toBe('jwt-id-token');
    expect(mockConfigure).toHaveBeenCalledWith({ webClientId: '123.apps.googleusercontent.com' });
    expect(mockHasPlayServices).toHaveBeenCalledWith({ showPlayServicesUpdateDialog: true });
    expect(mockSignIn).toHaveBeenCalledTimes(1);
  });

  it('returns null when user cancels or sign-in is already in progress', async () => {
    mockSignIn.mockResolvedValueOnce({ type: 'cancelled', data: null });
    const google = loadGoogle('123.apps.googleusercontent.com');
    await expect(google.promptGoogleIdToken()).resolves.toBeNull();

    mockSignIn.mockRejectedValueOnce({ code: 'SIGN_IN_CANCELLED' });
    await expect(google.promptGoogleIdToken()).resolves.toBeNull();

    mockSignIn.mockRejectedValueOnce({ code: 'IN_PROGRESS' });
    await expect(google.promptGoogleIdToken()).resolves.toBeNull();
  });

  it('maps Play Services, developer error, and missing idToken cleanly', async () => {
    const google = loadGoogle('123.apps.googleusercontent.com');

    mockSignIn.mockRejectedValueOnce({ code: 'PLAY_SERVICES_NOT_AVAILABLE' });
    await expect(google.promptGoogleIdToken()).rejects.toThrow('GOOGLE_PLAY_SERVICES_UNAVAILABLE');

    mockSignIn.mockRejectedValueOnce({ code: '10' });
    await expect(google.promptGoogleIdToken()).rejects.toThrow('GOOGLE_DEVELOPER_ERROR');

    mockSignIn.mockResolvedValueOnce({ type: 'success', data: { idToken: null } });
    await expect(google.promptGoogleIdToken()).rejects.toThrow('GOOGLE_TOKEN_MISSING');
  });

  it('signs out of Google best-effort only when previously signed in', async () => {
    const google = loadGoogle('123.apps.googleusercontent.com');
    await google.signOutGoogle();
    expect(mockSignOut).not.toHaveBeenCalled();

    mockHasPreviousSignIn.mockReturnValueOnce(true);
    await google.signOutGoogle();
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });
});
