import { useRef, useState, useEffect } from 'react';
import type {
  User,
} from 'firebase/auth';
import {
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { onDisconnect, onValue, ref, update, serverTimestamp } from 'firebase/database';
import { auth, database, googleProvider } from '../config/firebase';
import { useUsers } from './useUsers';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { createUserProfile } = useUsers();
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await createUserProfile(currentUser);
      }
      setLoading(false);
    });

    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!user) {
      if (heartbeatRef.current) {
        clearInterval(heartbeatRef.current);
        heartbeatRef.current = null;
      }
      return;
    }

    const HEARTBEAT_INTERVAL_MS = 20000;
    const userRef = ref(database, `users/${user.uid}`);
    const connectedRef = ref(database, '.info/connected');

    const startHeartbeat = () => {
      if (heartbeatRef.current) {
        return;
      }
      heartbeatRef.current = setInterval(() => {
        void update(userRef, {
          lastActiveAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }, HEARTBEAT_INTERVAL_MS);
    };

    const stopHeartbeat = () => {
      if (heartbeatRef.current) {
        clearInterval(heartbeatRef.current);
        heartbeatRef.current = null;
      }
    };

    const unsubscribe = onValue(connectedRef, (snapshot) => {
      if (snapshot.val() === true) {
        onDisconnect(userRef).update({
          lastActiveAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        void update(userRef, {
          lastActiveAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        startHeartbeat();
      } else {
        stopHeartbeat();
      }
    });

    return () => {
      stopHeartbeat();
      unsubscribe();
    };
  }, [user]);

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Ошибка входа:', error);
      throw error;
    }
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
    } catch (error) {
      console.error('Ошибка выхода:', error);
      throw error;
    }
  };

  return { user, loading, signInWithGoogle, signOut };
}
