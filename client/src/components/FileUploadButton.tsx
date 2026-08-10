import { useRef, useState } from 'react';
import { uploadApi } from '../services/api';
import type { UploadedFile } from '../types';

interface Props {
  onUploadStart?: () => void;
  onUploadComplete: (file: UploadedFile) => void;
  onUploadError?: (error: string) => void;
}

export default function FileUploadButton({ onUploadStart, onUploadComplete, onUploadError }: Props) {
  const [uploading, setUploading] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (file: File) => {
    if (file.size > 50 * 1024 * 1024) {
      onUploadError?.('File too large (max 50MB)');
      return;
    }
    setUploading(true);
    onUploadStart?.();
    try {
      const result = await uploadApi.upload(file);
      onUploadComplete(result);
      setShowMenu(false);
    } catch (error: any) {
      onUploadError?.(error.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleUpload(file);
    e.target.value = '';
  };

  return (
    <>
      <div className="upload-menu-trigger">
        <button
          className="btn-upload"
          onClick={() => setShowMenu(!showMenu)}
          disabled={uploading}
          title="Attach file"
        >
          {uploading ? (
            <span className="spinner" />
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
            </svg>
          )}
        </button>

        {showMenu && (
          <>
            <div className="dropdown-backdrop" onClick={() => setShowMenu(false)} />
            <div className="upload-menu">
              <button onClick={() => { imageInputRef.current?.click(); setShowMenu(false); }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" /></svg>
                Image
              </button>
              <button onClick={() => { audioInputRef.current?.click(); setShowMenu(false); }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" /></svg>
                Audio
              </button>
              <button onClick={() => { fileInputRef.current?.click(); setShowMenu(false); }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
                Document
              </button>
            </div>
          </>
        )}
      </div>

      <input ref={imageInputRef} type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
      <input ref={audioInputRef} type="file" accept="audio/*" onChange={handleFileChange} style={{ display: 'none' }} />
      <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.rar" onChange={handleFileChange} style={{ display: 'none' }} />
    </>
  );
}
