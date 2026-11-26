import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider, FacebookAuthProvider } from "firebase/auth";

const firebaseConfig = {

   apiKey: "AIzaSyBLQNCSdlIzAW5q9GN57kDHtmJsvKtEX2o",
  authDomain: "prodigal-runner.firebaseapp.com",
  projectId: "prodigal-runner",
  storageBucket: "prodigal-runner.firebasestorage.app",
  messagingSenderId: "238978847862",
  appId: "1:238978847862:web:3a6fe36b99497f605fbb57",

};


const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const facebookProvider = new FacebookAuthProvider();