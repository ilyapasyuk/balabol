import { off, onValue, push, ref } from 'firebase/database'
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
  const callRef = useRef<ReturnType<typeof onValue> | null>(null)
  const processedOffersRef = useRef<Set<string>>(new Set())

  // Refs для использования в callback (избегаем stale closures)
  const isInitiatorRef = useRef(false)
  const isCallActiveRef = useRef(false)
  const isProcessingRef = useRef(false)

  // Синхронизируем refs с состоянием
  useEffect(() => {
    isInitiatorRef.current = isInitiator
  }, [isInitiator])

  useEffect(() => {
    isCallActiveRef.current = isCallActive
  }, [isCallActive])

  // Определяем ID другого участника
  const otherParticipantId = participants.find(id => id !== userId)

  useEffect(() => {
    if (localVideoRef.current) {
      if (localStream) {
        localVideoRef.current.srcObject = localStream
        localVideoRef.current.play().catch(error => {
          console.error('Ошибка воспроизведения локального видео:', error)
        })
      } else {
        localVideoRef.current.srcObject = null
      }
    }
  }, [localStream])

  useEffect(() => {
    if (remoteVideoRef.current) {
      if (remoteStream) {
        console.log(
          'Устанавливаем remoteStream в video элемент:',
          remoteStream.getTracks().length,
          'треков',
        )
        const currentSrc = remoteVideoRef.current.srcObject
        if (currentSrc !== remoteStream) {
          remoteVideoRef.current.srcObject = remoteStream
          remoteVideoRef.current
            .play()
            .then(() => {
              console.log('Удаленное видео воспроизводится')
            })
            .catch(error => {
              console.error('Ошибка воспроизведения удаленного видео:', error)
            })
        }
      } else {
        if (remoteVideoRef.current.srcObject) {
          remoteVideoRef.current.srcObject = null
        }
      }
    }
  }, [remoteStream])

  useEffect(() => {
    if (!otherParticipantId) return

    const callsRef = ref(database, `calls/${chatId}`)
    callRef.current = onValue(callsRef, async snapshot => {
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
            setIsInitiator(false)

            // Сначала получаем локальный поток и добавляем треки
            await startCall()
            console.log('Локальный поток получен для ответа')

            // Небольшая задержка для стабилизации
            await new Promise(resolve => setTimeout(resolve, 100))

            // Теперь создаем answer (треки уже добавлены)
            const answer = await createAnswer(offer.data as RTCSessionDescriptionInit)
            console.log('Answer создан:', answer.type)

            await push(callsRef, {
              type: 'answer',
              from: userId,
              to: offer.from,
              data: answer,
              timestamp: Date.now(),
            })
            console.log('Answer отправлен')

            // Настраиваем отправку ICE кандидатов для ответчика
            sendIceCandidate?.(chatId, userId, otherParticipantId)
          } else if (
            offer.type === 'answer' &&
            isInitiator &&
            isCallActive &&
            offer.from === otherParticipantId
          ) {
            console.log('Получен answer, устанавливаем remote description')
            await setRemoteDescription(offer.data as RTCSessionDescriptionInit)
            console.log('Remote description установлен')
          } else if (offer.type === 'ice-candidate' && offer.from === otherParticipantId) {
            console.log('Получен ICE candidate')
            await addIceCandidate(offer.data as RTCIceCandidateInit)
          }
        } catch (error) {
          console.error('Ошибка обработки сигнала:', error, offer)
        }
      }
    })

    return () => {
      if (callRef.current) {
        off(callsRef, 'value', callRef.current)
      }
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
      console.log('Начинаем звонок...')
      await startCall()
      console.log('Локальный поток получен')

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
      console.log('Offer отправлен')

      // Настраиваем отправку ICE кандидатов
      sendIceCandidate?.(chatId, userId, otherParticipantId)
    } catch (error) {
      console.error('Ошибка начала звонка:', error)
    }
  }

  const handleEndCall = () => {
    endCall()
    processedOffersRef.current.clear()
    onClose()
  }

  // Очистка при размонтировании
  useEffect(() => {
    return () => {
      endCall()
      processedOffersRef.current.clear()
    }
  }, [endCall])

  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center">
      <div className="relative w-full h-full max-w-6xl max-h-[90vh] flex flex-col p-2 md:p-4">
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-4">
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
              Вы {localStream ? '✓' : ''}
            </div>
          </div>
          <div className="relative bg-gray-900 rounded-lg overflow-hidden order-1 md:order-2">
            {remoteStream ? (
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
                muted={false}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-white text-sm md:text-base">
                Ожидание подключения...
              </div>
            )}
            <div className="absolute bottom-2 md:bottom-4 left-2 md:left-4 text-white bg-black bg-opacity-50 px-2 md:px-3 py-1 rounded text-xs md:text-sm">
              Собеседник
            </div>
          </div>
        </div>

        <div className="flex justify-center gap-2 md:gap-4 p-2 md:p-4">
          {!isCallActive ? (
            <button
              onClick={handleStartCall}
              className="px-4 md:px-6 py-2 md:py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm md:text-base touch-manipulation"
              type="button"
            >
              Начать звонок
            </button>
          ) : null}
          <button
            onClick={handleEndCall}
            className="px-4 md:px-6 py-2 md:py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-sm md:text-base touch-manipulation"
            type="button"
          >
            Завершить
          </button>
        </div>
      </div>
    </div>
  )
}
