import type { User } from 'firebase/auth';
import { useState } from 'react';
import type { Chat } from '../types';
import CreateChatModal from './CreateChatModal';
import AddFriendModal from './AddFriendModal';
import FriendsList from './FriendsList';
import LoadingSpinner from './LoadingSpinner';
import { useFriends } from '../hooks/useFriends';

interface ChatSidebarProps {
  chats: Chat[];
  loading: boolean;
  selectedChatId: string | null;
  onSelectChat: (chatId: string) => void;
  user: User;
  onSignOut: () => void;
  isOpen?: boolean;
  onClose?: () => void;
}

type Tab = 'chats' | 'friends';

export default function ChatSidebar({
  chats,
  loading,
  selectedChatId,
  onSelectChat,
  user,
  onSignOut,
  isOpen = true,
  onClose,
}: ChatSidebarProps) {
  const [activeTab, setActiveTab] = useState<Tab>('chats');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isAddFriendModalOpen, setIsAddFriendModalOpen] = useState(false);
  const { friends } = useFriends(user.uid);

  const getChatDisplayName = (chat: Chat) => {
    if (chat.type === 'private') {
      const otherParticipantId = chat.participants.find((id) => id !== user.uid);
      if (otherParticipantId) {
        const friend = friends.find((f) => f.uid === otherParticipantId);
        return friend?.displayName || friend?.email || otherParticipantId;
      }
      return 'Приватный чат';
    }
    return chat.name || 'Групповой чат';
  };

  return (
    <>
      {/* Overlay для мобильных */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={onClose}
        />
      )}
      <div
        className={`
          fixed md:static inset-y-0 left-0 z-50
          w-80 bg-white border-r border-gray-200 flex flex-col
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-800">Balabol</h1>
          <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="md:hidden text-gray-600 hover:text-gray-800 text-xl font-bold"
          >
            ×
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="text-gray-600 hover:text-gray-800 text-sm"
          >
            Выйти
          </button>
          </div>
        </div>

        <div className="border-b border-gray-200 flex">
          <button
            type="button"
            onClick={() => setActiveTab('chats')}
            className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'chats'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Чаты
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('friends')}
            className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'friends'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Друзья
          </button>
        </div>

        <div className="p-3 md:p-4 border-b border-gray-200">
          {activeTab === 'chats' ? (
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="w-full px-3 md:px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm md:text-base touch-manipulation"
            >
              + Создать групповой чат
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsAddFriendModalOpen(true)}
              className="w-full px-3 md:px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm md:text-base touch-manipulation"
            >
              + Добавить друга
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          {activeTab === 'chats' ? (
            loading ? (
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
                    className={`w-full p-3 md:p-4 text-left hover:bg-gray-50 transition-colors touch-manipulation ${
                      selectedChatId === chat.id ? 'bg-blue-50' : ''
                    }`}
                  >
                  <div className="font-semibold text-gray-800 text-sm md:text-base truncate">
                    {getChatDisplayName(chat)}
                  </div>
                    <div className="text-xs md:text-sm text-gray-500 mt-1">
                      {chat.type === 'group'
                        ? `${chat.participants.length} участников`
                        : 'Приватный чат'}
                    </div>
                  </button>
                ))}
              </div>
            )
          ) : (
            <FriendsList user={user} onSelectChat={onSelectChat} />
          )}
        </div>

        <div className="p-3 md:p-4 border-t border-gray-200">
          <div className="flex items-center gap-2 md:gap-3">
            {user.photoURL && (
              <img
                src={user.photoURL}
                alt={user.displayName || 'User'}
                className="w-8 h-8 md:w-10 md:h-10 rounded-full flex-shrink-0"
              />
            )}
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-gray-800 truncate text-sm md:text-base">
                {user.displayName || 'Пользователь'}
              </div>
              <div className="text-xs md:text-sm text-gray-500 truncate">{user.email}</div>
            </div>
          </div>
        </div>
      </div>
      <CreateChatModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        currentUser={user}
      />
      <AddFriendModal
        isOpen={isAddFriendModalOpen}
        onClose={() => setIsAddFriendModalOpen(false)}
        currentUser={user}
      />
    </>
  );
}
