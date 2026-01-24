import { push, ref } from 'firebase/database'
import { useCallback, useRef, useState } from 'react'
import { database } from '../config/firebase'

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
}

export function useWebRTC() {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  const [isCallActive, setIsCallActive] = useState(false)

  const peerConnectionRef = useRef<RTCPeerConnection | null>(null)
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([])

  const createPeerConnection = useCallback(() => {
    if (peerConnectionRef.current) {
      return peerConnectionRef.current
    }

    const pc = new RTCPeerConnection(ICE_SERVERS)

    pc.ontrack = event => {
      console.log('Получен remote track:', event.track.kind)
      if (event.streams && event.streams[0]) {
        console.log('Устанавливаем remote stream')
        setRemoteStream(event.streams[0])
      }
    }

    pc.oniceconnectionstatechange = () => {
      console.log('ICE connection state:', pc.iceConnectionState)
    }

    pc.onconnectionstatechange = () => {
      console.log('Connection state:', pc.connectionState)
    }

    peerConnectionRef.current = pc
    return pc
  }, [])

  const startCall = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      })

      setLocalStream(stream)
      setIsCallActive(true)

      const pc = createPeerConnection()

      stream.getTracks().forEach(track => {
        console.log('Добавляем track:', track.kind)
        pc.addTrack(track, stream)
      })

      return stream
    } catch (error) {
      console.error('Ошибка получения медиа:', error)
      throw error
    }
  }, [createPeerConnection])

  const createOffer = useCallback(async () => {
    const pc = peerConnectionRef.current
    if (!pc) throw new Error('PeerConnection не создан')

    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)
    console.log('Offer создан и установлен как local description')

    return offer
  }, [])

  const createAnswer = useCallback(
    async (offer: RTCSessionDescriptionInit) => {
      const pc = createPeerConnection()

      await pc.setRemoteDescription(new RTCSessionDescription(offer))
      console.log('Remote description установлен (offer)')

      // Применяем накопленные ICE кандидаты
      for (const candidate of pendingCandidatesRef.current) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate))
        } catch (e) {
          console.error('Ошибка добавления pending ICE candidate:', e)
        }
      }
      pendingCandidatesRef.current = []

      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      console.log('Answer создан и установлен как local description')

      return answer
    },
    [createPeerConnection],
  )

  const setRemoteDescription = useCallback(async (description: RTCSessionDescriptionInit) => {
    const pc = peerConnectionRef.current
    if (!pc) {
      console.error('PeerConnection не создан')
      return
    }

    await pc.setRemoteDescription(new RTCSessionDescription(description))
    console.log('Remote description установлен (answer)')

    // Применяем накопленные ICE кандидаты
    for (const candidate of pendingCandidatesRef.current) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate))
      } catch (e) {
        console.error('Ошибка добавления pending ICE candidate:', e)
      }
    }
    pendingCandidatesRef.current = []
  }, [])

  const addIceCandidate = useCallback(async (candidate: RTCIceCandidateInit) => {
    const pc = peerConnectionRef.current
    if (!pc) {
      console.log('PeerConnection не готов, сохраняем ICE candidate')
      pendingCandidatesRef.current.push(candidate)
      return
    }

    if (!pc.remoteDescription) {
      console.log('Remote description не установлен, сохраняем ICE candidate')
      pendingCandidatesRef.current.push(candidate)
      return
    }

    try {
      await pc.addIceCandidate(new RTCIceCandidate(candidate))
      console.log('ICE candidate добавлен')
    } catch (error) {
      console.error('Ошибка добавления ICE candidate:', error)
    }
  }, [])

  const sendIceCandidate = useCallback((chatId: string, userId: string, toUserId: string) => {
    const pc = peerConnectionRef.current
    if (!pc) return

    pc.onicecandidate = event => {
      if (event.candidate) {
        console.log('Отправляем ICE candidate')
        const callsRef = ref(database, `calls/${chatId}`)
        push(callsRef, {
          type: 'ice-candidate',
          from: userId,
          to: toUserId,
          data: event.candidate.toJSON(),
          timestamp: Date.now(),
        })
      }
    }
  }, [])

  const endCall = useCallback(() => {
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop())
      setLocalStream(null)
    }

    if (peerConnectionRef.current) {
      peerConnectionRef.current.close()
      peerConnectionRef.current = null
    }

    setRemoteStream(null)
    setIsCallActive(false)
    pendingCandidatesRef.current = []
  }, [localStream])

  return {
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
  }
}
