// Este archivo contiene la lógica de la página de ingreso.  Se ha adaptado
// para utilizar Firebase como almacenamiento en lugar de una hoja de
// cálculo y un Apps Script.  Para ello importamos los módulos
// necesarios directamente desde el CDN de Firebase y se inicializa
// Firestore con la configuración proporcionada por la consola de
// Firebase.

// Importar las funciones necesarias del SDK de Firebase (API modular).
import {
  initializeApp
} from 'https://www.gstatic.com/firebasejs/9.5.0/firebase-app.js';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc
} from 'https://www.gstatic.com/firebasejs/9.5.0/firebase-firestore.js';

// Configuración de Firebase suministrada por la consola.  Sustituye
// estos valores con los de tu propio proyecto si son diferentes.  La
// configuración es pública y necesaria para inicializar la conexión.
const firebaseConfig = {
  apiKey: "AIzaSyAtarzM9DLFtVdCB-dnpW1Oxaa6yKXLcAQ",
  authDomain: "letradospe1.firebaseapp.com",
  projectId: "letradospe1",
  storageBucket: "letradospe1.firebasestorage.app",
  messagingSenderId: "70262359669",
  appId: "1:70262359669:web:0d606c1c485037e2e5da3c",
  measurementId: "G-2PCVKPC8M4"
};

// Inicializar Firebase y obtener la instancia de Firestore.  Firebase
// ofrece otras funciones como analytics, pero aquí sólo utilizamos
// Firestore para guardar y consultar registros.
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Manejar el evento de envío del formulario.  Este listener
// intercepta el envío para evitar la recarga de la página, valida
// el código y registra los datos en Firestore.
document.getElementById('qrForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const nombre = document.getElementById('nombre').value.trim();
  const dni = document.getElementById('dni').value.trim();
  const codigo = document.getElementById('codigo').value.trim().toUpperCase();

  // Verificar que el código existe en la lista de códigos válidos.  La
  // variable validCodes se define en valid-codes.js y está disponible
  // globalmente porque ese script se carga primero en index.html.
  if (!validCodes.includes(codigo)) {
    document.getElementById('error').innerText =
      '❌ Código inválido. Verifica con la organización.';
    return;
  }

  // Verificar si el código ya fue usado consultando Firestore.  Cada
  // documento en la colección "registro1" tiene por ID el código de
  // cuatro caracteres.  Si existe, indicamos al usuario que ya fue
  // utilizado.
  try {
    const codigoRef = doc(db, 'registro1', codigo);
    const codigoSnap = await getDoc(codigoRef);
    if (codigoSnap.exists()) {
      document.getElementById('error').innerText =
        '❌ Este código ya fue utilizado. Contacta a la organización.';
      return;
    }
  } catch (err) {
    // Si ocurre un error al consultar Firestore, informamos al usuario
    // para que vuelva a intentar más tarde.  Esto puede deberse a un
    // problema de conexión o a reglas de seguridad mal configuradas.
    console.error('Error al consultar Firestore', err);
    document.getElementById('error').innerText =
      '❌ No se pudo validar el código. Intenta nuevamente o contacta a la organización.';
    return;
  }

  // Generar el código QR y mostrar los datos en pantalla.  El
  // valor del QR apunta a la página de administración (admin.html) y
  // contiene el código como parámetro para facilitar la gestión.  Se
  // utiliza la biblioteca QRious que ya está cargada en index.html.
  document.getElementById('error').innerText = '';
  const qrCanvas = document.getElementById('qr');
  const url = `https://letradospe.github.io/LETRADOSPE1/admin.html?codigo=${codigo}`;
  new QRious({ element: qrCanvas, size: 200, value: url });

  // Mostrar la información ingresada debajo del QR.
  document.getElementById('codigoResultado').innerText = `Código: ${codigo}`;
  document.getElementById('dniResultado').innerText = `DNI: ${dni}`;
  document.getElementById('nombreResultado').innerText = nombre;
  document.getElementById('resultado').classList.remove('hidden');

  // Guardar los datos en Firestore.  Utilizamos como ID del
  // documento el mismo código para impedir duplicados.  La fecha se
  // almacena como marca de tiempo numérica con Date.now().
  try {
    await setDoc(doc(db, 'registro1', codigo), {
      nombre: nombre,
      dni: dni,
      codigo: codigo,
      fecha: Date.now()
    });
  } catch (err) {
    console.error('Error al guardar en Firestore', err);
    // Aunque falle el guardado, mantenemos la generación del QR para
    // no interrumpir al usuario.  Sin embargo, podrían registrarse
    // códigos duplicados si se ignoran los errores.
  }
});