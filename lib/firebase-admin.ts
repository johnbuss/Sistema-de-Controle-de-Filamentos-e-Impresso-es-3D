import admin from 'firebase-admin';
import { readFileSync } from 'fs';
import { join } from 'path';

// Extend globalThis to include our custom properties
declare global {
  var _firebaseAdminInitialized: boolean | undefined;
}

// Check if already initialized (persists across hot reloads)
if (!admin.apps.length) {
  try {
    const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;

    if (serviceAccountPath) {
      // Lê o arquivo de credenciais do caminho especificado
      const absolutePath = serviceAccountPath.startsWith('/')
        ? serviceAccountPath
        : join(process.cwd(), serviceAccountPath);

      const serviceAccount = JSON.parse(readFileSync(absolutePath, 'utf8'));

      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    } else {
      // Fallback: tenta usar GOOGLE_APPLICATION_CREDENTIALS (padrão do Google Cloud)
      admin.initializeApp({
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      });
    }

    // Apply Firestore settings only on first initialization
    const firestore = admin.firestore();
    firestore.settings({
      ignoreUndefinedProperties: true,
    });

    globalThis._firebaseAdminInitialized = true;
  } catch (error) {
    console.error('Firebase admin initialization error:', error);
    throw error;
  }
}

// Get Firestore instance (reuse existing)
const db = admin.firestore();

export { db };
export default admin;
