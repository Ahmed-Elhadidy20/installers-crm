import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyC3XACXOW1UtWXsOQqxor4s65sUXtJNR9w',
  authDomain: 'eh-installers.firebaseapp.com',
  projectId: 'eh-installers',
  storageBucket: 'eh-installers.firebasestorage.app',
  messagingSenderId: '706654235667',
  appId: '1:706654235667:web:9be9a895ae0c34cd95a3e6',
};

export const STORE_ID = 'eh-installers';
export const DEMO_UID = 'ALlupQAylENbsWTfCKVSnQS62oo2';
export const EMAIL_DOMAIN = 'ehinstallers.app';

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const firestore = getFirestore(app, 'default');
