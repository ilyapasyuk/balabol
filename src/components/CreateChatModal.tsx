import type { User } from 'firebase/auth'
import { useState } from 'react'
import { useChats } from '../hooks/useChats'

interface CreateChatModalProps {
  isOpen: boolean
  onClose: () => void
  currentUser: User
}

export default function CreateChatModal({ isOpen, onClose, currentUser }: CreateChatModalProps) {
  const { createGroupChat } = useChats(currentUser.uid)
  const [chatName, setChatName] = useState('')
  const [participantEmails, setParticipantEmails] = useState('')
  const [loading, setLoading] = useState(false)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatName.trim()) return

    setLoading(true)
    try {
      // В реальном приложении здесь нужно получить userId по email
      // Для примера используем пустой массив
      await createGroupChat(chatName.trim(), currentUser.uid, [])
      setChatName('')
      setParticipantEmails('')
      onClose()
    } catch (error) {
      console.error('Ошибка создания чата:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg p-4 md:p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg md:text-xl font-semibold mb-4">Создать групповой чат</h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label
              htmlFor="chat-name"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Название чата
            </label>
            <input
              id="chat-name"
              type="text"
              value={chatName}
              onChange={e => setChatName(e.target.value)}
              className="w-full px-3 py-2 text-sm md:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Введите название"
              required
            />
          </div>
          <div className="mb-4">
            <label
              htmlFor="participant-emails"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Участники (email через запятую)
            </label>
            <input
              id="participant-emails"
              type="text"
              value={participantEmails}
              onChange={e => setParticipantEmails(e.target.value)}
              className="w-full px-3 py-2 text-sm md:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="user1@example.com, user2@example.com"
            />
          </div>
          <div className="flex flex-col-reverse md:flex-row gap-2 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors text-sm md:text-base touch-manipulation"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 text-sm md:text-base touch-manipulation"
            >
              {loading ? 'Создание...' : 'Создать'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
