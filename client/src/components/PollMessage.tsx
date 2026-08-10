import { useState } from 'react';
import { pollApi } from '../services/api';
import type { Poll } from '../types';

interface Props {
  poll: Poll;
  userId: string;
}

export default function PollMessage({ poll, userId }: Props) {
  const [localPoll, setLocalPoll] = useState(poll);
  const [voting, setVoting] = useState(false);

  const totalVotes = localPoll.options.reduce((sum, opt) => sum + opt.votes.length, 0);
  const hasVoted = localPoll.options.some((opt) => opt.votes.includes(userId));

  const handleVote = async (index: number) => {
    if (hasVoted || voting || localPoll.isClosed) return;
    setVoting(true);
    try {
      const updated = await pollApi.vote(localPoll._id, index);
      setLocalPoll(updated);
    } catch (err) {
      console.error('Vote failed:', err);
    } finally {
      setVoting(false);
    }
  };

  return (
    <div className={`poll-message ${localPoll.isClosed ? 'poll-closed' : ''}`}>
      <div className="poll-header">
        <span className="poll-icon">📊</span>
        <span className="poll-question">{localPoll.question}</span>
      </div>
      <div className="poll-options">
        {localPoll.options.map((opt, i) => {
          const pct = totalVotes > 0 ? Math.round((opt.votes.length / totalVotes) * 100) : 0;
          const selected = opt.votes.includes(userId);
          return (
            <button
              key={i}
              className={`poll-option ${selected ? 'poll-option-selected' : ''} ${localPoll.isClosed || hasVoted ? 'poll-option-disabled' : ''}`}
              onClick={() => handleVote(i)}
              disabled={localPoll.isClosed || hasVoted || voting}
            >
              <div className="poll-option-bar" style={{ width: `${pct}%` }} />
              <span className="poll-option-text">{opt.text}</span>
              <span className="poll-option-votes">{opt.votes.length} vote{opt.votes.length !== 1 ? 's' : ''}</span>
            </button>
          );
        })}
      </div>
      <div className="poll-footer">
        <span className="poll-total">{totalVotes} vote{totalVotes !== 1 ? 's' : ''}</span>
        {localPoll.isClosed && <span className="poll-closed-badge">Closed</span>}
        {hasVoted && !localPoll.isClosed && <span className="poll-voted-badge">Voted</span>}
      </div>
    </div>
  );
}
