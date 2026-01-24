import { equalTo, get, off, onValue, orderByChild, query, ref, set } from 'firebase/database'
import { useEffect, useRef, useState } from 'react'
import { database } from '../config/firebase'

export interface Friend {
  id: string
  email: string
  displayName: string | null
  photoURL: string | null
  uid: string
  addedAt: number
}

export function useFriends(userId: string | null) {
  const [friends, setFriends] = useState<Friend[]>([])
  const [loading, setLoading] = useState(true)
  const friendsRef = useRef<ReturnType<typeof onValue> | null>(null)

  useEffect(() => {
    if (!userId) {
      setFriends([])
      setLoading(false)
      return
    }

    const friendsQuery = ref(database, `friends/${userId}`)
    setLoading(true)

    friendsRef.current = onValue(
      friendsQuery,
      snapshot => {
        const data = snapshot.val()
        if (data) {
          const friendsList: Friend[] = Object.entries(data).map(
            ([id, friend]: [string, Record<string, unknown>]) =>
              ({
                id,
                ...friend,
                addedAt: (friend.addedAt as number) || 0,
              }) as Friend,
          )
          setFriends(friendsList)
        } else {
          setFriends([])
        }
        setLoading(false)
      },
      error => {
        console.error('Ошибка загрузки друзей:', error)
        setLoading(false)
      },
    )

    return () => {
      if (friendsRef.current) {
        off(friendsQuery, 'value', friendsRef.current)
      }
    }
  }, [userId])

  const findUserByEmail = async (email: string) => {
    const normalizedEmail = email.toLowerCase().trim()

    try {
      // Пробуем поиск через query (требует индекс)
      const usersRef = ref(database, 'users')
      const emailQuery = query(usersRef, orderByChild('email'), equalTo(normalizedEmail))
      const snapshot = await get(emailQuery)

      if (snapshot.exists()) {
        const users = snapshot.val()
        const userId = Object.keys(users)[0]
        return { uid: userId, ...users[userId] }
      }
    } catch (error) {
      // Если query не работает (нет индекса), используем альтернативный метод
      const firebaseError = error as { code?: string; message?: string }
      if (firebaseError.code === 'PERMISSION_DENIED' || firebaseError.message?.includes('index')) {
        console.warn('Индекс для email не настроен, используем альтернативный поиск')
      } else {
        console.error('Ошибка поиска пользователя через query:', error)
      }
    }

    // Альтернативный метод: перебираем всех пользователей
    try {
      const usersRef = ref(database, 'users')
      const snapshot = await get(usersRef)

      if (snapshot.exists()) {
        const users = snapshot.val()
        for (const [userId, userData] of Object.entries(users) as [
          string,
          Record<string, unknown>,
        ][]) {
          if (userData.email?.toLowerCase() === normalizedEmail) {
            return { uid: userId, ...userData }
          }
        }
      }
    } catch (error) {
      console.error('Ошибка альтернативного поиска пользователя:', error)
    }

    return null
  }

  const addFriend = async (
    friendEmail: string,
    currentUser: {
      uid: string
      email: string | null
      displayName: string | null
      photoURL: string | null
    },
  ) => {
    if (!userId) return null

    const normalizedEmail = friendEmail.toLowerCase().trim()
    if (!normalizedEmail) {
      throw new Error('Введите корректный email')
    }

    const friendUser = await findUserByEmail(normalizedEmail)
    if (!friendUser) {
      throw new Error(
        `Пользователь с email ${normalizedEmail} не найден. Убедитесь, что пользователь зарегистрирован в системе.`,
      )
    }

    if (friendUser.uid === userId) {
      throw new Error('Нельзя добавить себя в друзья')
    }

    // Проверяем, не добавлен ли уже этот друг
    const friendsRef = ref(database, `friends/${userId}`)
    const snapshot = await get(friendsRef)
    const existingFriends = snapshot.val() || {}

    const alreadyFriend = Object.values(existingFriends).some(
      (friend: Record<string, unknown>) => (friend.uid as string) === friendUser.uid,
    )

    if (alreadyFriend) {
      throw new Error('Этот пользователь уже в списке друзей')
    }

    // Добавляем друга
    const friendId = friendUser.uid
    await set(ref(database, `friends/${userId}/${friendId}`), {
      uid: friendUser.uid,
      email: friendUser.email,
      displayName: friendUser.displayName,
      photoURL: friendUser.photoURL,
      addedAt: Date.now(),
    })

    // Добавляем обратную связь (опционально)
    await set(ref(database, `friends/${friendId}/${userId}`), {
      uid: currentUser.uid,
      email: currentUser.email,
      displayName: currentUser.displayName,
      photoURL: currentUser.photoURL,
      addedAt: Date.now(),
    })

    return friendId
  }

  const removeFriend = async (friendId: string) => {
    if (!userId) return

    await set(ref(database, `friends/${userId}/${friendId}`), null)
    await set(ref(database, `friends/${friendId}/${userId}`), null)
  }

  return { friends, loading, addFriend, removeFriend, findUserByEmail }
}
