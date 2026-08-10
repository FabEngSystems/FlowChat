import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Configure multer storage
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (_req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedImage = /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/i;
  const allowedAudio = /\.(mp3|wav|ogg|aac|m4a|webm)$/i;
  const allowedVideo = /\.(mp4|webm|avi|mov|mkv)$/i;
  const allowedDoc = /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv|json|xml|zip|rar)$/i;
  const allAllowed = /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico|mp3|wav|ogg|aac|m4a|webm|mp4|avi|mov|mkv|pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv|json|xml|zip|rar)$/i;

  if (allAllowed.test(file.originalname)) {
    cb(null, true);
  } else {
    cb(new Error('File type not allowed'));
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max
});

export async function uploadFile(req: AuthRequest, res: Response) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const file = req.file;
    const ext = path.extname(file.originalname).toLowerCase();
    const isImage = /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/i.test(ext);
    const isAudio = /\.(mp3|wav|ogg|aac|m4a|webm)$/i.test(ext);
    const isVideo = /\.(mp4|webm|avi|mov|mkv)$/i.test(ext);

    let type: 'image' | 'audio' | 'video' | 'document' = 'document';
    if (isImage) type = 'image';
    else if (isAudio) type = 'audio';
    else if (isVideo) type = 'video';

    const fileUrl = `/uploads/${file.filename}`;

    res.status(201).json({
      url: fileUrl,
      filename: file.filename,
      originalName: file.originalname,
      size: file.size,
      mimeType: file.mimetype,
      type,
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to upload file' });
  }
}
