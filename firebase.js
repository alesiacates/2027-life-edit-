
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyC-8xRMvQrQEWU-w2beJ74G-EoYkvAGh7Q",
  authDomain: "life-edit-e35c2.firebaseapp.com",
  projectId: "life-edit-e35c2",
  storageBucket: "life-edit-e35c2.firebasestorage.app",
  messagingSenderId: "253923654623",
  appId: "1:253923654623:web:abdd96f0f346720f5fe26a",
  measurementId: "G-K8JKQ9FL3Z"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
