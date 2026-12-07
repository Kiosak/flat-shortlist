/// <reference types="google.maps" />

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      DATABASE_URL: string;
      NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: string;
      NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID?: string;
      BLOB_READ_WRITE_TOKEN?: string;
      GEMINI_API_KEY?: string;
      GEMINI_MODEL?: string;
      ADMIN_SECRET?: string;
      ALLOWED_DEV_ORIGINS?: string;
    }
  }
}

export {};
