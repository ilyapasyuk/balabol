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
        createdAt: existingData.createdAt || Date.now(),
        updatedAt: Date.now(),
      });
    }
  };

  const updateUserDisplayName = async (userId: string, displayName: string | null) => {
    const updates: Record<string, any> = {
      [`users/${userId}/displayName`]: displayName,
      [`users/${userId}/updatedAt`]: Date.now(),
    };

    const friendsSnapshot = await get(ref(database, `friends/${userId}`));
    if (friendsSnapshot.exists()) {
      const friendsData = friendsSnapshot.val() || {};
      for (const friendId of Object.keys(friendsData)) {
        updates[`friends/${friendId}/${userId}/displayName`] = displayName;
      }
    }

    await update(ref(database), updates);
  };

  return { createUserProfile, updateUserDisplayName };
}

