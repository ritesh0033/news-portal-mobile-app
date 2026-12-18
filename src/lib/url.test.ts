import * as WebBrowser from 'expo-web-browser';
import { Linking } from 'react-native';
import { openSafeUrl, safeHttpUrl } from './url';

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(() => Promise.resolve({ type: 'opened' })),
}));

describe('safeHttpUrl', () => {
  it('accepts http and https URLs and trims surrounding whitespace', () => {
    expect(safeHttpUrl(' https://nepaliawaz.com/news/1 ')).toBe('https://nepaliawaz.com/news/1');
    expect(safeHttpUrl('http://example.com')).toBe('http://example.com');
  });

  it('rejects non-http schemes, relative paths, and empty values', () => {
    expect(safeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(safeHttpUrl('tel:+977123456')).toBeNull();
    expect(safeHttpUrl('intent://scan/#Intent')).toBeNull();
    expect(safeHttpUrl('/news/1')).toBeNull();
    expect(safeHttpUrl('')).toBeNull();
    expect(safeHttpUrl(null)).toBeNull();
  });
});

describe('openSafeUrl', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('opens valid URLs via WebBrowser by default and Linking in system mode', async () => {
    const openUrlSpy = jest.spyOn(Linking, 'openURL').mockResolvedValueOnce(undefined);

    await expect(openSafeUrl('https://nepaliawaz.com')).resolves.toBe(true);
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith('https://nepaliawaz.com');

    await expect(openSafeUrl('https://play.google.com/store/apps/details?id=x', 'system')).resolves.toBe(true);
    expect(openUrlSpy).toHaveBeenCalledWith('https://play.google.com/store/apps/details?id=x');
  });

  it('blocks disallowed schemes without calling Linking or WebBrowser', async () => {
    const openUrlSpy = jest.spyOn(Linking, 'openURL').mockResolvedValueOnce(undefined);

    await expect(openSafeUrl('javascript:alert(1)')).resolves.toBe(false);
    await expect(openSafeUrl('intent://foo', 'system')).resolves.toBe(false);
    expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();
    expect(openUrlSpy).not.toHaveBeenCalled();
  });
});
