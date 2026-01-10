import { useState, useEffect } from 'react';
import { ref, get, off, onValue } from 'firebase/database';
import { database } from '../config/firebase';

export interface UserInfo {
  email: string;
  displayName: string | null;
  photoURL: string | null;
}

export function useUserInfo(userId: string | null) {
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setUserInfo(null);
      setLoading(false);
      return;
    }

    const userRef = ref(database, `users/${userId}`);
    const unsubscribe = onValue(
      userRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setUserInfo(snapshot.val());
        } else {
          setUserInfo(null);
        }
        setLoading(false);
      },
      (error) => {
        console.error('Ошибка загрузки информации о пользователе:', error);
        setLoading(false);
      }
    );

    return () => {
      off(userRef, 'value', unsubscribe);
    };
  }, [userId]);

  return { userInfo, loading };
}

export async function getUserInfo(userId: string): Promise<UserInfo | null> {
  const userRef = ref(database, `users/${userId}`);
  const snapshot = await get(userRef);
  if (snapshot.exists()) {
    return snapshot.val();
  }
  return null;
}

