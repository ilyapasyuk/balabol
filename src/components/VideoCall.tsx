import { off, onValue, push, ref, remove } from 'firebase/database'
import { useEffect, useRef, useState } from 'react'
import { database } from '../config/firebase'
import { useWebRTC } from '../hooks/useWebRTC'
import type { CallOffer } from '../types'

interface VideoCallProps {
  chatId: string
  userId: string
  participants: string[]
  onClose: () => void
}

export default function VideoCall({ chatId, userId, participants, onClose }: VideoCallProps) {
  const {
    localStream,
    remoteStream,
    isCallActive,
    startCall,
    endCall,
    createOffer,
    createAnswer,
    addIceCandidate,
    setRemoteDescription,
    sendIceCandidate,
  } = useWebRTC()

  const localVideoRef = useRef<HTMLVideoElement>(null)
  const remoteVideoRef = useRef<HTMLVideoElement>(null)
  const [isInitiator, setIsInitiator] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<string>('Ожидание...')
  const processedOffersRef = useRef<Set<string>>(new Set())

  const otherParticipantId = participants.find(id => id !== userId)

  // Устанавливаем локальное видео
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream])

  // Устанавливаем удалённое видео
  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream
      setConnectionStatus('Подключено')
    }
  }, [remoteStream])

  // Слушаем сигналы от Firebase
  useEffect(() => {
    if (!otherParticipantId) return

    const callsRef = ref(database, `calls/${chatId}`)

    const unsubscribe = onValue(callsRef, async snapshot => {
      const data = snapshot.val()
      if (!data) return

      const offers = Object.values(data) as CallOffer[]
      const offersForMe = offers.filter(offer => offer.to === userId)

      for (const offer of offersForMe) {
        const offerKey = `${offer.type}-${offer.from}-${offer.timestamp}`
        if (processedOffersRef.current.has(offerKey)) continue
        processedOffersRef.current.add(offerKey)

        try {
          if (offer.type === 'offer' && !isCallActive && offer.from === otherParticipantId) {
            console.log('Получен offer, отвечаем...')
            setConnectionStatus('Входящий звонок...')
            setIsInitiator(false)

            await startCall()
            setConnectionStatus('Подключение...')

            await new Promise(resolve => setTimeout(resolve, 100))

            const answer = await createAnswer(offer.data as RTCSessionDescriptionInit)
            console.log('Answer создан:', answer.type)

            await push(callsRef, {
              type: 'answer',
              from: userId,
              to: offer.from,
              data: answer,
              timestamp: Date.now(),
            })

            sendIceCandidate?.(chatId, userId, otherParticipantId)
          } else if (
            offer.type === 'answer' &&
            isInitiator &&
            isCallActive &&
            offer.from === otherParticipantId
          ) {
            console.log('Получен answer')
            setConnectionStatus('Устанавливаем соединение...')
            await setRemoteDescription(offer.data as RTCSessionDescriptionInit)
          } else if (offer.type === 'ice-candidate' && offer.from === otherParticipantId) {
            await addIceCandidate(offer.data as RTCIceCandidateInit)
          }
        } catch (error) {
          console.error('Ошибка обработки сигнала:', error)
          setConnectionStatus('Ошибка соединения')
        }
      }
    })

    return () => {
      off(callsRef, 'value', unsubscribe as unknown as ReturnType<typeof onValue>)
    }
  }, [
    chatId,
    userId,
    otherParticipantId,
    isCallActive,
    isInitiator,
    startCall,
    createAnswer,
    addIceCandidate,
    setRemoteDescription,
    sendIceCandidate,
  ])

  const handleStartCall = async () => {
    if (!otherParticipantId) {
      console.error('Не найден другой участник')
      return
    }

    try {
      setIsInitiator(true)
      setConnectionStatus('Запуск камеры...')

      await startCall()
      setConnectionStatus('Вызываем...')

      const offer = await createOffer()
      console.log('Offer создан:', offer.type)

      const callsRef = ref(database, `calls/${chatId}`)
      await push(callsRef, {
        type: 'offer',
        from: userId,
        to: otherParticipantId,
        data: offer,
        timestamp: Date.now(),
      })

      sendIceCandidate?.(chatId, userId, otherParticipantId)
    } catch (error) {
      console.error('Ошибка начала звонка:', error)
      setConnectionStatus('Ошибка')
    }
  }

  const handleEndCall = async () => {
    endCall()
    processedOffersRef.current.clear()

    // Очищаем данные звонка в Firebase
    try {
      const callsRef = ref(database, `calls/${chatId}`)
      await remove(callsRef)
    } catch (e) {
      console.error('Ошибка очистки звонка:', e)
    }

    onClose()
  }

  useEffect(() => {
    return () => {
      endCall()
      processedOffersRef.current.clear()
    }
  }, [endCall])

  return (
    <div className="fixed inset-0 bg-black bg-opacity-95 z-50 flex items-center justify-center">
      <div className="relative w-full h-full max-w-6xl max-h-[90vh] flex flex-col p-2 md:p-4">
        {/* Статус соединения */}
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-10">
          <div className="bg-black bg-opacity-60 text-white px-4 py-2 rounded-full text-sm">
            {connectionStatus}
          </div>
        </div>

        {/* Видео контейнер */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-4 mt-12">
          {/* Локальное видео */}
          <div className="relative bg-gray-900 rounded-lg overflow-hidden order-2 md:order-1">
            {localStream ? (
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex items-center justify-center h-full text-white text-sm md:text-base">
                {isCallActive ? 'Загрузка камеры...' : 'Камера не запущена'}
              </div>
            )}
            <div className="absolute bottom-2 md:bottom-4 left-2 md:left-4 text-white bg-black bg-opacity-50 px-2 md:px-3 py-1 rounded text-xs md:text-sm">
              Вы
            </div>
          </div>

          {/* Удалённое видео */}
          <div className="relative bg-gray-900 rounded-lg overflow-hidden order-1 md:order-2">
            {remoteStream ? (
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex items-center justify-center h-full text-white text-sm md:text-base">
                Ожидание подключения собеседника...
              </div>
            )}
            <div className="absolute bottom-2 md:bottom-4 left-2 md:left-4 text-white bg-black bg-opacity-50 px-2 md:px-3 py-1 rounded text-xs md:text-sm">
              Собеседник
            </div>
          </div>
        </div>

        {/* Кнопки управления */}
        <div className="flex justify-center gap-2 md:gap-4 p-2 md:p-4">
          {!isCallActive && (
            <button
              onClick={handleStartCall}
              className="px-4 md:px-6 py-2 md:py-3 bg-green-500 text-white rounded-full hover:bg-green-600 transition-colors text-sm md:text-base touch-manipulation flex items-center gap-2"
              type="button"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <title>Позвонить</title>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                />
              </svg>
              Позвонить
            </button>
          )}
          <button
            onClick={handleEndCall}
            className="px-4 md:px-6 py-2 md:py-3 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors text-sm md:text-base touch-manipulation flex items-center gap-2"
            type="button"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <title>Завершить</title>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M16 8l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M5 3a2 2 0 00-2 2v1c0 8.284 6.716 15 15 15h1a2 2 0 002-2v-3.28a1 1 0 00-.684-.948l-4.493-1.498a1 1 0 00-1.21.502l-1.13 2.257a11.042 11.042 0 01-5.516-5.517l2.257-1.128a1 1 0 00.502-1.21L9.228 3.683A1 1 0 008.279 3H5z"
              />
            </svg>
            {isCallActive ? 'Завершить' : 'Закрыть'}
          </button>
        </div>
      </div>
    </div>
  )
}
