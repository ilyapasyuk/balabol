import type { User } from 'firebase/auth';
import { useState } from 'react';
import { PlusIcon, UserPlusIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useFriends } from '../hooks/useFriends';
import { useUserProfiles } from '../hooks/useUserProfiles';
import LoadingSpinner from './LoadingSpinner';

interface AddParticipantsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  chatId: string;
  existingParticipants: string[];
  onAddParticipants: (participantIds: string[]) => Promise<void>;
}

export default function AddParticipantsModal({
  isOpen,
  onClose,
  currentUser,
  existingParticipants,
  onAddParticipants,
}: AddParticipantsModalProps) {
  const { friends, loading } = useFriends(currentUser.uid);
  const { profiles } = useUserProfiles(friends.map((friend) => friend.uid));
  const [selectedFriends, setSelectedFriends] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Фильтруем друзей, которые еще не в чате
  const availableFriends = friends.filter((friend) => !existingParticipants.includes(friend.uid));

  const handleToggleFriend = (friendId: string) => {
    const newSelected = new Set(selectedFriends);
    if (newSelected.has(friendId)) {
      newSelected.delete(friendId);
    } else {
      newSelected.add(friendId);
    }
    setSelectedFriends(newSelected);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFriends.size === 0) return;

    setAdding(true);
    setError(null);

    try {
      await onAddParticipants(Array.from(selectedFriends));
      setSelectedFriends(new Set());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка добавления участников');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg p-6 max-w-md w-full max-h-[80vh] flex flex-col">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <UserPlusIcon className="w-5 h-5" />
          Добавить участников
        </h2>

        {loading ? (
          <div className="flex justify-center p-4">
            <LoadingSpinner />
          </div>
        ) : availableFriends.length === 0 ? (
          <div className="p-4 text-center text-gray-500">Все ваши друзья уже в этом чате</div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto mb-4">
              <div className="space-y-2">
                {availableFriends.map((friend) => {
                  const friendProfile = profiles[friend.uid];
                  const displayName =
                    friendProfile?.displayName || friendProfile?.email || friend.uid;
                  const email = friendProfile?.email || null;
                  const avatarLetter = displayName?.[0]?.toUpperCase() || '?';

                  return (
                  <label
                    key={friend.id}
                    className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedFriends.has(friend.uid)}
                      onChange={() => handleToggleFriend(friend.uid)}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                    />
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
                  </label>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>
            )}

            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors flex items-center gap-2"
                disabled={adding}
              >
                <XMarkIcon className="w-4 h-4" />
                Отмена
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={adding || selectedFriends.size === 0}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                <PlusIcon className="w-4 h-4" />
                {adding ? 'Добавление...' : `Добавить (${selectedFriends.size})`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
