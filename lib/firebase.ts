import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from 'firebase/app';
import * as Auth from 'firebase/auth';
import { initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDCGRzAQD_Ujl3xdiyGdhnMUBnvWAkRzQA",
  authDomain: "chatapp-9e7bf.firebaseapp.com",
  projectId: "chatapp-9e7bf",
  storageBucket: "chatapp-9e7bf.firebasestorage.app",
  messagingSenderId: "978502331386",
  appId: "1:978502331386:web:077ce14a1a35d69f559243"
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: (Auth as any).getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);
