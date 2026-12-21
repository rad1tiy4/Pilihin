export interface TimeCraftAndroidBridge {
  signInWithGoogle: () => void;
  openAuthTab?: (url: string) => void;
  onAppReady?: () => void;
  isNativeApp?: () => boolean;
}

export interface TimeCraftDesktopBridge {
  getOAuthCallbackUrl: () => string;
  startGoogleOAuth: (authUrl: string) => Promise<void> | void;
  isDesktopApp?: boolean;
}

declare global {
  interface Window {
    TimeCraftNative?: TimeCraftAndroidBridge;
    __TIMECRAFT_DESKTOP__?: TimeCraftDesktopBridge;
    __onTimeCraftGoogleToken?: (idToken: string, rawNonce: string) => void;
    __onTimeCraftGoogleError?: (code: string, message: string) => void;
    __onTimeCraftGoogleFallback?: (reason?: string) => void;
  }
}
