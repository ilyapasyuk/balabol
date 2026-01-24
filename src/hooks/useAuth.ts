import type { User } from 'firebase/auth'
import { signOut as firebaseSignOut, onAuthStateChanged, signInWithPopup } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { auth, googleProvider } from '../config/firebase'
import { useUsers } from './useUsers'

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const { createUserProfile } = useUsers()

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async currentUser => {
      setUser(currentUser)
      if (currentUser) {
        await createUserProfile(currentUser)
      }
      setLoading(false)
    })

    return unsubscribe
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createUserProfile])

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider)
    } catch (error) {
      console.error('Ошибка входа:', error)
      throw error
    }
  }

  const signOut = async () => {
    try {
      await firebaseSignOut(auth)
    } catch (error) {
      console.error('Ошибка выхода:', error)
      throw error
    }
  }

  return { user, loading, signInWithGoogle, signOut }
}
