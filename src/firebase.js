import { getFirestore } from "firebase/firestore";
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
const firebaseConfig = {
  apiKey: "AIzaSyDbMoZmKTTb1qLqwjt_jLZM0MH8Q8SoL9g",
  authDomain: "lexiaction-web.firebaseapp.com",
  projectId: "lexiaction-web",
  storageBucket: "lexiaction-web.firebasestorage.app",
  messagingSenderId: "851233909760",
  appId: "1:851233909760:web:7d8652fbaa87e571337ce5",
};

const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);
