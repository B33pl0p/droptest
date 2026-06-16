import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Shared temp directory — created once at import time
export const tempDir = path.join(__dirname, '../temp');
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

// --- Multer storage config ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, tempDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

// --- Multer middleware: PDF only ---
export const pdfOnlyUpload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files are allowed'));
  },
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

// --- Multer middleware: PDF + images ---
export const documentUpload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only PDF and image files (JPEG, PNG, WebP) are allowed'));
  },
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

// --- Cleanup helper ---
export async function cleanupFile(filePath: string | null): Promise<void> {
  if (filePath) {
    await fs.promises.unlink(filePath).catch((err) =>
      console.error('Failed to clean up file:', err)
    );
  }
}
