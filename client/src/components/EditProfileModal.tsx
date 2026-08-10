import { useState } from 'react';
import { profileApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { User } from '../types';

interface EditProfileModalProps {
  user: User;
  onClose: () => void;
  onSaved: (updated: User) => void;
}

export default function EditProfileModal({ user, onClose, onSaved }: EditProfileModalProps) {
  const { setUser } = useAuth();
  const [name, setName] = useState(user.name || '');
  const [bio, setBio] = useState(user.bio || '');
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [banner, setBanner] = useState(user.banner || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await profileApi.update({
        name: name.trim(),
        bio: bio.trim(),
        avatar: avatar.trim(),
        banner: banner.trim(),
      });
      setUser(res.user);
      onSaved(res.user);
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Edit Profile</h2>
          <button className="btn-icon" onClick={onClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSave}>
          <div className="modal-body">
            {error && <div className="auth-error">{error}</div>}
            <div className="form-group">
              <label>Name</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={50} placeholder="Your name" />
            </div>
            <div className="form-group">
              <label>Bio</label>
              <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={200} placeholder="Tell us about yourself..." rows={3} />
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'right' }}>{bio.length}/200</span>
            </div>
            <div className="form-group">
              <label>Avatar URL</label>
              <input type="url" value={avatar} onChange={(e) => setAvatar(e.target.value)} placeholder="https://example.com/avatar.jpg" />
            </div>
            <div className="form-group">
              <label>Banner URL</label>
              <input type="url" value={banner} onChange={(e) => setBanner(e.target.value)} placeholder="https://example.com/banner.jpg" />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving || !name.trim()}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
