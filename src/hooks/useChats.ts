import { useState, useEffect, useRef } from 'react';
import { ref, onValue, push, set, get, off, update } from 'firebase/database';
import { database } from '../config/firebase';
import type { Chat } from '../types';

export function useChats(userId: string | null) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const chatsRef = useRef<ReturnType<typeof onValue> | null>(null);

  useEffect(() => {
    if (!userId) {
      setChats([]);
      setLoading(false);
      return;
    }

    const chatsQuery = ref(database, 'chats');
    setLoading(true);

    chatsRef.current = onValue(
      chatsQuery,
      (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const chatsList: Chat[] = Object.entries(data)
            .map(([id, chat]: [string, any]) => ({
              id,
              ...chat,
              lastMessageTime: chat.lastMessageTime || 0,
            }))
            .filter((chat) => {
              if (chat.type === 'private') {
                return chat.participants?.includes(userId);
              }
              return chat.participants?.includes(userId);
            })
            .sort((a, b) => b.lastMessageTime - a.lastMessageTime);
          setChats(chatsList);
        } else {
          setChats([]);
        }
        setLoading(false);
      },
      (error) => {
        console.error('Ошибка загрузки чатов:', error);
        setLoading(false);
      },
    );

    return () => {
      if (chatsRef.current) {
        off(chatsQuery, 'value', chatsRef.current);
      }
    };
  }, [userId]);

  const createGroupChat = async (name: string, userId: string, participantIds: string[]) => {
    const chatsRef = ref(database, 'chats');
    const newChat = await push(chatsRef, {
      name,
      type: 'group',
      participants: [userId, ...participantIds],
      createdBy: userId,
      createdAt: Date.now(),
      lastMessageTime: 0,
    });
    return newChat.key;
  };

  const createPrivateChat = async (userId1: string, userId2: string) => {
    const participants = [userId1, userId2].sort();
    const chatId = participants.join('_');

    const existingChatRef = ref(database, `chats/${chatId}`);
    const snapshot = await get(existingChatRef);

    if (snapshot.exists()) {
      return chatId;
    }

    await set(existingChatRef, {
      type: 'private',
      participants,
      createdAt: Date.now(),
      lastMessageTime: 0,
    });

    return chatId;
  };

  const addParticipantsToChat = async (chatId: string, participantIds: string[]) => {
    const chatRef = ref(database, `chats/${chatId}`);
    const snapshot = await get(chatRef);

    if (!snapshot.exists()) {
      throw new Error('Чат не найден');
    }

    const chat = snapshot.val();
    if (chat.type !== 'group') {
      throw new Error('Можно добавлять участников только в групповые чаты');
    }

    const currentParticipants = chat.participants || [];
    const newParticipants = [...new Set([...currentParticipants, ...participantIds])];

    await update(chatRef, {
      participants: newParticipants,
    });
  };

  const renameGroupChat = async (chatId: string, name: string, userId: string) => {
    const chatRef = ref(database, `chats/${chatId}`);
    const snapshot = await get(chatRef);

    if (!snapshot.exists()) {
      throw new Error('Чат не найден');
    }

    const chat = snapshot.val();
    if (chat.type !== 'group') {
      throw new Error('Переименовывать можно только групповые чаты');
    }

    if (!chat.participants?.includes(userId)) {
      throw new Error('Переименовывать чат могут только участники');
    }

    await update(chatRef, {
      name,
    });
  };

  const removeParticipantFromChat = async (
    chatId: string,
    participantId: string,
    userId: string,
  ) => {
    const chatRef = ref(database, `chats/${chatId}`);
    const snapshot = await get(chatRef);

    if (!snapshot.exists()) {
      throw new Error('Чат не найден');
    }

    const chat = snapshot.val();
    if (chat.type !== 'group') {
      throw new Error('Удалять участников можно только в групповых чатах');
    }

    if (!chat.participants?.includes(userId)) {
      throw new Error('Удалять участников могут только участники чата');
    }

    const currentParticipants: string[] = chat.participants || [];
    if (!currentParticipants.includes(participantId)) {
      throw new Error('Участник не найден');
    }

    const nextParticipants = currentParticipants.filter((id) => id !== participantId);
    if (nextParticipants.length === 0) {
      throw new Error('Нельзя удалить последнего участника');
    }

    await update(chatRef, {
      participants: nextParticipants,
    });
  };

  return {
    chats,
    loading,
    createGroupChat,
    createPrivateChat,
    addParticipantsToChat,
    renameGroupChat,
    removeParticipantFromChat,
  };
}
