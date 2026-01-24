import { useMemo, useState } from 'react';
import { TrashIcon, UsersIcon, XMarkIcon } from '@heroicons/react/24/outline';
import type { UserProfile } from '../hooks/useUserProfiles';

interface ParticipantsModalProps {
  isOpen: boolean;
  onClose: () => void;
  participantIds: string[];
  currentUserId: string;
  profiles: Record<string, UserProfile>;
  onRemoveParticipant: (participantId: string) => Promise<void>;
}

export default function ParticipantsModal({
  isOpen,
  onClose,
  participantIds,
  currentUserId,
  profiles,
  onRemoveParticipant,
}: ParticipantsModalProps) {
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sortedParticipantIds = useMemo(() => {
    return [...participantIds].sort((a, b) => {
      if (a === currentUserId) return -1;
      if (b === currentUserId) return 1;
      return a.localeCompare(b);
    });
  }, [participantIds, currentUserId]);

  if (!isOpen) return null;

  const handleRemove = async (participantId: string) => {
    setRemovingId(participantId);
    setError(null);
    try {
      await onRemoveParticipant(participantId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка удаления участника');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-3">
      <div className="bg-white rounded-lg p-6 max-w-md w-full max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <UsersIcon className="w-5 h-5" />
            Участники
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 text-sm text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors flex items-center gap-2"
          >
            <XMarkIcon className="w-4 h-4" />
            Закрыть
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="space-y-2">
            {sortedParticipantIds.map((participantId) => {
              const profile = profiles[participantId];
              const displayName =
                profile?.displayName || profile?.email || participantId;
              const email = profile?.email || null;
              const avatarLetter = displayName?.[0]?.toUpperCase() || '?';
              const isCurrentUser = participantId === currentUserId;
              const canRemove = !isCurrentUser;

              return (
                <div
                  key={participantId}
                  className="flex items-center gap-3 p-3 border border-gray-100 rounded-lg"
                >
                  {profile?.photoURL ? (
                    <img
                      src={profile.photoURL}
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
                      {isCurrentUser && <span className="ml-2 text-xs text-gray-500">Вы</span>}
                    </div>
                    {email && displayName !== email && (
                      <div className="text-sm text-gray-500 truncate">{email}</div>
                    )}
                  </div>
                  {canRemove && (
                    <button
                      type="button"
                      onClick={() => handleRemove(participantId)}
                      disabled={removingId === participantId}
                      className="px-3 py-2 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50 flex items-center gap-2"
                    >
                      <TrashIcon className="w-4 h-4" />
                      {removingId === participantId ? 'Удаление...' : 'Удалить'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>
        )}
      </div>
    </div>
  );
}
