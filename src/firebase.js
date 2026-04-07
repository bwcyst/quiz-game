import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

// --- 請將下方替換為您的 Firebase Config ---
const firebaseConfig = {
    apiKey: "AIzaSyDMNWqAJ1oCPALa5n1r2K7e60ua5g06X2A",
    authDomain: "my-quiz-game-4b35f.firebaseapp.com",
    databaseURL: "https://my-quiz-game-4b35f-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "my-quiz-game-4b35f",
    storageBucket: "my-quiz-game-4b35f.firebasestorage.app",
    messagingSenderId: "1062808206470",
    appId: "1:1062808206470:web:b7acdd2875e43849872507"
};
// ----------------------------------------

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);