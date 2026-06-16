import express, { Request, Response } from 'express';
import { pdfOnlyUpload, tempDir, cleanupFile } from './upload';
import { convertPdfToImages, analyzeAnswerSheets } from './exam.service';

const router = express.Router();

router.post('/upload-exam', pdfOnlyUpload.single('pdf'), async (req: Request, res: Response): Promise<void> => {
  let uploadedFilePath: string | null = null;
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No PDF file provided.' });
      return;
    }

    uploadedFilePath = req.file.path;
    console.log(`Processing uploaded PDF: ${uploadedFilePath}`);

    const base64Images = await convertPdfToImages(uploadedFilePath, tempDir);
    console.log(`Extracted ${base64Images.length} images. Sending to AI...`);

    const result = await analyzeAnswerSheets(base64Images, tempDir);

    const annotatedUrls = result.annotatedFiles.map(
      filename => `/temp/${filename}`
    );
    const annotatedPdfUrl = result.annotatedPdf
      ? `/temp/${result.annotatedPdf}`
      : null;

    res.status(200).json({
      success: true,
      message: 'Exam graded successfully',
      data: {
        grading: result.grading,
        annotatedPages: annotatedUrls,
        annotatedPdf: annotatedPdfUrl,
      }
    });
  } catch (error: any) {
    console.error('Error in grading flow:', error);
    res.status(500).json({ success: false, error: error.message });
  } finally {
    await cleanupFile(uploadedFilePath);
  }
});

export default router;
