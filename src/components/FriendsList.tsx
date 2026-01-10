import type { User } from 'firebase/auth';
import { useFriends, type Friend } from '../hooks/useFriends';
import { useChats } from '../hooks/useChats';
import LoadingSpinner from './LoadingSpinner';

interface FriendsListProps {
  user: User;
  onSelectChat: (chatId: string) => void;
}

export default function FriendsList({ user, onSelectChat }: FriendsListProps) {
  const { friends, loading } = useFriends(user.uid);
  const { createPrivateChat } = useChats(user.uid);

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
      {friends.map((friend) => (
        <button
          type="button"
          key={friend.id}
          onClick={() => handleStartChat(friend)}
          className="w-full p-3 text-left hover:bg-gray-50 transition-colors flex items-center gap-2 md:gap-3 touch-manipulation"
        >
          {friend.photoURL ? (
            <img
              src={friend.photoURL}
              alt={friend.displayName || friend.email}
              className="w-10 h-10 rounded-full flex-shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-gray-600 text-sm font-semibold flex-shrink-0">
              {friend.displayName?.[0]?.toUpperCase() || friend.email[0]?.toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-gray-800 truncate text-sm md:text-base">
              {friend.displayName || friend.email}
            </div>
            {friend.displayName && (
              <div className="text-xs md:text-sm text-gray-500 truncate">{friend.email}</div>
            )}
          </div>
        </button>
      ))}
    </div>
  );
}

