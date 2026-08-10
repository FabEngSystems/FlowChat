import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import { getSocket } from '../services/socket';
import { WebRTCPeer, getLocalStream, getScreenStream } from '../utils/WebRTC';
import type { VoiceParticipant } from '../types';
import { useAuth } from './AuthContext';

interface VoiceContextType {
  isInVoice: boolean;
  isMuted: boolean;
  isScreenSharing: boolean;
  participants: VoiceParticipant[];
  currentVoiceChannel: string | null;
  joinVoice: (channelId: string) => Promise<void>;
  leaveVoice: () => void;
  toggleMute: () => void;
  toggleScreenShare: () => void;
}

const VoiceContext = createContext<VoiceContextType | undefined>(undefined);

export function VoiceProvider({ children }: { children: ReactNode }) {
  const [isInVoice, setIsInVoice] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [participants, setParticipants] = useState<VoiceParticipant[]>([]);
  const [currentVoiceChannel, setCurrentVoiceChannel] = useState<string | null>(null);
  const { user } = useAuth();

  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, WebRTCPeer>>(new Map());
  const audioElementsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const voiceChannelRef = useRef<string | null>(null);

  const createPeer = useCallback((targetUserId: string, targetSocketId: string, stream: MediaStream) => {
    const socket = getSocket();
    if (!socket) return null;

    const peer = new WebRTCPeer(targetUserId, {
      onTrack: (uid, remoteStream) => {
        const audio = new Audio();
        audio.srcObject = remoteStream;
        audio.autoplay = true;
        audioElementsRef.current.set(uid, audio);
      },
      onRemoveTrack: (uid) => {
        audioElementsRef.current.get(uid)?.remove();
        audioElementsRef.current.delete(uid);
      },
      onIceConnectionStateChange: (uid, state) => {
        if (state === 'disconnected' || state === 'failed') {
          setParticipants((prev) => prev.filter((p) => p.userId !== uid));
          peersRef.current.delete(uid);
          audioElementsRef.current.get(uid)?.remove();
          audioElementsRef.current.delete(uid);
        }
      },
    });

    peer.onIceCandidateCallback = (candidate) => {
      socket.emit('voice:ice-candidate', { to: targetSocketId, candidate });
    };

    peer.setLocalStream(stream);
    return peer;
  }, []);

  // Socket handlers are registered once and persist (no dependency on currentVoiceChannel)
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleRoomParticipants = async (data: { participants: { userId: string; socketId: string; name?: string }[] }) => {
      if (!localStreamRef.current) return;

      setParticipants((prev) => {
        const existing = new Set(prev.map((p) => p.userId));
        const newParticipants = data.participants
          .filter((p) => p.userId !== user?.id && !existing.has(p.userId))
          .map((p) => ({
            userId: p.userId,
            socketId: p.socketId,
            name: p.name || '',
            muted: false,
            speaking: false,
            screenSharing: false,
          }));
        return [...prev, ...newParticipants];
      });

      for (const p of data.participants) {
        if (p.userId === user?.id || peersRef.current.has(p.userId)) continue;
        const peer = createPeer(p.userId, p.socketId, localStreamRef.current);
        if (!peer) continue;
        const offer = await peer.createOffer();
        peersRef.current.set(p.userId, peer);
        socket.emit('voice:offer', { to: p.socketId, offer });
      }
    };

    const handleUserJoined = async (data: { userId: string; socketId: string; name?: string }) => {
      if (data.userId === user?.id || !localStreamRef.current) return;

      setParticipants((prev) => {
        if (prev.find((p) => p.userId === data.userId)) return prev;
        return [...prev, {
          userId: data.userId,
          socketId: data.socketId,
          name: data.name || '',
          muted: false,
          speaking: false,
          screenSharing: false,
        }];
      });

      const peer = createPeer(data.userId, data.socketId, localStreamRef.current);
      if (!peer) return;
      const offer = await peer.createOffer();
      peersRef.current.set(data.userId, peer);
      socket.emit('voice:offer', { to: data.socketId, offer });
    };

    const handleUserLeft = (data: { userId: string }) => {
      setParticipants((prev) => prev.filter((p) => p.userId !== data.userId));
      peersRef.current.get(data.userId)?.close();
      peersRef.current.delete(data.userId);
      audioElementsRef.current.get(data.userId)?.remove();
      audioElementsRef.current.delete(data.userId);
    };

    const handleOffer = async (data: { from: string; userId: string; offer: any }) => {
      if (!localStreamRef.current) return;

      setParticipants((prev) => {
        if (prev.find((p) => p.userId === data.userId)) return prev;
        return [...prev, { userId: data.userId, socketId: data.from, name: '', muted: false, speaking: false, screenSharing: false }];
      });

      const peer = createPeer(data.userId, data.from, localStreamRef.current);
      if (!peer) return;
      await peer.setRemoteDescription(data.offer);
      const answer = await peer.createAnswer();
      peersRef.current.set(data.userId, peer);
      socket.emit('voice:answer', { to: data.from, answer });
    };

    const handleAnswer = async (data: { userId: string; answer: any }) => {
      const peer = peersRef.current.get(data.userId);
      if (peer) await peer.setRemoteDescription(data.answer);
    };

    const handleIceCandidate = async (data: { userId: string; candidate: any }) => {
      const peer = peersRef.current.get(data.userId);
      if (peer) await peer.addIceCandidate(data.candidate);
    };

    const handleUserMuted = (data: { userId: string; muted: boolean }) => {
      setParticipants((prev) => prev.map((p) => (p.userId === data.userId ? { ...p, muted: data.muted } : p)));
    };

    const handleScreenShare = (data: { userId: string; sharing: boolean }) => {
      setParticipants((prev) => prev.map((p) => (p.userId === data.userId ? { ...p, screenSharing: data.sharing } : p)));
    };

    socket.on('voice:room-participants', handleRoomParticipants);
    socket.on('voice:user-joined', handleUserJoined);
    socket.on('voice:user-left', handleUserLeft);
    socket.on('voice:offer', handleOffer);
    socket.on('voice:answer', handleAnswer);
    socket.on('voice:ice-candidate', handleIceCandidate);
    socket.on('voice:user-muted', handleUserMuted);
    socket.on('voice:screen-share', handleScreenShare);

    return () => {
      socket.off('voice:room-participants', handleRoomParticipants);
      socket.off('voice:user-joined', handleUserJoined);
      socket.off('voice:user-left', handleUserLeft);
      socket.off('voice:offer', handleOffer);
      socket.off('voice:answer', handleAnswer);
      socket.off('voice:ice-candidate', handleIceCandidate);
      socket.off('voice:user-muted', handleUserMuted);
      socket.off('voice:screen-share', handleScreenShare);
    };
  }, [user?.id, createPeer]); // No dependency on currentVoiceChannel — handlers always registered

  const joinVoice = useCallback(async (channelId: string) => {
    try {
      const stream = await getLocalStream();
      localStreamRef.current = stream;

      const socket = getSocket();
      if (!socket) return;

      stream.getAudioTracks().forEach((t) => (t.enabled = !isMuted));

      voiceChannelRef.current = channelId;
      setCurrentVoiceChannel(channelId);
      setIsInVoice(true);

      setParticipants([{
        userId: user?.id || '',
        socketId: socket.id || '',
        name: user?.name || 'You',
        muted: false,
        speaking: false,
        screenSharing: false,
      }]);

      // Emit AFTER setting state (handlers are already registered)
      socket.emit('voice:join', { channelId, name: user?.name || 'Unknown' });
    } catch (err) {
      console.error('Failed to join voice:', err);
      alert('Microphone access denied. Please allow microphone permissions.');
    }
  }, [user?.id, user?.name, isMuted]);

  const leaveVoice = useCallback(() => {
    const socket = getSocket();
    if (socket && voiceChannelRef.current) {
      socket.emit('voice:leave', { channelId: voiceChannelRef.current });
    }

    peersRef.current.forEach((peer) => peer.close());
    peersRef.current.clear();
    audioElementsRef.current.forEach((audio) => audio.remove());
    audioElementsRef.current.clear();

    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;

    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;

    voiceChannelRef.current = null;
    setParticipants([]);
    setCurrentVoiceChannel(null);
    setIsInVoice(false);
    setIsMuted(false);
    setIsScreenSharing(false);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const newMuted = !prev;
      localStreamRef.current?.getAudioTracks().forEach((t) => (t.enabled = !newMuted));
      if (voiceChannelRef.current) {
        getSocket()?.emit('voice:mute', { channelId: voiceChannelRef.current, muted: newMuted });
      }
      setParticipants((p) => p.map((pp) =>
        pp.userId === user?.id ? { ...pp, muted: newMuted } : pp
      ));
      return newMuted;
    });
  }, [user?.id]);

  const toggleScreenShare = useCallback(async () => {
    if (isScreenSharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setIsScreenSharing(false);
      if (voiceChannelRef.current) {
        getSocket()?.emit('voice:screen-share', { channelId: voiceChannelRef.current, sharing: false });
      }
    } else {
      try {
        const screenStream = await getScreenStream();
        screenStreamRef.current = screenStream;

        const videoTrack = screenStream.getVideoTracks()[0];
        peersRef.current.forEach((peer) => {
          peer.replaceVideoTrack(videoTrack);
        });

        setIsScreenSharing(true);
        if (voiceChannelRef.current) {
          getSocket()?.emit('voice:screen-share', { channelId: voiceChannelRef.current, sharing: true });
        }

        screenStream.getVideoTracks()[0].onended = () => {
          setIsScreenSharing(false);
          if (voiceChannelRef.current) {
            getSocket()?.emit('voice:screen-share', { channelId: voiceChannelRef.current, sharing: false });
          }
        };
      } catch (err) {
        console.error('Screen share failed:', err);
      }
    }
  }, [isScreenSharing]);

  return (
    <VoiceContext.Provider value={{
      isInVoice, isMuted, isScreenSharing, participants, currentVoiceChannel,
      joinVoice, leaveVoice, toggleMute, toggleScreenShare,
    }}>
      {children}
    </VoiceContext.Provider>
  );
}

export function useVoice() {
  const context = useContext(VoiceContext);
  if (!context) throw new Error('useVoice must be used within VoiceProvider');
  return context;
}
