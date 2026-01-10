import type { User } from 'firebase/auth';
import { useState } from 'react';
import { useFriends } from '../hooks/useFriends';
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
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg p-4 md:p-6 max-w-md w-full max-h-[85vh] md:max-h-[80vh] flex flex-col">
        <h2 className="text-lg md:text-xl font-semibold mb-4">Добавить участников</h2>

        {loading ? (
          <div className="flex justify-center p-4">
            <LoadingSpinner />
          </div>
        ) : availableFriends.length === 0 ? (
          <div className="p-4 text-center text-gray-500 text-sm md:text-base">
            Все ваши друзья уже в этом чате
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto mb-4">
              <div className="space-y-2">
                {availableFriends.map((friend) => (
                  <label
                    key={friend.id}
                    className="flex items-center gap-2 md:gap-3 p-2 md:p-3 hover:bg-gray-50 rounded-lg cursor-pointer touch-manipulation"
                  >
                    <input
                      type="checkbox"
                      checked={selectedFriends.has(friend.uid)}
                      onChange={() => handleToggleFriend(friend.uid)}
                      className="w-5 h-5 md:w-4 md:h-4 text-blue-600 rounded focus:ring-blue-500 flex-shrink-0"
                    />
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
                        <div className="text-xs md:text-sm text-gray-500 truncate">
                          {friend.email}
                        </div>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>
            )}

            <div className="flex flex-col-reverse md:flex-row gap-2 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors text-sm md:text-base touch-manipulation"
                disabled={adding}
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={adding || selectedFriends.size === 0}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 text-sm md:text-base touch-manipulation"
              >
                {adding ? 'Добавление...' : `Добавить (${selectedFriends.size})`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
