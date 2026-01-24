import type { User } from 'firebase/auth';
import { ChatBubbleLeftRightIcon } from '@heroicons/react/24/outline';
import { useFriends, type Friend } from '../hooks/useFriends';
import { useChats } from '../hooks/useChats';
import LoadingSpinner from './LoadingSpinner';
import { useUserProfiles } from '../hooks/useUserProfiles';

interface FriendsListProps {
  user: User;
  onSelectChat: (chatId: string) => void;
}

export default function FriendsList({ user, onSelectChat }: FriendsListProps) {
  const { friends, loading } = useFriends(user.uid);
  const { createPrivateChat } = useChats(user.uid);
  const { profiles } = useUserProfiles(friends.map((friend) => friend.uid));

  const handleStartChat = async (friend: Friend) => {
    try {
      const chatId = await createPrivateChat(user.uid, friend.uid);
      onSelectChat(chatId);
    } catch (error) {
      console.error('Ошибка создания чата:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-4">
        <LoadingSpinner />
      </div>
    );
  }

  if (friends.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500 text-sm">
        Нет друзей. Добавьте друга по email.
      </div>
    );
  }

  return (
    <div className="divide-y divide-gray-200">
      {friends.map((friend) => {
        const friendProfile = profiles[friend.uid];
        const displayName =
          friendProfile?.displayName || friendProfile?.email || friend.uid;
        const email = friendProfile?.email || null;
        const avatarLetter = displayName?.[0]?.toUpperCase() || '?';

        return (
        <button
          type="button"
          key={friend.id}
          onClick={() => handleStartChat(friend)}
          className="w-full p-3 text-left hover:bg-gray-50 transition-colors flex items-center gap-3"
        >
          {friendProfile?.photoURL ? (
            <img
              src={friendProfile.photoURL}
              alt={displayName}
              className="w-10 h-10 rounded-full"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-gray-600 text-sm font-semibold">
              {avatarLetter}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-gray-800 truncate">
              {displayName}
            </div>
            {email && displayName !== email && (
              <div className="text-sm text-gray-500 truncate">{email}</div>
            )}
          </div>
          <ChatBubbleLeftRightIcon className="w-4 h-4 text-gray-400" />
        </button>
        );
      })}
    </div>
  );
}

