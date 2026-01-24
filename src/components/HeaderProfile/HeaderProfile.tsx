import type { User } from 'firebase/auth';
import { ArrowRightOnRectangleIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';

interface HeaderProfileProps {
  user: User;
  currentUserDisplayName: string;
  onSignOut: () => void;
}

export default function HeaderProfile({
  user,
  currentUserDisplayName,
  onSignOut,
}: HeaderProfileProps) {
  return (
    <div className="px-4 pb-4 pt-[calc(1rem+env(safe-area-inset-top))] md:pt-4 border-b border-gray-200 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <Link to="/profile" className="shrink-0" aria-label="Профиль">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={currentUserDisplayName || 'User'}
              className="w-10 h-10 rounded-full"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 text-sm font-semibold">
              {currentUserDisplayName?.[0]?.toUpperCase() || '?'}
            </div>
          )}
        </Link>
        <div className="min-w-0">
          <div className="font-semibold text-gray-800 truncate">
            {currentUserDisplayName || 'Пользователь'}
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={onSignOut}
        className="text-gray-600 hover:text-gray-800 text-sm flex items-center gap-2 shrink-0"
      >
        <ArrowRightOnRectangleIcon className="w-4 h-4" />
        Выйти
      </button>
    </div>
  );
}
