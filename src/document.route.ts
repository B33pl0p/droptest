import express, { Request, Response } from 'express';
import { documentUpload, cleanupFile } from './upload';
import { validateAction, processDocument } from './document.service';

const router = express.Router();

router.post(
  '/document-action',
  documentUpload.single('file'),
  async (req: Request, res: Response): Promise<void> => {
    let uploadedFilePath: string | null = null;

    try {
      if (!req.file) {
        res.status(400).json({
          success: false,
          error: 'No file provided. Upload a PDF or image with field name "file".',
        });
        return;
      }

      uploadedFilePath = req.file.path;

      // Validate action
      const action = req.body.action?.trim().toLowerCase();
      if (!action) {
        res.status(400).json({
          success: false,
          error:
            'No action specified. Allowed actions: grade, summarize, explain, review, find-mistakes, custom.',
        });
        return;
      }

      const validAction = validateAction(action);
      if (!validAction) {
        res.status(400).json({
          success: false,
          error: `Invalid action: "${action}". Allowed actions: grade, summarize, explain, review, find-mistakes, custom.`,
        });
        return;
      }

      const context = req.body.context?.trim() || '';
      if (validAction === 'custom' && !context) {
        res.status(400).json({
          success: false,
          error: 'The "context" field is required when action is "custom". Provide your instruction there.',
        });
        return;
      }

      console.log(`Processing document with action: ${validAction}${context ? ` (context: ${context})` : ''}`);

      const markdown = await processDocument(uploadedFilePath, validAction, context);

      res.status(200).json({
        success: true,
        data: { markdown },
      });
    } catch (error: any) {
      console.error('Error in document action flow:', error);
      res.status(500).json({ success: false, error: error.message });
    } finally {
      await cleanupFile(uploadedFilePath);
    }
  }
);

export default router;
