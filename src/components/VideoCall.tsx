import type { User } from 'firebase/auth'
import { off, onValue, push, ref, remove, set } from 'firebase/database'
import { useCallback, useEffect, useRef, useState } from 'react'
import { database } from '../config/firebase'

interface VideoCallProps {
  chatId: string
  currentUser: User
  onClose: () => void
}

const servers: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
}

const pcConstraints: RTCOfferOptions = {
  offerToReceiveAudio: true,
  offerToReceiveVideo: true,
}

export function VideoCall({ chatId, currentUser, onClose }: VideoCallProps) {
  const [isCallActive, setIsCallActive] = useState(false)
  const [sendMessage, setSendMessage] = useState('')
  const [receiveMessage, setReceiveMessage] = useState('')
  const [isConnected, setIsConnected] = useState(false)

  const localVideoRef = useRef<HTMLVideoElement>(null)
  const remoteVideoRef = useRef<HTMLVideoElement>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null)
  const sendChannelRef = useRef<RTCDataChannel | null>(null)
  const receiveChannelRef = useRef<RTCDataChannel | null>(null)
  const isInitiatorRef = useRef(false)
  const processedCandidatesRef = useRef<Set<string>>(new Set())
  const offerProcessedRef = useRef(false)

  const signalingRefs = useRef({
    offerRef: ref(database, `calls/${chatId}/signaling/${currentUser.uid}/offer`),
    answerRef: ref(database, `calls/${chatId}/signaling/${currentUser.uid}/answer`),
    iceCandidatesRef: ref(database, `calls/${chatId}/signaling/${currentUser.uid}/ice-candidates`),
  })

  const cleanup = useCallback(() => {
    if (sendChannelRef.current) {
      sendChannelRef.current.close()
      sendChannelRef.current = null
    }
    if (receiveChannelRef.current) {
      receiveChannelRef.current.close()
      receiveChannelRef.current = null
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close()
      peerConnectionRef.current = null
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        track.stop()
      })
      localStreamRef.current = null
    }
    remove(ref(database, `calls/${chatId}/signaling/${currentUser.uid}`)).catch(console.error)
    offerProcessedRef.current = false
    processedCandidatesRef.current.clear()
  }, [chatId, currentUser.uid])

  const startCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true })
      localStreamRef.current = stream

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream
      }

      setIsCallActive(true)
      isInitiatorRef.current = true

      createPeerConnection()
      createDataChannel()

      if (peerConnectionRef.current && localStreamRef.current) {
        const stream = localStreamRef.current
        localStreamRef.current.getTracks().forEach(track => {
          if (peerConnectionRef.current && stream) {
            peerConnectionRef.current.addTrack(track, stream)
          }
        })

        const offer = await peerConnectionRef.current.createOffer(pcConstraints)
        await peerConnectionRef.current.setLocalDescription(offer)
        await set(signalingRefs.current.offerRef, offer)
      }
    } catch (error) {
      console.error('Ошибка при старте звонка:', error)
    }
  }

  const createPeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection(servers)

    pc.onicecandidate = event => {
      if (event.candidate) {
        push(signalingRefs.current.iceCandidatesRef, event.candidate.toJSON()).catch(error => {
          console.error('Ошибка отправки ICE candidate:', error)
        })
      }
    }

    pc.ontrack = event => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0]
      }
    }

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setIsConnected(true)
      } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        setIsConnected(false)
      }
    }

    peerConnectionRef.current = pc
  }, [])

  const createDataChannel = () => {
    if (!peerConnectionRef.current) return

    try {
      const channel = peerConnectionRef.current.createDataChannel('sendDataChannel', {
        ordered: true,
      })
      sendChannelRef.current = channel

      channel.onopen = () => {
        setIsConnected(true)
      }

      channel.onclose = () => {
        setIsConnected(false)
      }

      channel.onerror = error => {
        console.error('Ошибка data channel:', error)
      }

      peerConnectionRef.current.ondatachannel = event => {
        const channel = event.channel
        receiveChannelRef.current = channel

        channel.onmessage = event => {
          setReceiveMessage(event.data)
        }

        channel.onopen = () => {
          setIsConnected(true)
        }

        channel.onclose = () => {
          setIsConnected(false)
        }
      }
    } catch (error) {
      console.error('Ошибка при создании data channel:', error)
    }
  }

  const hangup = () => {
    cleanup()
    setIsCallActive(false)
    setIsConnected(false)
    onClose()
  }

  const sendMessageHandler = () => {
    if (
      sendChannelRef.current &&
      sendChannelRef.current.readyState === 'open' &&
      sendMessage.trim()
    ) {
      sendChannelRef.current.send(sendMessage)
      setSendMessage('')
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-90 flex flex-col">
      <div className="flex-1 flex items-center justify-center gap-4 p-4">
        <div className="relative w-full max-w-md">
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="w-full rounded-lg shadow-2xl bg-gray-900"
            aria-label="Ваше видео"
          />
          <div className="absolute top-2 left-2 bg-black bg-opacity-50 text-white px-2 py-1 rounded text-sm">
            Вы
          </div>
        </div>

        <div className="relative w-full max-w-md">
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full rounded-lg shadow-2xl bg-gray-900"
            aria-label="Видео участника"
          />
          <div className="absolute top-2 left-2 bg-black bg-opacity-50 text-white px-2 py-1 rounded text-sm">
            Участник
          </div>
        </div>
      </div>

      <div className="bg-gray-900 bg-opacity-80 p-4">
        <div className="max-w-4xl mx-auto flex flex-col gap-4">
          {!isCallActive ? (
            <div className="flex gap-2 justify-center">
              <button
                type="button"
                onClick={startCall}
                className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
              >
                Начать звонок
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium transition-colors"
              >
                Закрыть
              </button>
            </div>
          ) : (
            <>
              <div className="flex gap-2 justify-center">
                <button
                  type="button"
                  onClick={hangup}
                  className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
                >
                  Завершить звонок
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={sendMessage}
                  onChange={e => setSendMessage(e.target.value)}
                  onKeyPress={e => {
                    if (e.key === 'Enter') {
                      sendMessageHandler()
                    }
                  }}
                  placeholder="Введите сообщение..."
                  className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 focus:outline-none focus:border-blue-500"
                  disabled={!isConnected}
                />
                <button
                  type="button"
                  onClick={sendMessageHandler}
                  disabled={!isConnected || !sendMessage.trim()}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
                >
                  Отправить
                </button>
              </div>

              {receiveMessage && (
                <div className="px-4 py-2 bg-gray-800 text-white rounded-lg">
                  <div className="text-sm text-gray-400 mb-1">Получено:</div>
                  <div>{receiveMessage}</div>
                </div>
              )}

              <div className="text-center text-sm text-gray-400">
                Статус: {isConnected ? 'Подключено' : 'Подключение...'}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
