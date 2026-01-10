import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

// const firebaseConfig = {
//   apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
//   authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
//   databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
//   projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
//   storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
//   messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
//   appId: import.meta.env.VITE_FIREBASE_APP_ID,
// };

const firebaseConfig = {
  apiKey: 'AIzaSyCKNuW61xEX2ErDLdrKNWQ9dZfGxA-oN_8',
  authDomain: 'balabol-e9521.firebaseapp.com',
  databaseURL: 'https://balabol-e9521-default-rtdb.europe-west1.firebasedatabase.app/',
  projectId: 'balabol-e9521',
  storageBucket: 'balabol-e9521.firebasestorage.app',
  messagingSenderId: '697450674644',
  appId: '1:697450674644:web:15e0d3796296cd10243e41',
  measurementId: 'G-7Z2P58R230',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const database = getDatabase(app);
export const googleProvider = new GoogleAuthProvider();
