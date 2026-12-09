import {AppEnvironment} from './environment.model';

export const environment: AppEnvironment = {
  production: false,
  useEmulators: false,
  appCheckSiteKey: '',
  buildVersion: 'BUILD_VERSION_TEMPLATE',
  default_language: 'pl',
  selected_language_key: 'Language',
  firebase: {
    apiKey: 'FIREBASE_API_KEY',
    authDomain: 'angular-firebase-accelerator.firebaseapp.com',
    projectId: 'angular-firebase-accelerator',
    messagingSenderId: '874906824655',
    appId: '1:874906824655:web:c03eee1f08435734ffecba',
    measurementId: 'G-2XSMFF38ZS'
  },
  cloudinary: {
    cloudName: 'CLOUDINARY_CLOUD_NAME',
    uploadPreset: 'CLOUDINARY_UPLOAD_PRESET'
  },
  socialLinks: {
    instagram: 'https://www.instagram.com/szymciogrosik/',
    facebook: 'https://www.facebook.com/szymciogrosik',
    github: 'https://github.com/szymciogrosik'
  }
};
