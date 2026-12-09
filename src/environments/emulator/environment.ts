import {AppEnvironment} from '../environment.model';

export const environment: AppEnvironment = {
  production: false,
  useEmulators: true,
  appCheckSiteKey: '',
  buildVersion: 'emulator',
  default_language: 'pl',
  selected_language_key: 'Language',
  firebase: {
    apiKey: 'demo-emulator-api-key',
    authDomain: 'localhost',
    projectId: 'angular-firebase-accelerator',
    messagingSenderId: '874906824655',
    appId: '1:874906824655:web:c03eee1f08435734ffecba',
    measurementId: 'G-2XSMFF38ZS'
  },
  cloudinary: {
    cloudName: 'demo-cloud',
    uploadPreset: 'demo-preset'
  },
  socialLinks: {
    instagram: 'https://www.instagram.com/szymciogrosik/',
    facebook: 'https://www.facebook.com/szymciogrosik',
    github: 'https://github.com/szymciogrosik'
  }
};
