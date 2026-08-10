import { useState, type FormEvent } from 'react';
import { useChat } from '../context/ChatContext';
import { useTranslation } from 'react-i18next';

interface Props {
  onClose: () => void;
}

export default function CreateChannelModal({ onClose }: Props) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { createChannel, selectChannel } = useChat();
  const { t } = useTranslation();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsLoading(true);
    try {
      const channel = await createChannel(name.trim(), description.trim());
      selectChannel(channel);
      onClose();
    } catch (error) {
      console.error('Failed to create channel:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('channel.create')}</h2>
          <button className="btn-icon" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label htmlFor="ch-name">{t('channel.channelName')}</label>
              <input id="ch-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('channel.namePlaceholder')} required autoFocus />
            </div>
            <div className="form-group">
              <label htmlFor="ch-desc">{t('channel.description')}</label>
              <input id="ch-desc" type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('channel.descPlaceholder')} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>{t('channel.cancel')}</button>
            <button type="submit" className="btn btn-primary" disabled={isLoading || !name.trim()}>
              {isLoading ? t('channel.creating') : t('channel.createBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
