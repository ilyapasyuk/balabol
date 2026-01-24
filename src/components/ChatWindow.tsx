import type { User } from 'firebase/auth'
import { useEffect, useRef, useState } from 'react'
import { useFriends } from '../hooks/useFriends'
import type { Chat, Message } from '../types'
import AddParticipantsModal from './AddParticipantsModal'

interface ChatWindowProps {
  chat: Chat | undefined
  messages: Message[]
  onSendMessage: (text: string) => void
  onStartVideoCall: () => void
  currentUser: User
  onAddParticipants: (chatId: string, participantIds: string[]) => Promise<void>
  onBack?: () => void
}

export default function ChatWindow({
  chat,
  messages,
  onSendMessage,
  onStartVideoCall,
  currentUser,
  onAddParticipants,
  onBack,
}: ChatWindowProps) {
  const [inputText, setInputText] = useState('')
  const [isAddParticipantsModalOpen, setIsAddParticipantsModalOpen] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const { friends } = useFriends(currentUser.uid)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (inputText.trim()) {
      onSendMessage(inputText)
      setInputText('')
    }
  }

  const getChatDisplayName = (chat: Chat) => {
    if (chat.type === 'private') {
      const otherParticipantId = chat.participants.find(id => id !== currentUser.uid)
      if (otherParticipantId) {
        const friend = friends.find(f => f.uid === otherParticipantId)
        return friend?.displayName || friend?.email || otherParticipantId
      }
      return 'Приватный чат'
    }
    return chat.name || 'Групповой чат'
  }

  if (!chat) return null

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <div className="bg-white border-b border-gray-200 p-3 md:p-4 sticky top-0 z-10 md:static shadow-sm md:shadow-none">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {onBack && (
              <button
                onClick={onBack}
                className="md:hidden text-gray-600 hover:text-gray-800 text-xl font-bold mr-2 flex-shrink-0 touch-manipulation"
                type="button"
              >
                ←
              </button>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="text-base md:text-lg font-semibold text-gray-800 truncate">
                {getChatDisplayName(chat)}
              </h2>
              {chat.type === 'group' && (
                <p className="text-xs md:text-sm text-gray-500">
                  {chat.participants.length} участников
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-1 md:gap-2 flex-shrink-0">
            {chat.type === 'group' && (
              <button
                onClick={() => setIsAddParticipantsModalOpen(true)}
                className="px-2 md:px-4 py-1.5 md:py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm touch-manipulation"
                type="button"
              >
                <span className="hidden md:inline">+ Добавить</span>
                <span className="md:hidden">+</span>
              </button>
            )}
            <button
              onClick={onStartVideoCall}
              className="px-2 md:px-4 py-1.5 md:py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm touch-manipulation"
              type="button"
            >
              <span className="hidden md:inline">Видеозвонок</span>
              <span className="md:hidden">📹</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 md:p-4 space-y-3 md:space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-8 text-sm md:text-base">
            Нет сообщений. Начните общение!
          </div>
        ) : (
          messages.map(message => (
            <div
              key={message.id}
              className="flex flex-col max-w-[85%] md:max-w-[70%]"
            >
              <div className="text-xs text-gray-500 mb-1">{message.userName}</div>
              <div className="bg-white rounded-lg p-2 md:p-3 shadow-sm border border-gray-200">
                <p className="text-gray-800 text-sm md:text-base break-words">{message.text}</p>
              </div>
              <div className="text-xs text-gray-400 mt-1">
                {new Date(message.timestamp).toLocaleTimeString('ru-RU', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border-t border-gray-200 p-2 md:p-4"
      >
        <div className="flex gap-2">
          <input
            type="text"
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            placeholder="Введите сообщение..."
            className="flex-1 px-3 md:px-4 py-2 md:py-2 text-sm md:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="px-4 md:px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm md:text-base touch-manipulation"
          >
            Отправить
          </button>
        </div>
      </form>

      {chat.type === 'group' && (
        <AddParticipantsModal
          isOpen={isAddParticipantsModalOpen}
          onClose={() => setIsAddParticipantsModalOpen(false)}
          currentUser={currentUser}
          chatId={chat.id}
          existingParticipants={chat.participants}
          onAddParticipants={async participantIds => {
            await onAddParticipants(chat.id, participantIds)
          }}
        />
      )}
    </div>
  )
}
