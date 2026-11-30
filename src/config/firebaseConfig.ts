import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyATW51epCHVewX9dw2WKA_UY2O2H6TV1Ew",
  authDomain: "bookora-firebase.firebaseapp.com",
  projectId: "bookora-firebase",
  storageBucket: "bookora-firebase.firebasestorage.app",
  messagingSenderId: "353619496797",
  appId: "1:353619496797:web:b22463bc435d33d6ac62b4"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);