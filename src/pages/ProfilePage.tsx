import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { updateProfile } from 'firebase/auth';
import { auth } from '../config/firebase';
import { useAuth } from '../hooks/useAuth';
import { useUserInfo } from '../hooks/useUserInfo';
import { useUsers } from '../hooks/useUsers';
import { ArrowLeftIcon, CheckIcon, EnvelopeIcon, UserCircleIcon } from '@heroicons/react/24/outline';

export default function ProfilePage() {
  const { user } = useAuth();
  const { userInfo } = useUserInfo(user?.uid || null);
  const { updateUserDisplayName } = useUsers();
  const [displayName, setDisplayName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const initialName = userInfo?.displayName ?? user?.displayName ?? '';
    setDisplayName(initialName);
  }, [userInfo?.displayName, user?.displayName]);

  if (!user) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    const trimmedName = displayName.trim();
    const nextName = trimmedName.length > 0 ? trimmedName : null;

    try {
      await updateUserDisplayName(user.uid, nextName);
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: nextName });
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка обновления имени');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-semibold text-gray-800 flex items-center gap-2">
            <UserCircleIcon className="w-6 h-6" />
            Профиль
          </h1>
          <Link
            to="/"
            className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-2"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            Назад к чатам
          </Link>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center gap-4 mb-6">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Пользователь'}
                className="w-14 h-14 rounded-full"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-gray-200" />
            )}
            <div>
              <div className="text-sm text-gray-500 flex items-center gap-2">
                <EnvelopeIcon className="w-4 h-4" />
                Email
              </div>
              <div className="font-medium text-gray-800">{user.email}</div>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label htmlFor="display-name" className="block text-sm font-medium text-gray-700 mb-2">
                Имя
              </label>
              <input
                id="display-name"
                type="text"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Введите имя"
                disabled={saving}
              />
              <p className="mt-1 text-xs text-gray-500">
                Имя будет видно друзьям и в чатах
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                {error}
              </div>
            )}

            {success && (
              <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-lg text-sm">
                Имя обновлено
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                <CheckIcon className="w-4 h-4" />
                {saving ? 'Сохранение...' : 'Сохранить'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
