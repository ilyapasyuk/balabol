import { ref, set, get, update } from 'firebase/database';
import { database } from '../config/firebase';
import type { User as FirebaseUser } from 'firebase/auth';

export function useUsers() {
  const createUserProfile = async (user: FirebaseUser) => {
    if (!user.email) {
      console.warn('Пользователь без email не может быть добавлен в базу');
      return;
    }

    const userRef = ref(database, `users/${user.uid}`);
    const snapshot = await get(userRef);

    if (!snapshot.exists()) {
      await set(userRef, {
        email: user.email.toLowerCase(),
        displayName: user.displayName || null,
        photoURL: user.photoURL || null,
        lastActiveAt: null,
        createdAt: Date.now(),
      });
      console.log('Профиль пользователя создан:', user.email);
    } else {
      // Обновляем профиль если изменились данные, сохраняя createdAt
      const existingData = snapshot.val();
      await set(userRef, {
        email: user.email.toLowerCase(),
        displayName: user.displayName || null,
        photoURL: user.photoURL || null,
        lastActiveAt: existingData.lastActiveAt ?? null,
        createdAt: existingData.createdAt || Date.now(),
        updatedAt: Date.now(),
      });
    }
  };

  const updateUserDisplayName = async (userId: string, displayName: string | null) => {
    await update(ref(database, `users/${userId}`), {
      displayName,
      updatedAt: Date.now(),
    });
  };

  return { createUserProfile, updateUserDisplayName };
}

