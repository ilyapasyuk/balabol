import { useEffect, useMemo, useState } from 'react';
import { ref, onValue, off } from 'firebase/database';
import { database } from '../config/firebase';

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export function useUserProfiles(userIds: string[]) {
  const normalizedIds = useMemo(() => {
    const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
    uniqueIds.sort();
    return uniqueIds;
  }, [userIds.join('|')]);

  const [profiles, setProfiles] = useState<Record<string, UserProfile>>({});

  useEffect(() => {
    setProfiles((prev) => {
      const next: Record<string, UserProfile> = {};
      for (const id of normalizedIds) {
        if (prev[id]) {
          next[id] = prev[id];
        }
      }
      return next;
    });

    const subscriptions = new Map<string, ReturnType<typeof onValue>>();

    for (const id of normalizedIds) {
      const userRef = ref(database, `users/${id}`);
      const unsubscribe = onValue(
        userRef,
        (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.val();
            setProfiles((prev) => ({
              ...prev,
              [id]: {
                uid: id,
                email: data.email ?? null,
                displayName: data.displayName ?? null,
                photoURL: data.photoURL ?? null,
              },
            }));
          } else {
            setProfiles((prev) => ({
              ...prev,
              [id]: { uid: id, email: null, displayName: null, photoURL: null },
            }));
          }
        },
        (error) => {
          console.error('Ошибка загрузки профиля пользователя:', error);
        },
      );
      subscriptions.set(id, unsubscribe);
    }

    return () => {
      for (const id of normalizedIds) {
        const userRef = ref(database, `users/${id}`);
        const unsubscribe = subscriptions.get(id);
        if (unsubscribe) {
          off(userRef, 'value', unsubscribe);
        }
      }
    };
  }, [normalizedIds.join('|')]);

  return { profiles };
}
