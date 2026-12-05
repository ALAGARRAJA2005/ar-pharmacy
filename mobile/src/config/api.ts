import { NativeModules, Platform } from 'react-native';

function extractMetroHostIp(): string | null {
  try {
    const scriptURL: string | undefined =
      NativeModules?.SourceCode?.getConstants?.()?.scriptURL ??
      NativeModules?.SourceCode?.scriptURL;
    if (scriptURL && scriptURL.startsWith('http')) {
      const host = scriptURL.split('://')[1]?.split(':')[0];
      if (host && /^\d+\.\d+\.\d+\.\d+$/.test(host) && host !== '127.0.0.1') {
        return host;
      }
    }
  } catch {
    // Ignore if SourceCode is unavailable
  }
  return null;
}

function resolveDefaultBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return envUrl.trim().replace(/\/+$/, '');
  }

  const metroIp = extractMetroHostIp();
  if (metroIp) {
    return `http://${metroIp}:5000`;
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5000';
  }
  return 'http://localhost:5000';
}

export const API_BASE_URL = resolveDefaultBaseUrl();
export const API_URL = `${API_BASE_URL}/api`;
