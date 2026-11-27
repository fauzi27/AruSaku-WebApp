import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { CategoryItem, LedgerEntry, ThemeMode } from '../types/finance';
import {
  getDefaultCategories,
  MAX_AMOUNT_VALUE,
  MAX_CATEGORY_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_SUBLABEL_LENGTH,
} from '../utils/ledger';

function clampString(val: string | undefined, max: number): string {
  return (val || '').trim().slice(0, max);
}

function sanitizeId(id: string, fallbackPrefix: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 64);
  return cleaned || `${fallbackPrefix}_${Date.now()}`;
}

function buildTransactionPayload(uid: string, entry: LedgerEntry, isNew: boolean) {
  const safeId = sanitizeId(entry.id, 'tx');
  const safeCategoryId = sanitizeId(entry.categoryId, 'cat');
  const safeCategoryName = clampString(entry.categoryName, MAX_CATEGORY_NAME_LENGTH) || 'Lainnya';
  const safeSubLabel = clampString(entry.subLabel, MAX_SUBLABEL_LENGTH);
  const safeNote = clampString(entry.note, MAX_NOTE_LENGTH);
  const safeAmount = Math.min(Math.max(1, Math.round(entry.amount)), MAX_AMOUNT_VALUE);
  const safeTip =
    entry.type === 'income'
      ? Math.min(Math.max(0, Math.round(entry.tip || 0)), MAX_AMOUNT_VALUE)
      : 0;

  if (isNew) {
    return {
      id: safeId,
      ownerId: uid,
      type: entry.type,
      date: entry.date,
      time: entry.time,
      categoryId: safeCategoryId,
      categoryName: safeCategoryName,
      subLabel: safeSubLabel,
      amount: safeAmount,
      tip: safeTip,
      note: safeNote,
      clientCreatedAt: entry.clientCreatedAt > 0 ? entry.clientCreatedAt : Date.now(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
  }

  return {
    type: entry.type,
    date: entry.date,
    time: entry.time,
    categoryId: safeCategoryId,
    categoryName: safeCategoryName,
    subLabel: safeSubLabel,
    amount: safeAmount,
    tip: safeTip,
    note: safeNote,
    updatedAt: serverTimestamp(),
  };
}

function buildCategoryPayload(uid: string, category: CategoryItem, isNew: boolean) {
  const safeId = sanitizeId(category.id, 'cat');
  const safeName = clampString(category.name, MAX_CATEGORY_NAME_LENGTH) || 'Kategori';
  const safeOrder = Math.min(Math.max(0, Math.round(category.sortOrder)), 1000);

  if (isNew) {
    return {
      id: safeId,
      ownerId: uid,
      type: category.type,
      name: safeName,
      supportsTip: Boolean(category.supportsTip),
      sortOrder: safeOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
  }

  return {
    name: safeName,
    supportsTip: Boolean(category.supportsTip),
    sortOrder: safeOrder,
    updatedAt: serverTimestamp(),
  };
}

export async function ensureUserProfileAndDefaults(
  user: User,
  themePreference: ThemeMode,
): Promise<ThemeMode> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  let resolvedTheme = themePreference;

  try {
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName: clampString(user.displayName || user.email || 'Pengguna AruSaku', 100),
        themePreference,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = userSnap.data();
      if (data.themePreference === 'light' || data.themePreference === 'dark') {
        resolvedTheme = data.themePreference;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  // Seed default categories ONLY if user has zero categories in cloud (never dummy transactions)
  const catsPath = `users/${user.uid}/categories`;
  try {
    const catsQuery = query(collection(db, catsPath), where('ownerId', '==', user.uid));
    const catsSnap = await getDocs(catsQuery);
    if (catsSnap.empty) {
      const defaults = getDefaultCategories('umum');
      const batch = writeBatch(db);
      for (const cat of defaults) {
        const catRef = doc(db, catsPath, cat.id);
        batch.set(catRef, buildCategoryPayload(user.uid, cat, true));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, catsPath);
  }

  return resolvedTheme;
}

export function subscribeCloudCategories(
  uid: string,
  onData: (categories: CategoryItem[]) => void,
  onError: (err: Error) => void,
): () => void {
  const path = `users/${uid}/categories`;
  const q = query(collection(db, path), where('ownerId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: CategoryItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          type: data.type === 'expense' ? 'expense' : 'income',
          name: String(data.name || ''),
          supportsTip: Boolean(data.supportsTip),
          sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
        };
      });
      list.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeCloudTransactions(
  uid: string,
  onData: (entries: LedgerEntry[]) => void,
  onError: (err: Error) => void,
): () => void {
  const path = `users/${uid}/transactions`;
  const q = query(collection(db, path), where('ownerId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: LedgerEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          type: data.type === 'expense' ? 'expense' : 'income',
          date: String(data.date || ''),
          time: String(data.time || '00:00'),
          categoryId: String(data.categoryId || ''),
          categoryName: String(data.categoryName || 'Lainnya'),
          subLabel: String(data.subLabel || ''),
          amount: typeof data.amount === 'number' ? data.amount : 0,
          tip: typeof data.tip === 'number' ? data.tip : 0,
          note: String(data.note || ''),
          clientCreatedAt:
            typeof data.clientCreatedAt === 'number' ? data.clientCreatedAt : Date.now(),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function saveCloudTransaction(
  uid: string,
  entry: LedgerEntry,
  isNew: boolean,
): Promise<void> {
  const safeId = sanitizeId(entry.id, 'tx');
  const path = `users/${uid}/transactions/${safeId}`;
  const ref = doc(db, 'users', uid, 'transactions', safeId);
  try {
    if (isNew) {
      await setDoc(ref, buildTransactionPayload(uid, { ...entry, id: safeId }, true));
    } else {
      await updateDoc(ref, buildTransactionPayload(uid, { ...entry, id: safeId }, false));
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCloudTransaction(uid: string, entryId: string): Promise<void> {
  const safeId = sanitizeId(entryId, 'tx');
  const path = `users/${uid}/transactions/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'transactions', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCloudCategory(
  uid: string,
  category: CategoryItem,
  isNew: boolean,
): Promise<void> {
  const safeId = sanitizeId(category.id, 'cat');
  const path = `users/${uid}/categories/${safeId}`;
  const ref = doc(db, 'users', uid, 'categories', safeId);
  try {
    if (isNew) {
      await setDoc(ref, buildCategoryPayload(uid, { ...category, id: safeId }, true));
    } else {
      await updateDoc(ref, buildCategoryPayload(uid, { ...category, id: safeId }, false));
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCloudCategory(uid: string, categoryId: string): Promise<void> {
  const safeId = sanitizeId(categoryId, 'cat');
  const path = `users/${uid}/categories/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'categories', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function replaceCloudCategories(
  uid: string,
  existingIds: string[],
  nextCategories: CategoryItem[],
): Promise<void> {
  const path = `users/${uid}/categories`;
  try {
    const batch = writeBatch(db);
    for (const oldId of existingIds) {
      batch.delete(doc(db, 'users', uid, 'categories', sanitizeId(oldId, 'cat')));
    }
    for (const cat of nextCategories) {
      const safeId = sanitizeId(cat.id, 'cat');
      batch.set(
        doc(db, 'users', uid, 'categories', safeId),
        buildCategoryPayload(uid, { ...cat, id: safeId }, true),
      );
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearAllCloudTransactions(uid: string, txIds: string[]): Promise<void> {
  const path = `users/${uid}/transactions`;
  try {
    for (let i = 0; i < txIds.length; i += 400) {
      const chunk = txIds.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const id of chunk) {
        batch.delete(doc(db, 'users', uid, 'transactions', sanitizeId(id, 'tx')));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateCloudThemePreference(
  uid: string,
  themePreference: ThemeMode,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      themePreference,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function migrateGuestDataToCloud(
  user: User,
  guestTransactions: LedgerEntry[],
  guestCategories: CategoryItem[],
  themePreference: ThemeMode,
): Promise<number> {
  const userPath = `users/${user.uid}`;
  try {
    // Ensure parent user document exists first
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName: clampString(user.displayName || user.email || 'Pengguna AruSaku', 100),
        themePreference,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Merge guest categories that do not conflict with existing cloud category names
    const catsCol = collection(db, 'users', user.uid, 'categories');
    const existingCatsSnap = await getDocs(query(catsCol, where('ownerId', '==', user.uid)));
    const existingNames = new Set(
      existingCatsSnap.docs.map(
        (d) => `${d.data().type}:${String(d.data().name || '').trim().toLowerCase()}`,
      ),
    );
    const nameToCloudId = new Map<string, string>();
    for (const d of existingCatsSnap.docs) {
      nameToCloudId.set(
        `${d.data().type}:${String(d.data().name || '').trim().toLowerCase()}`,
        d.id,
      );
    }

    const catsToCreate: CategoryItem[] = [];
    for (const gCat of guestCategories) {
      const key = `${gCat.type}:${gCat.name.trim().toLowerCase()}`;
      if (!existingNames.has(key)) {
        catsToCreate.push(gCat);
        nameToCloudId.set(key, sanitizeId(gCat.id, 'cat'));
      }
    }

    if (catsToCreate.length > 0) {
      const catBatch = writeBatch(db);
      for (const cat of catsToCreate) {
        const safeId = sanitizeId(cat.id, 'cat');
        catBatch.set(
          doc(db, 'users', user.uid, 'categories', safeId),
          buildCategoryPayload(user.uid, { ...cat, id: safeId }, true),
        );
      }
      await catBatch.commit();
    }

    // Upload guest transactions in batches
    let uploaded = 0;
    for (let i = 0; i < guestTransactions.length; i += 400) {
      const chunk = guestTransactions.slice(i, i + 400);
      const txBatch = writeBatch(db);
      for (const tx of chunk) {
        const safeTxId = sanitizeId(tx.id, 'tx');
        const key = `${tx.type}:${tx.categoryName.trim().toLowerCase()}`;
        const mappedCategoryId = nameToCloudId.get(key) || sanitizeId(tx.categoryId, 'cat');
        txBatch.set(
          doc(db, 'users', user.uid, 'transactions', safeTxId),
          buildTransactionPayload(
            user.uid,
            { ...tx, id: safeTxId, categoryId: mappedCategoryId },
            true,
          ),
        );
        uploaded += 1;
      }
      await txBatch.commit();
    }

    return uploaded;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}
