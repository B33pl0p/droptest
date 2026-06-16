import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { setupSwagger } from './swagger';
import examRoutes from './exam.route';
import documentRoutes from './document.route';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve annotated images statically
const tempDir = path.join(__dirname, '../temp');
app.use('/temp', express.static(tempDir));

// Register routes
app.use('/api', examRoutes);
app.use('/api', documentRoutes);

// Setup Swagger
setupSwagger(app);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Drop Answer Checker API is running.' });
});

// --- Periodic temp file cleanup ---
// Delete annotated-* files older than 1 hour, every 10 minutes
const TTL_MS = 60 * 60 * 1000; // 1 hour
const CLEANUP_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes

function cleanupTempFiles(): void {
  fs.readdir(tempDir, (err, files) => {
    if (err) return;
    const now = Date.now();
    for (const file of files) {
      if (!file.startsWith('annotated-')) continue;
      const filePath = path.join(tempDir, file);
      fs.stat(filePath, (statErr, stats) => {
        if (statErr) return;
        if (now - stats.mtimeMs > TTL_MS) {
          fs.promises.unlink(filePath)
            .then(() => console.log(`Cleaned up stale file: ${file}`))
            .catch(() => {}); // File already gone or locked — ignore
        }
      });
    }
  });
}

setInterval(cleanupTempFiles, CLEANUP_INTERVAL_MS);
// Also run once at startup to clean leftovers from previous runs
cleanupTempFiles();

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled Error:', err.stack);
  res.status(500).json({
    success: false,
    error: 'Something broke internally!'
  });
});

export default app;
