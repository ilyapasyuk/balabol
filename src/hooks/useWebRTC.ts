import { push, ref } from 'firebase/database'
import { useCallback, useRef, useState } from 'react'
import { database } from '../config/firebase'

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
}

export function useWebRTC() {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  const [isCallActive, setIsCallActive] = useState(false)

  const peerConnectionRef = useRef<RTCPeerConnection | null>(null)
  const iceParamsRef = useRef<{ chatId: string; userId: string; toUserId: string } | null>(null)

  const createPeerConnection = useCallback(() => {
    if (peerConnectionRef.current) return peerConnectionRef.current

    const pc = new RTCPeerConnection(ICE_SERVERS)

    pc.ontrack = event => {
      if (event.streams[0]) {
        setRemoteStream(event.streams[0])
      }
    }

    pc.onicecandidate = event => {
      if (event.candidate && iceParamsRef.current) {
        const { chatId, userId, toUserId } = iceParamsRef.current
        push(ref(database, `calls/${chatId}`), {
          type: 'ice-candidate',
          from: userId,
          to: toUserId,
          data: event.candidate.toJSON(),
          timestamp: Date.now(),
        })
      }
    }

    peerConnectionRef.current = pc
    return pc
  }, [])

  const startCall = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
    setLocalStream(stream)
    setIsCallActive(true)

    const pc = createPeerConnection()
    stream.getTracks().forEach(track => pc.addTrack(track, stream))
  }, [createPeerConnection])

  const createOffer = useCallback(async () => {
    const pc = peerConnectionRef.current
    if (!pc) throw new Error('PeerConnection не создан')

    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)
    return offer
  }, [])

  const createAnswer = useCallback(
    async (offer: RTCSessionDescriptionInit) => {
      const pc = createPeerConnection()

      if (localStream) {
        const existingTracks = pc.getSenders().map(s => s.track).filter(Boolean)
        localStream.getTracks().forEach(track => {
          if (!existingTracks.includes(track)) {
            pc.addTrack(track, localStream)
          }
        })
      }

      await pc.setRemoteDescription(offer)
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      return answer
    },
    [createPeerConnection, localStream],
  )

  const setRemoteDescription = useCallback(async (description: RTCSessionDescriptionInit) => {
    const pc = peerConnectionRef.current
    if (!pc) return
    await pc.setRemoteDescription(description)
  }, [])

  const addIceCandidate = useCallback(async (candidate: RTCIceCandidateInit) => {
    const pc = peerConnectionRef.current
    if (!pc) return
    try {
      await pc.addIceCandidate(new RTCIceCandidate(candidate))
    } catch (e) {
      // Игнорируем ошибки
    }
  }, [])

  const sendIceCandidate = useCallback((chatId: string, userId: string, toUserId: string) => {
    iceParamsRef.current = { chatId, userId, toUserId }
  }, [])

  const endCall = useCallback(() => {
    localStream?.getTracks().forEach(track => track.stop())
    peerConnectionRef.current?.close()

    setLocalStream(null)
    setRemoteStream(null)
    setIsCallActive(false)
    peerConnectionRef.current = null
    iceParamsRef.current = null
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
