import type { User } from 'firebase/auth';
import { useState } from 'react';
import type { Chat } from '../types';
import CreateChatModal from './CreateChatModal';
import AddFriendModal from './AddFriendModal';
import FriendsList from './FriendsList';
import LoadingSpinner from './LoadingSpinner';
import { useFriends } from '../hooks/useFriends';
import { Link } from 'react-router-dom';
import { useUserProfiles } from '../hooks/useUserProfiles';

interface ChatSidebarProps {
  chats: Chat[];
  loading: boolean;
  selectedChatId: string | null;
  onSelectChat: (chatId: string) => void;
  user: User;
  currentUserDisplayName: string;
  onSignOut: () => void;
}

type Tab = 'chats' | 'friends';

export default function ChatSidebar({
  chats,
  loading,
  selectedChatId,
  onSelectChat,
  user,
  currentUserDisplayName,
  onSignOut,
}: ChatSidebarProps) {
  const [activeTab, setActiveTab] = useState<Tab>('chats');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isAddFriendModalOpen, setIsAddFriendModalOpen] = useState(false);
  const { friends } = useFriends(user.uid);
  const { profiles } = useUserProfiles(friends.map((friend) => friend.uid));

  const getChatDisplayName = (chat: Chat) => {
    if (chat.type === 'private') {
      const otherParticipantId = chat.participants.find((id) => id !== user.uid);
      if (otherParticipantId) {
        const friendProfile = profiles[otherParticipantId];
        return friendProfile?.displayName || friendProfile?.email || otherParticipantId;
      }
      return 'Приватный чат';
    }
    return chat.name || 'Групповой чат';
  };

  return (
    <>
      <div className="w-full md:w-80 bg-white border-r border-gray-200 flex flex-col">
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

        <div className="p-4 border-b border-gray-200">
          {activeTab === 'chats' ? (
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              + Создать групповой чат
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsAddFriendModalOpen(true)}
              className="w-full px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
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
                    className={`w-full p-4 text-left hover:bg-gray-50 transition-colors ${
                      selectedChatId === chat.id ? 'bg-blue-50' : ''
                    }`}
                  >
                  <div className="font-semibold text-gray-800">{getChatDisplayName(chat)}</div>
                    <div className="text-sm text-gray-500 mt-1">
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

        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center gap-3">
            {user.photoURL && (
              <img
                src={user.photoURL}
                alt={currentUserDisplayName || 'User'}
                className="w-10 h-10 rounded-full"
              />
            )}
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-gray-800 truncate">
                {currentUserDisplayName || 'Пользователь'}
              </div>
              <div className="text-sm text-gray-500 truncate">{user.email}</div>
            </div>
          </div>
          <Link
            to="/profile"
            className="mt-3 block text-sm text-blue-600 hover:text-blue-700"
          >
            Профиль
          </Link>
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
