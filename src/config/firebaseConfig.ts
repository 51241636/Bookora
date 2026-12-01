
import { initializeApp } from "firebase/app";
import { initializeAuth } from "firebase/auth";

// @ts-ignore - Firebase React Native export is missing from TypeScript declarations
import { getReactNativePersistence } from "firebase/auth";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
// firebase configuration

const firebaseConfig = {
  apiKey: "AIzaSyATW51epCHVewX9dw2WKA_UY2O2H6TV1Ew",
  authDomain: "bookora-firebase.firebaseapp.com",
  projectId: "bookora-firebase",
  storageBucket: "bookora-firebase.firebasestorage.app",
  messagingSenderId: "353619496797",
  appId: "1:353619496797:web:b22463bc435d33d6ac62b4"
};

// firebase project connect to our react native app and intialize``````
const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});
await AsyncStorage.setItem(
  "loginTime",
  Date.now().toString()
);

export const db = getFirestore(app);
export const storage = getStorage(app);