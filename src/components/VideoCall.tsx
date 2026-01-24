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
  const [status, setStatus] = useState('Ожидание...')
  const processedRef = useRef<Set<string>>(new Set())

  const otherId = participants.find(id => id !== userId)

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream])

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream
      setStatus('Подключено')
    }
  }, [remoteStream])

  useEffect(() => {
    if (!otherId) return

    const callsRef = ref(database, `calls/${chatId}`)

    const unsubscribe = onValue(callsRef, async snapshot => {
      const data = snapshot.val()
      if (!data) return

      const offers = Object.values(data) as CallOffer[]
      const forMe = offers.filter(o => o.to === userId)

      for (const offer of forMe) {
        const key = `${offer.type}-${offer.from}-${offer.timestamp}`
        if (processedRef.current.has(key)) continue
        processedRef.current.add(key)

        try {
          if (offer.type === 'offer' && !isCallActive && offer.from === otherId) {
            setStatus('Входящий звонок...')
            setIsInitiator(false)
            
            await startCall()
            sendIceCandidate(chatId, userId, otherId)
            
            const answer = await createAnswer(offer.data as RTCSessionDescriptionInit)
            
            await push(callsRef, {
              type: 'answer',
              from: userId,
              to: offer.from,
              data: answer,
              timestamp: Date.now(),
            })
            
            setStatus('Подключение...')
          } else if (offer.type === 'answer' && isInitiator && isCallActive && offer.from === otherId) {
            setStatus('Устанавливаем соединение...')
            await setRemoteDescription(offer.data as RTCSessionDescriptionInit)
          } else if (offer.type === 'ice-candidate' && offer.from === otherId) {
            await addIceCandidate(offer.data as RTCIceCandidateInit)
          }
        } catch (error) {
          console.error('Ошибка:', error)
          setStatus('Ошибка')
        }
      }
    })

    return () => {
      off(callsRef, 'value', unsubscribe as unknown as ReturnType<typeof onValue>)
    }
  }, [chatId, userId, otherId, isCallActive, isInitiator, startCall, createAnswer, addIceCandidate, setRemoteDescription, sendIceCandidate])

  const handleStart = async () => {
    if (!otherId) return

    setIsInitiator(true)
    setStatus('Запуск камеры...')
    
    await startCall()
    sendIceCandidate(chatId, userId, otherId)
    
    const offer = await createOffer()
    
    await push(ref(database, `calls/${chatId}`), {
      type: 'offer',
      from: userId,
      to: otherId,
      data: offer,
      timestamp: Date.now(),
    })
    
    setStatus('Вызываем...')
  }

  const handleEnd = async () => {
    endCall()
    processedRef.current.clear()
    try {
      await remove(ref(database, `calls/${chatId}`))
    } catch (e) {
      // Игнорируем ошибки
    }
    onClose()
  }

  useEffect(() => {
    return () => {
      endCall()
      processedRef.current.clear()
    }
  }, [endCall])

  return (
    <div className="fixed inset-0 bg-black bg-opacity-95 z-50 flex items-center justify-center">
      <div className="relative w-full h-full max-w-6xl max-h-[90vh] flex flex-col p-2 md:p-4">
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-10">
          <div className="bg-black bg-opacity-60 text-white px-4 py-2 rounded-full text-sm">
            {status}
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-4 mt-12">
          <div className="relative bg-gray-900 rounded-lg overflow-hidden order-2 md:order-1">
            {localStream ? (
              <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
            ) : (
              <div className="flex items-center justify-center h-full text-white text-sm md:text-base">
                {isCallActive ? 'Загрузка камеры...' : 'Камера не запущена'}
              </div>
            )}
            <div className="absolute bottom-2 md:bottom-4 left-2 md:left-4 text-white bg-black bg-opacity-50 px-2 md:px-3 py-1 rounded text-xs md:text-sm">
              Вы
            </div>
          </div>

          <div className="relative bg-gray-900 rounded-lg overflow-hidden order-1 md:order-2">
            {remoteStream ? (
              <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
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

        <div className="flex justify-center gap-2 md:gap-4 p-2 md:p-4">
          {!isCallActive && (
            <button
              onClick={handleStart}
              className="px-4 md:px-6 py-2 md:py-3 bg-green-500 text-white rounded-full hover:bg-green-600 transition-colors text-sm md:text-base touch-manipulation flex items-center gap-2"
              type="button"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
            onClick={handleEnd}
            className="px-4 md:px-6 py-2 md:py-3 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors text-sm md:text-base touch-manipulation flex items-center gap-2"
            type="button"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
