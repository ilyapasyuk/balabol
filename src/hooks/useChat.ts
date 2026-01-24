import { off, onValue, push, ref, serverTimestamp, update } from 'firebase/database'
import { useEffect, useRef, useState } from 'react'
import { database } from '../config/firebase'
import type { Message } from '../types'

export function useChat(chatId: string | null) {
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const messagesRef = useRef<ReturnType<typeof onValue> | null>(null)

  useEffect(() => {
    if (!chatId) {
      setMessages([])
      setLoading(false)
      return
    }

    const messagesQuery = ref(database, `chats/${chatId}/messages`)
    setLoading(true)

    messagesRef.current = onValue(
      messagesQuery,
      snapshot => {
        const data = snapshot.val()
        if (data) {
          const messagesList: Message[] = Object.entries(data)
            .map(
              ([id, msg]: [string, Record<string, unknown>]) =>
                ({
                  id,
                  ...msg,
                  timestamp: (msg.timestamp as number) || 0,
                }) as Message,
            )
            .sort((a, b) => a.timestamp - b.timestamp)
          setMessages(messagesList)
        } else {
          setMessages([])
        }
        setLoading(false)
      },
      error => {
        console.error('Ошибка загрузки сообщений:', error)
        setLoading(false)
      },
    )

    return () => {
      if (messagesRef.current) {
        off(messagesQuery, 'value', messagesRef.current)
      }
    }
  }, [chatId])

  const sendMessage = async (text: string, userId: string, userName: string) => {
    if (!chatId || !text.trim()) return

    const messagesRef = ref(database, `chats/${chatId}/messages`)
    await push(messagesRef, {
      text: text.trim(),
      userId,
      userName,
      timestamp: serverTimestamp(),
    })

    const chatRef = ref(database, `chats/${chatId}`)
    await update(chatRef, {
      lastMessageTime: Date.now(),
    })
  }

  return { messages, loading, sendMessage }
}
