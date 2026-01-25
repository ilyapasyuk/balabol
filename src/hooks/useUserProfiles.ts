import { useEffect, useMemo, useRef, useState } from 'react';
import { ref, onValue, off } from 'firebase/database';
import { database } from '../config/firebase';

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  lastActiveAt: number | null;
}

export function useUserProfiles(userIds: string[]) {
  const normalizedIds = useMemo(() => {
    const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
    uniqueIds.sort();
    return uniqueIds;
  }, [userIds.join('|')]);

  const [profiles, setProfiles] = useState<Record<string, UserProfile>>({});
  const [loading, setLoading] = useState(false);
  const resolvedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    resolvedIdsRef.current = new Set();
    setLoading(normalizedIds.length > 0);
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
                lastActiveAt: typeof data.lastActiveAt === 'number' ? data.lastActiveAt : null,
              },
            }));
          } else {
            setProfiles((prev) => ({
              ...prev,
              [id]: {
                uid: id,
                email: null,
                displayName: null,
                photoURL: null,
                lastActiveAt: null,
              },
            }));
          }
          resolvedIdsRef.current.add(id);
          if (resolvedIdsRef.current.size >= normalizedIds.length) {
            setLoading(false);
          }
        },
        (error) => {
          console.error('Ошибка загрузки профиля пользователя:', error);
        },
      );
      subscriptions.set(id, unsubscribe);
    }

    return () => {
      setLoading(false);
      for (const id of normalizedIds) {
        const userRef = ref(database, `users/${id}`);
        const unsubscribe = subscriptions.get(id);
        if (unsubscribe) {
          off(userRef, 'value', unsubscribe);
        }
      }
    };
  }, [normalizedIds.join('|')]);

  return { profiles, loading };
}
