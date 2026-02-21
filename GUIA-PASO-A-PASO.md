# Guía paso a paso: Desplegar "Dar vs Recibir"

## PASO 1: Crear proyecto en Firebase (la base de datos)

1. Ve a **https://console.firebase.google.com**
2. Haz clic en **"Añadir proyecto"** (o "Add project")
3. Nombre: `dar-vs-recibir` → Continuar
4. Desactiva Google Analytics (no lo necesitas) → Crear proyecto
5. Una vez creado, en el menú izquierdo ve a **"Realtime Database"**
6. Clic en **"Crear base de datos"**
7. Selecciona la ubicación más cercana (ej: `europe-west1`)
8. Selecciona **"Modo de prueba"** (después lo aseguramos)
9. Clic en **Habilitar**

## PASO 2: Obtener las credenciales de Firebase

1. En la consola de Firebase, clic en el **engranaje ⚙️** → **Configuración del proyecto**
2. Baja hasta **"Tus apps"** → clic en el icono **</>** (Web)
3. Nombre: `dar-vs-recibir-web` → Registrar app
4. Te mostrará un bloque de código con `firebaseConfig`. Copia estos valores.
5. Abre el archivo `src/firebase.js` del proyecto y reemplaza los valores:

```js
const firebaseConfig = {
  apiKey: "AIzaSy...",           // ← pega tu apiKey
  authDomain: "dar-vs-recibir.firebaseapp.com",
  databaseURL: "https://dar-vs-recibir-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "dar-vs-recibir",
  storageBucket: "dar-vs-recibir.appspot.com",
  messagingSenderId: "123...",
  appId: "1:123...:web:abc..."
};
```

## PASO 3: Subir el código a GitHub

1. Ve a **https://github.com** (crea cuenta si no tienes)
2. Clic en **"+"** → **"New repository"**
3. Nombre: `dar-vs-recibir` → **Create repository**
4. En tu ordenador, abre la terminal en la carpeta del proyecto y ejecuta:

```bash
cd dar-vs-recibir-app
npm install
git init
git add .
git commit -m "primera versión"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/dar-vs-recibir.git
git push -u origin main
```

## PASO 4: Desplegar en Vercel (la web)

1. Ve a **https://vercel.com** → **Sign up con GitHub**
2. Clic en **"Add New Project"**
3. Selecciona tu repo `dar-vs-recibir`
4. Framework: **Vite** (se detecta automáticamente)
5. Clic en **Deploy**
6. En 1-2 minutos tendrás tu URL: `https://dar-vs-recibir.vercel.app`

## PASO 5: Asegurar la base de datos

Una vez que todo funcione, ve a Firebase → Realtime Database → **Reglas** y cambia a:

```json
{
  "rules": {
    ".read": true,
    ".write": true
  }
}
```

Esto permite que padre e hijo accedan sin login. Si en el futuro queréis más seguridad, podemos añadir autenticación.

## ¡Listo!

Abre la URL de Vercel en el móvil de cada uno. Cada vez que uno registra algo, el otro lo ve en tiempo real.
