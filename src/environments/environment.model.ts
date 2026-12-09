export interface SocialLinksConfig {
  readonly instagram?: string;
  readonly facebook?: string;
  readonly github?: string;
}

export interface FirebaseEnvironmentConfig {
  readonly apiKey: string;
  readonly authDomain: string;
  readonly projectId: string;
  readonly storageBucket?: string;
  readonly messagingSenderId: string;
  readonly appId: string;
  readonly measurementId?: string;
}

export interface CloudinaryEnvironmentConfig {
  readonly cloudName: string;
  readonly uploadPreset: string;
}

export interface AppEnvironment {
  readonly production: boolean;
  readonly useEmulators?: boolean;
  readonly appCheckSiteKey?: string;
  readonly buildVersion: string;
  readonly default_language: string;
  readonly selected_language_key: string;
  readonly firebase: FirebaseEnvironmentConfig;
  readonly cloudinary: CloudinaryEnvironmentConfig;
  readonly socialLinks?: SocialLinksConfig;
}
