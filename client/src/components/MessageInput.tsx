import { useState, useRef, useCallback, type FormEvent, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useChat } from '../context/ChatContext';
import FileUploadButton from './FileUploadButton';
import AudioRecorder from './AudioRecorder';
import SlashAutocomplete from './SlashAutocomplete';
import GifPicker from './GifPicker';
import { uploadApi } from '../services/api';
import { parseCommand, type SlashCommand } from '../utils/SlashCommands';
import type { UploadedFile } from '../types';

export default function MessageInput() {
  const { t } = useTranslation();
  const [content, setContent] = useState('');
  const [uploading, setUploading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<UploadedFile[]>([]);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [gifSearchTerm, setGifSearchTerm] = useState('');
  const [pendingCommand, setPendingCommand] = useState<{ type: string; data: any } | null>(null);
  const { sendMessage, currentChannel, startTyping, stopTyping, createPoll } = useChat();
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();

    // Check for slash commands
    const { command, args } = parseCommand(content);
    if (command) {
      const result = command.execute(args);

      if (result.type === 'gif') {
        setGifSearchTerm(result.data.search || '');
        setShowGifPicker(true);
        return;
      }

      if (result.type === 'poll') {
        await createPoll(result.data.question, result.data.options);
        setContent('');
        stopTyping();
        if (inputRef.current) inputRef.current.style.height = 'auto';
        return;
      }

      if (result.type === 'code') {
        // Show code input mode
        setPendingCommand({ type: 'code', data: result.data });
        setContent('');
        stopTyping();
        inputRef.current?.focus();
        return;
      }

      if (result.type === 'remind') {
        const remindAt = new Date(Date.now() + result.data.delay);
        const msg = `⏰ Reminder set for ${result.data.message} (in ${result.data.minutes} min at ${remindAt.toLocaleTimeString()})`;

        // Schedule the reminder
        setTimeout(() => {
          if (currentChannel) {
            sendMessage(`⏰ **Reminder:** ${result.data.message}`, undefined);
          }
        }, result.data.delay);

        // Send confirmation
        await sendMessage(msg, undefined);
        setContent('');
        stopTyping();
        if (inputRef.current) inputRef.current.style.height = 'auto';
        return;
      }

      // Default text command (/help etc)
      if (result.type === 'text') {
        await sendMessage(result.content, undefined);
        setContent('');
        stopTyping();
        if (inputRef.current) inputRef.current.style.height = 'auto';
        return;
      }
    }

    if ((!content.trim() && pendingFiles.length === 0) || !currentChannel) return;
    try {
      const messageContent = content.trim();
      const files = pendingFiles.length > 0 ? [...pendingFiles] : undefined;
      setContent('');
      setPendingFiles([]);
      stopTyping();
      if (inputRef.current) inputRef.current.style.height = 'auto';
      await sendMessage(messageContent, files);
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      // Don't submit if autocomplete is shown and enter pressed
      if (content.startsWith('/') && !e.shiftKey) {
        const count = content === '/' ? 5 : content.split('/').length;
        // Let it submit normally - the handleSubmit will parse the command
      }
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleChange = (value: string) => {
    setContent(value);

    // If we're in code mode with pending command
    if (pendingCommand?.type === 'code') {
      return;
    }

    if (value.trim()) {
      if (value.startsWith('/')) {
        stopTyping();
      } else {
        startTyping();
      }
    } else {
      stopTyping();
    }
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = Math.min(inputRef.current.scrollHeight, 150) + 'px';
    }
  };



  const handleAutocompleteSelect = (cmd: SlashCommand) => {
    setContent(`${cmd.command} `);
    inputRef.current?.focus();
  };

  const handleGifSelect = async (url: string) => {
    setShowGifPicker(false);
    if (currentChannel) {
      // Upload gif URL as a message with the gif link
      const msg = gifSearchTerm ? `🎬 GIF: ${gifSearchTerm}\n${url}` : `🎬 GIF\n${url}`;
      await sendMessage(msg, undefined);
    }
  };

  const handleUploadComplete = async (file: UploadedFile) => {
    setUploading(false);
    setPendingFiles((prev) => [...prev, file]);
  };

  const handleAudioComplete = async (blob: Blob) => {
    setRecording(false);
    setUploading(true);
    try {
      const file = new File([blob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
      const result = await uploadApi.upload(file);
      setPendingFiles((prev) => [...prev, result]);
    } catch (error) {
      console.error('Failed to upload audio:', error);
    } finally {
      setUploading(false);
    }
  };

  const removePendingFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  };

  // Handle paste (images from clipboard)
  const handlePaste = useCallback(async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (!file) continue;
        setUploading(true);
        try {
          const result = await uploadApi.upload(file);
          setPendingFiles((prev) => [...prev, result]);
        } catch (err) {
          console.error('Paste upload failed:', err);
        } finally {
          setUploading(false);
        }
      }
    }
  }, []);

  // Handle drag & drop
  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const result = await uploadApi.upload(file);
      setPendingFiles((prev) => [...prev, result]);
    } catch (err) {
      console.error('Drop upload failed:', err);
    } finally {
      setUploading(false);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  if (!currentChannel) return null;

  if (recording) {
    return (
      <div className="message-input recording-active">
        <AudioRecorder
          onRecordingComplete={handleAudioComplete}
          onCancel={() => setRecording(false)}
        />
      </div>
    );
  }

  if (pendingCommand?.type === 'code') {
    return (
      <div className="message-input">
        <div className="code-input-banner">
          <span className="code-input-lang">{pendingCommand.data.language}</span>
          <span className="code-input-hint">Writing code... press Enter to send, Esc to cancel</span>
          <button className="code-input-cancel" onClick={() => { setPendingCommand(null); inputRef.current?.focus(); }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div className="message-input-wrapper">
          <textarea
            ref={inputRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                const codeContent = `\`\`\`${pendingCommand.data.language}\n${content}\n\`\`\``;
                sendMessage(codeContent, undefined);
                setContent('');
                setPendingCommand(null);
                if (inputRef.current) inputRef.current.style.height = 'auto';
              }
              if (e.key === 'Escape') {
                setPendingCommand(null);
              }
            }}
            placeholder={`Write code in ${pendingCommand.data.language}...`}
            rows={4}
            className="message-input-field code-input-field"
            autoFocus
          />
          <button
            type="submit"
            className="btn-send"
            disabled={!content.trim()}
            onClick={() => {
              const codeContent = `\`\`\`${pendingCommand.data.language}\n${content}\n\`\`\``;
              sendMessage(codeContent, undefined);
              setContent('');
              setPendingCommand(null);
              if (inputRef.current) inputRef.current.style.height = 'auto';
            }}
            title={t('chat.sendCode')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="message-input">
      {showGifPicker && (
        <GifPicker
          searchTerm={gifSearchTerm}
          onSelect={handleGifSelect}
          onClose={() => setShowGifPicker(false)}
        />
      )}
      {pendingFiles.length > 0 && (
        <div className="pending-files">
          {pendingFiles.map((f, i) => (
            <div key={i} className="pending-file">
              {f.type === 'image' ? (
                <img src={f.url} alt={f.originalName} className="pending-file-thumb" />
              ) : (
                <div className="pending-file-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  </svg>
                </div>
              )}
              <div className="pending-file-info">
                <span className="pending-file-name">{f.originalName}</span>
                <span className="pending-file-size">{formatFileSize(f.size)}</span>
              </div>
              <button className="pending-file-remove" onClick={() => removePendingFile(i)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
          ))}
        </div>
      )}
      {content.startsWith('/') && (
        <SlashAutocomplete text={content} onSelect={handleAutocompleteSelect} />
      )}
      <div className="message-input-wrapper" onDrop={handleDrop} onDragOver={handleDragOver}>
        <FileUploadButton
          onUploadStart={() => setUploading(true)}
          onUploadComplete={handleUploadComplete}
          onUploadError={(err) => console.error(err)}
        />
        <button
          className="btn-upload"
          onClick={() => setRecording(true)}            title={t('chat.recordVoice')}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          </svg>
        </button>
        <textarea
          ref={inputRef}
          value={content}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={t('chat.typeForCommands', { channel: currentChannel.isDM ? '' : '# ' + currentChannel.name })}
          rows={1}
          className="message-input-field"
        />
        <button
          type="submit"
          className="btn-send"
          disabled={!content.trim() && pendingFiles.length === 0}
          onClick={() => handleSubmit()}            title={t('chat.sendMessage')}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        </button>
      </div>
    </div>
  );
}
