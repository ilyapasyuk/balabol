import { useState } from 'react';
import type { User } from 'firebase/auth';
import { useFriends } from '../hooks/useFriends';

interface AddFriendModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
}

export default function AddFriendModal({
  isOpen,
  onClose,
  currentUser,
}: AddFriendModalProps) {
  const { addFriend } = useFriends(currentUser.uid);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      await addFriend(email.trim(), {
        uid: currentUser.uid,
        email: currentUser.email,
        displayName: currentUser.displayName,
        photoURL: currentUser.photoURL,
      });
      setSuccess(true);
      setEmail('');
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка добавления друга');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg p-4 md:p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg md:text-xl font-semibold mb-4">Добавить друга</h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="friend-email" className="block text-sm font-medium text-gray-700 mb-2">
              Email друга
            </label>
            <input
              id="friend-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm md:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="friend@example.com"
              required
              disabled={loading}
            />
            <p className="mt-1 text-xs text-gray-500">
              Пользователь должен быть зарегистрирован в системе
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-lg text-sm">
              Друг успешно добавлен!
            </div>
          )}

          <div className="flex flex-col-reverse md:flex-row gap-2 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors text-sm md:text-base touch-manipulation"
              disabled={loading}
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 text-sm md:text-base touch-manipulation"
            >
              {loading ? 'Добавление...' : 'Добавить'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

