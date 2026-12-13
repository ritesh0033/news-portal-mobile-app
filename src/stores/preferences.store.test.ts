const mockGetJSON = jest.fn();
const mockSetJSON = jest.fn();

jest.mock('@/lib/storage', () => ({
  kv: {
    getJSON: (...args: unknown[]) => mockGetJSON(...args),
    setJSON: (...args: unknown[]) => mockSetJSON(...args),
  },
}));

function loadPreferencesStore() {
  let store!: typeof import('./preferences.store').usePreferencesStore;
  jest.isolateModules(() => {
    // Jest runs in CJS mode without --experimental-vm-modules, so isolated module loads use require().
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    store = (require('./preferences.store') as typeof import('./preferences.store')).usePreferencesStore;
  });
  return store;
}

describe('preferences store startup onboarding', () => {
  beforeEach(() => {
    mockGetJSON.mockReset();
    mockSetJSON.mockReset();
  });

  it('starts with onboardingDone false even if legacy prefs stored onboardingDone true', () => {
    mockGetJSON.mockReturnValue({ edition: 'en', theme: 'dark', onboardingDone: true });
    const store = loadPreferencesStore();

    const state = store.getState();
    expect(state.onboardingDone).toBe(false);
    expect(state.edition).toBe('en');
    expect(state.theme).toBe('dark');
  });

  it('updates onboardingDone in memory without persisting it to kv', () => {
    mockGetJSON.mockReturnValue({ edition: 'ne' });
    const store = loadPreferencesStore();

    store.getState().completeOnboarding();
    expect(store.getState().onboardingDone).toBe(true);
    expect(mockSetJSON).not.toHaveBeenCalled();

    store.getState().setEdition('en');
    expect(mockSetJSON).toHaveBeenCalledWith('prefs.v1', {
      edition: 'en',
      ward: null,
      theme: 'system',
      textScale: 1,
    });
  });
});
