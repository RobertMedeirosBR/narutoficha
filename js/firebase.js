// Conexão com o Firebase (Firestore + Auth).
// É o único módulo: importa o SDK e deixa db, auth e as funções usadas pelos outros
// arquivos de js/ disponíveis como globais (window).

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, doc, setDoc, getDoc, getDocs, collection, deleteDoc, addDoc, query, orderBy, limit, onSnapshot, updateDoc, deleteField } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyBI-EuHGoXgGl7LusRkEbngXnAjm4Sve3w",
    authDomain: "mundo-shinobi.firebaseapp.com",
    projectId: "mundo-shinobi",
    storageBucket: "mundo-shinobi.firebasestorage.app",
    messagingSenderId: "71959412350",
    appId: "1:71959412350:web:27a535c20ddd4fd38be22f"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

Object.assign(window, {
    db, auth,
    doc, setDoc, getDoc, getDocs, collection, deleteDoc, addDoc, query, orderBy, limit, onSnapshot, updateDoc, deleteField,
    onAuthStateChanged, signInWithEmailAndPassword, signOut
});
