// Mirrors mobile-app/backend/appconfig/views.py (AppConfigView) — the companion API.

export interface PlatformVersions {
  android: string;
  ios: string;
}

export interface AppConfig {
  min_supported_version: PlatformVersions;
  latest_version: PlatformVersions;
  maintenance_message: string;
  maintenance_message_np: string;
}
