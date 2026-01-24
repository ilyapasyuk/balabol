import type { User } from 'firebase/auth';
import { Suspense, useState } from 'react';
import {
  ArrowRightOnRectangleIcon,
  ChatBubbleLeftRightIcon,
  PlusIcon,
  UserCircleIcon,
  UserGroupIcon,
  UserPlusIcon,
} from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import { useFriends } from '../hooks/useFriends';
import { useUserProfiles } from '../hooks/useUserProfiles';
import type { Chat } from '../types';
import AddFriendModal from './AddFriendModal';
import CreateChatModal from './CreateChatModal';
import FriendsList from './FriendsList';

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
  const chatParticipantIds = chats.flatMap((chat) => chat.participants || []);
  const { profiles, loading: profilesLoading } = useUserProfiles([
    ...friends.map((friend) => friend.uid),
    ...chatParticipantIds,
  ]);

  const getChatDisplayName = (chat: Chat) => {
    if (chat.type === 'private') {
      const otherParticipantId = chat.participants.find((id) => id !== user.uid);
      if (otherParticipantId) {
        const friendProfile = profiles[otherParticipantId];
        if (profilesLoading && !friendProfile) {
          return 'Загрузка';
        }
        return friendProfile?.displayName || friendProfile?.email || otherParticipantId;
      }
      return 'Приватный чат';
    }
    return chat.name || 'Групповой чат';
  };

  const getInitials = (value: string | null | undefined) => {
    if (!value) return '?';
    return value.trim().slice(0, 1).toUpperCase();
  };

  const renderAvatar = (chat: Chat) => {
    if (chat.type === 'private') {
      if (profilesLoading) {
        return <div className="w-10 h-10 shrink-0 rounded-full bg-gray-200 animate-pulse" />;
      }
      const otherParticipantId = chat.participants.find((id) => id !== user.uid);
      const profile = otherParticipantId ? profiles[otherParticipantId] : undefined;
      const label = profile?.displayName || profile?.email || otherParticipantId || 'Пользователь';
      if (profile?.photoURL) {
        return (
          <div className="w-10 h-10 shrink-0">
            <img
              src={profile.photoURL}
              alt={label}
              className="w-10 h-10 rounded-full object-cover"
            />
          </div>
        );
      }
      return (
        <div className="w-10 h-10 shrink-0 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-semibold">
          {getInitials(label)}
        </div>
      );
    }

    const participantIds = chat.participants.filter((id) => id !== user.uid);
    const topIds = participantIds.slice(0, 4);
    const labels = topIds.map((id) => {
      const profile = profiles[id];
      return profile?.displayName || profile?.email || id;
    });

    if (topIds.length === 0) {
      return (
        <div className="w-10 h-10 shrink-0 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center font-semibold">
          {getInitials(chat.name || 'Г')}
        </div>
      );
    }

    return (
      <div className="w-10 h-10 shrink-0 grid grid-cols-2 grid-rows-2 gap-0.5">
        {topIds.map((id, index) => {
          const profile = profiles[id];
          const label = labels[index] || 'Участник';
          if (profile?.photoURL) {
            return (
              <img
                key={id}
                src={profile.photoURL}
                alt={label}
                className="w-full h-full rounded-sm object-cover"
              />
            );
          }
          return (
            <div
              key={id}
              className="w-full h-full rounded-sm bg-gray-100 text-gray-700 flex items-center justify-center font-semibold text-[10px]"
            >
              {getInitials(label)}
            </div>
          );
        })}
      </div>
    );
  };

  const ChatsSkeleton = () => (
    <div className="px-4 py-3 space-y-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={`chat-skeleton-${index}`}
          className="flex items-center gap-3 rounded-xl bg-gray-50/80 px-3 py-3 shadow-sm"
        >
          <div className="w-10 h-10 shrink-0 rounded-full bg-gray-200 animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-40 max-w-full rounded-full bg-gray-200 animate-pulse" />
            <div className="h-2.5 w-24 max-w-[70%] rounded-full bg-gray-100 animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <>
      <div className="w-full md:w-80 bg-white border-r border-gray-200 flex flex-col h-full">
        <div className="px-4 pb-4 pt-[calc(1rem+env(safe-area-inset-top))] md:pt-4 border-b border-gray-200 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-800">Balabol</h1>
          <button
            type="button"
            onClick={onSignOut}
            className="text-gray-600 hover:text-gray-800 text-sm flex items-center gap-2"
          >
            <ArrowRightOnRectangleIcon className="w-4 h-4" />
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
            <span className="flex items-center justify-center gap-2">
              <ChatBubbleLeftRightIcon className="w-4 h-4" />
              Чаты
            </span>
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
            <span className="flex items-center justify-center gap-2">
              <UserGroupIcon className="w-4 h-4" />
              Друзья
            </span>
          </button>
        </div>

        <div className="p-4 border-b border-gray-200">
          {activeTab === 'chats' ? (
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center justify-center gap-2"
            >
              <PlusIcon className="w-5 h-5" />
              Создать групповой чат
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsAddFriendModalOpen(true)}
              className="w-full px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center justify-center gap-2"
            >
              <UserPlusIcon className="w-5 h-5" />
              Добавить друга
            </button>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto">
          {activeTab === 'chats' ? (
            <Suspense fallback={<ChatsSkeleton />}>
              {loading || profilesLoading ? (
                <ChatsSkeleton />
              ) : chats.length === 0 ? (
                <div className="p-4 text-center text-gray-500">
                  Нет чатов. Создайте новый чат.
                </div>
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
                      <div className="flex items-center gap-3">
                        {renderAvatar(chat)}
                        <div className="min-w-0">
                          <div className="font-semibold text-gray-800 truncate">
                            {getChatDisplayName(chat)}
                          </div>
                          <div className="text-sm text-gray-500 mt-1">
                            {chat.type === 'group'
                              ? `${chat.participants.length} участников`
                              : 'Приватный чат'}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </Suspense>
          ) : (
            <FriendsList user={user} onSelectChat={onSelectChat} />
          )}
        </div>

        <div className="mt-auto px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t border-gray-200">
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
            className="mt-3 block text-sm text-blue-600 hover:text-blue-700 flex items-center gap-2"
          >
            <UserCircleIcon className="w-4 h-4" />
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
