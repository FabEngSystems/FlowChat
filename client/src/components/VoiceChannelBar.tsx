import { useVoice } from '../context/VoiceContext';

interface Props {
  channelId: string;
}

export default function VoiceChannelBar({ channelId }: Props) {
  const { isInVoice, isMuted, isScreenSharing, participants, joinVoice, leaveVoice, toggleMute, toggleScreenShare } = useVoice();

  return (
    <div className={`voice-bar ${isInVoice ? 'voice-bar-active' : ''}`}>
      {isInVoice ? (
        <>
          <div className="voice-bar-participants">
            <div className="voice-bar-indicator">
              <span className="voice-dot live" />
              <span className="voice-label">Voice Connected</span>
            </div>
            <div className="voice-participant-avatars">
              {participants.slice(0, 5).map((p, i) => (
                <div
                  key={p.userId}
                  className={`voice-mini-avatar ${p.speaking ? 'speaking' : ''} ${p.muted ? 'muted' : ''}`}
                  title={`${p.name}${p.muted ? ' (muted)' : ''}${p.screenSharing ? ' (sharing screen)' : ''}`}
                  style={{ zIndex: 5 - i }}
                >
                  {p.name.charAt(0).toUpperCase()}
                </div>
              ))}
              {participants.length > 5 && (
                <div className="voice-mini-avatar voice-more" title={`${participants.length - 5} more`}>
                  +{participants.length - 5}
                </div>
              )}
            </div>
          </div>
          <div className="voice-bar-actions">
            <button
              className={`voice-btn ${isMuted ? 'voice-btn-active' : ''}`}
              onClick={toggleMute}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="9" y1="9" x2="15" y2="15" />
                  <line x1="15" y1="9" x2="9" y2="15" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="23" />
                  <line x1="8" y1="23" x2="16" y2="23" />
                </svg>
              )}
            </button>
            <button
              className={`voice-btn ${isScreenSharing ? 'voice-btn-active' : ''}`}
              onClick={toggleScreenShare}
              title={isScreenSharing ? 'Stop sharing' : 'Share screen'}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <rect x="2" y="3" width="20" height="14" rx="2" />
                <line x1="8" y1="21" x2="16" y2="21" />
                <line x1="12" y1="17" x2="12" y2="21" />
              </svg>
            </button>
            <button
              className="voice-btn voice-btn-danger"
              onClick={leaveVoice}
              title="Leave voice channel"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </button>
          </div>
        </>
      ) : (
        <button
          className="voice-btn voice-btn-join"
          onClick={() => joinVoice(channelId)}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
          Join Voice
        </button>
      )}
    </div>
  );
}
