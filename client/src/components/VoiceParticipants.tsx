import { useVoice } from '../context/VoiceContext';

export default function VoiceParticipants() {
  const { participants, isInVoice } = useVoice();

  if (!isInVoice || participants.length <= 1) return null;

  return (
    <div className="voice-participants">
      <div className="voice-participants-header">
        <span className="voice-participants-dot" />
        <span>In Voice — {participants.length}</span>
      </div>
      <div className="voice-participants-list">
        {participants.map((p) => (
          <div key={p.userId} className={`voice-participant ${p.speaking ? 'speaking' : ''}`}>
            <div className="voice-participant-avatar">
              {p.name.charAt(0).toUpperCase()}
              {p.speaking && <span className="voice-speaking-ring" />}
            </div>
            <div className="voice-participant-info">
              <span className="voice-participant-name">{p.name}</span>
              <span className="voice-participant-status">
                {p.muted ? 'Muted' : p.speaking ? 'Speaking' : 'Connected'}
              </span>
            </div>
            {p.muted && (
              <svg className="voice-muted-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" strokeWidth="2">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            )}
            {p.screenSharing && (
              <svg className="voice-screen-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2">
                <rect x="2" y="3" width="20" height="14" rx="2" />
                <line x1="8" y1="21" x2="16" y2="21" />
              </svg>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
