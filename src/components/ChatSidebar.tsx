import type { User } from 'firebase/auth';
import { useState } from 'react';
import type { Chat } from '../types';
import CreateChatModal from './CreateChatModal';
import LoadingSpinner from './LoadingSpinner';

interface ChatSidebarProps {
  chats: Chat[];
  loading: boolean;
  selectedChatId: string | null;
  onSelectChat: (chatId: string) => void;
  user: User;
  onSignOut: () => void;
}

export default function ChatSidebar({
  chats,
  loading,
  selectedChatId,
  onSelectChat,
  user,
  onSignOut,
}: ChatSidebarProps) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  return (
    <>
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-800">Balabol</h1>
          <button
            type="button"
            onClick={onSignOut}
            className="text-gray-600 hover:text-gray-800 text-sm"
          >
            Выйти
          </button>
        </div>

        <div className="p-4 border-b border-gray-200">
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            + Создать чат
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center p-4">
              <LoadingSpinner />
            </div>
          ) : chats.length === 0 ? (
            <div className="p-4 text-center text-gray-500">Нет чатов. Создайте новый чат.</div>
          ) : (
            <div className="divide-y divide-gray-200">
              {chats.map((chat) => (
                <button
                  type="button"
                  key={chat.id}
                  onClick={() => onSelectChat(chat.id)}
                  className={`w-full p-4 text-left hover:bg-gray-50 transition-colors ${
                    selectedChatId === chat.id ? 'bg-blue-50' : ''
                  }`}
                >
                  <div className="font-semibold text-gray-800">
                    {chat.type === 'private'
                      ? chat.participants.filter((id) => id !== user.uid).join(', ')
                      : chat.name || 'Групповой чат'}
                  </div>
                  <div className="text-sm text-gray-500 mt-1">
                    {chat.type === 'group'
                      ? `${chat.participants.length} участников`
                      : 'Приватный чат'}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center gap-3">
            {user.photoURL && (
              <img
                src={user.photoURL}
                alt={user.displayName || 'User'}
                className="w-10 h-10 rounded-full"
              />
            )}
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-gray-800 truncate">
                {user.displayName || 'Пользователь'}
              </div>
              <div className="text-sm text-gray-500 truncate">{user.email}</div>
            </div>
          </div>
        </div>
      </div>
      <CreateChatModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        currentUser={user}
      />
    </>
  );
}
