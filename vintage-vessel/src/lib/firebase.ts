import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, getDoc, updateDoc } from "firebase/firestore";
import config from "../../firebase-applet-config.json";

const app = initializeApp(config);
export const db = getFirestore(app, config.firestoreDatabaseId);

export interface UserProfile {
  name: string;
  phone: string;
  gender: 'male' | 'female' | 'others';
  favorites: string[];
  createdAt: string;
  updatedAt: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: localStorage.getItem('userPhone')
    },
    operationType,
    path
  };
  console.error('Firestore Error Detailed: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function getUser(phone: string): Promise<UserProfile | null> {
  try {
    const userDoc = await getDoc(doc(db, "users", phone));
    if (userDoc.exists()) {
      return userDoc.data() as UserProfile;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${phone}`);
    return null;
  }
}

export async function createUser(profile: Omit<UserProfile, 'createdAt' | 'updatedAt' | 'favorites'>): Promise<UserProfile> {
  const now = new Date().toISOString();
  const user: UserProfile = {
    ...profile,
    favorites: [],
    createdAt: now,
    updatedAt: now
  };
  try {
    await setDoc(doc(db, "users", profile.phone), user);
    return user;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${profile.phone}`);
    throw error;
  }
}

export async function updateUserFavorites(phone: string, favorites: string[]) {
  try {
    await updateDoc(doc(db, "users", phone), {
      favorites,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${phone}`);
  }
}

export async function updateUserProfile(phone: string, name: string, gender: 'male' | 'female' | 'others'): Promise<void> {
  try {
    await updateDoc(doc(db, "users", phone), {
      name,
      gender,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${phone}`);
  }
}

export async function deleteUser(phone: string): Promise<void> {
  // We can use a custom import of deleteDoc from firebase/firestore
  const { deleteDoc } = await import("firebase/firestore");
  try {
    await deleteDoc(doc(db, "users", phone));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${phone}`);
  }
}

