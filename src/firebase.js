import { initializeApp } from "firebase/app";
import { getDatabase, ref, set, onValue } from "firebase/database";

// ⚠️ PASO 2: Reemplaza estos valores con los de tu proyecto Firebase
const firebaseConfig = {
  apiKey: "AIzaSyBqJ1bPoUstEPdHD3Fm-0yqO15rZvruDO8",
  authDomain: "app-puntos-f4163.firebaseapp.com",
  databaseURL: "https://app-puntos-f4163-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "app-puntos-f4163",
  storageBucket: "app-puntos-f4163.firebasestorage.app",
  messagingSenderId: "385733963394",
  appId: "1:385733963394:web:93aa1d2766f9f6a1aa0e9b"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// Guardar datos de un día para un jugador
export function saveDay(date, player, activities) {
  const path = `days/${date}/${player}`;
  return set(ref(db, path), activities);
}

// Escuchar todos los datos en tiempo real
export function onDataChange(callback) {
  const dataRef = ref(db, "days");
  return onValue(dataRef, (snapshot) => {
    const data = snapshot.val() || {};
    callback(data);
  });
}

export { db };
