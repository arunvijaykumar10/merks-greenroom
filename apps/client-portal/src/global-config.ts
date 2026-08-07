import packageJson from '../package.json';

// ----------------------------------------------------------------------

declare global {
  interface Window {
    __APP_CONFIG__?: Record<string, string>;
  }
}

const env = { ...import.meta.env, ...(window.__APP_CONFIG__ ?? {}) };

export type ConfigValue = {
  appName: string;
  appVersion: string;
  assetsDir: string;
  auth: {
    method: 'jwt' | 'amplify' | 'firebase' | 'supabase' | 'auth0';
    redirectPath: string;
  };
  mapboxApiKey: string;
  firebase: {
    appId: string;
    apiKey: string;
    projectId: string;
    authDomain: string;
    storageBucket: string;
    measurementId: string;
    messagingSenderId: string;
  };
  apiHost: string;
  radar: {
    apiKey: string;
    baseUrl: string;
  };
  amplify: { userPoolId: string; userPoolWebClientId: string; region: string };
  auth0: { clientId: string; domain: string; callbackUrl: string };
  supabase: { url: string; key: string };
};

// ----------------------------------------------------------------------

export const CONFIG: ConfigValue = {
  appName: 'Greenroom',
  appVersion: packageJson.version,
  apiHost: env.VITE_API_HOST ?? '',
  assetsDir: env.VITE_ASSETS_DIR ?? '',
  radar: {
    apiKey: env.VITE_RADAR_API_KEY ?? '',
    baseUrl: env.VITE_RADAR_API_BASE_URL ?? '',
  },
  auth: {
    method: 'amplify',
    redirectPath: '/',
  },
  mapboxApiKey: env.VITE_MAPBOX_API_KEY ?? '',
  firebase: {
    apiKey: env.VITE_FIREBASE_API_KEY ?? '',
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN ?? '',
    projectId: env.VITE_FIREBASE_PROJECT_ID ?? '',
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET ?? '',
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '',
    appId: env.VITE_FIREBASE_APPID ?? '',
    measurementId: env.VITE_FIREBASE_MEASUREMENT_ID ?? '',
  },
  amplify: {
    userPoolId: env.VITE_AWS_AMPLIFY_USER_POOL_ID ?? '',
    userPoolWebClientId: env.VITE_AWS_AMPLIFY_USER_POOL_WEB_CLIENT_ID ?? '',
    region: env.VITE_AWS_AMPLIFY_REGION ?? '',
  },
  auth0: {
    clientId: env.VITE_AUTH0_CLIENT_ID ?? '',
    domain: env.VITE_AUTH0_DOMAIN ?? '',
    callbackUrl: env.VITE_AUTH0_CALLBACK_URL ?? '',
  },
  supabase: {
    url: env.VITE_SUPABASE_URL ?? '',
    key: env.VITE_SUPABASE_ANON_KEY ?? '',
  },
};
