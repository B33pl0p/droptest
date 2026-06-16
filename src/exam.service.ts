import { fromPath } from 'pdf2pic';
import { Modality } from '@google/genai';
import { PDFDocument } from 'pdf-lib';
import { getAnthropic, getGoogleGenAI } from './ai-clients';
import { aiPromptInstruction, geminiPromptInstruction } from './exam.schema';

import fs from 'fs';

const MAX_PAGES = 30; // Reject PDFs with more than 30 pages to prevent API abuse

/**
 * Converts a PDF file into an array of base64 encoded images.
 * Throws if the PDF exceeds MAX_PAGES.
 */
export async function convertPdfToImages(pdfFilePath: string, tempDir: string): Promise<string[]> {
  const options = {
    density: 150, // Optimized for tokens
    saveFilename: 'page',
    savePath: tempDir,
    format: 'jpeg',
    quality: 70, // Compressed jpeg
    width: 768, // Scaled down to save tokens
  };

  try {
    const storeAsImage = fromPath(pdfFilePath, options);
    const results: any = await storeAsImage.bulk(-1, { responseType: "base64" });

    if (results.length > MAX_PAGES) {
      throw new Error(`PDF has ${results.length} pages. Maximum allowed is ${MAX_PAGES}.`);
    }

    return results.map((result: any) => {
      if (result.path && fs.existsSync(result.path)) {
        fs.promises.unlink(result.path).catch(err => console.error(`Failed to delete temp image ${result.path}:`, err));
      }
      return result.base64;
    });
  } catch (error) {
    console.error('Error converting PDF:', error);
    throw error instanceof Error && error.message.startsWith('PDF has')
      ? error // Re-throw page limit errors as-is
      : new Error('Failed to convert PDF to images');
  }
}

/**
 * Combines annotated JPEG images into a single multi-page PDF.
 */
async function combineImagesToPdf(imageFilenames: string[], tempDir: string, timestamp: number): Promise<string> {
  const pdfDoc = await PDFDocument.create();

  for (const filename of imageFilenames) {
    const imagePath = `${tempDir}/${filename}`;
    const imageBytes = await fs.promises.readFile(imagePath);
    const jpgImage = await pdfDoc.embedJpg(imageBytes);

    const page = pdfDoc.addPage([jpgImage.width, jpgImage.height]);
    page.drawImage(jpgImage, {
      x: 0,
      y: 0,
      width: jpgImage.width,
      height: jpgImage.height,
    });
  }

  const pdfFilename = `annotated-${timestamp}.pdf`;
  const pdfPath = `${tempDir}/${pdfFilename}`;
  const pdfBytes = await pdfDoc.save();
  await fs.promises.writeFile(pdfPath, pdfBytes);
  console.log(`Saved annotated PDF: ${pdfFilename}`);

  return pdfFilename;
}

/**
 * Analyzes images using Gemini with native image output.
 * Saves annotated images as JPEG files, combines them into a PDF,
 * and returns grading JSON + filenames.
 */
async function analyzeWithGemini(
  base64Images: string[],
  tempDir: string
): Promise<{
  grading: any;
  annotatedFiles: string[];
  annotatedPdf: string | null;
}> {
  const genAI = getGoogleGenAI();

  const modelName = process.env.GEMINI_MODEL_NAME || 'gemini-2.5-flash-image';

  // Build parts array: images first, then text instruction
  const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [
    ...base64Images.map(data => ({
      inlineData: { mimeType: 'image/jpeg' as const, data }
    })),
    { text: geminiPromptInstruction }
  ];

  try {
    const response = await genAI.models.generateContent({
      model: modelName,
      contents: [
        {
          role: 'user',
          parts
        }
      ],
      config: {
        responseModalities: [Modality.TEXT, Modality.IMAGE],
        temperature: 0.1,
      }
    });

    const candidate = response.candidates?.[0];
    if (!candidate?.content?.parts) {
      throw new Error('Gemini returned no content');
    }

    // Separate text and image parts
    const textPart = candidate.content.parts.find(p => p.text);
    const imageParts = candidate.content.parts.filter(p => p.inlineData?.data);

    // Parse JSON from text
    const responseText = textPart?.text || '';
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    const grading = JSON.parse(jsonMatch ? jsonMatch[0] : responseText);

    // Save each annotated image to disk
    const timestamp = Date.now();
    const annotatedFiles: string[] = [];

    for (let i = 0; i < imageParts.length; i++) {
      const filename = `annotated-${timestamp}-${i}.jpg`;
      const filepath = `${tempDir}/${filename}`;
      const buffer = Buffer.from(imageParts[i].inlineData!.data!, 'base64');
      await fs.promises.writeFile(filepath, buffer);
      annotatedFiles.push(filename);
      console.log(`Saved annotated image: ${filename}`);
    }

    // Combine annotated images into a single PDF
    let annotatedPdf: string | null = null;
    if (annotatedFiles.length > 0) {
      annotatedPdf = await combineImagesToPdf(annotatedFiles, tempDir, timestamp);
    }

    return { grading, annotatedFiles, annotatedPdf };
  } catch (error: any) {
    console.error('Error in Gemini Service:', error.message);
    throw new Error('Failed to analyze images with Gemini');
  }
}

/**
 * Analyzes images of MCQ answer papers using Claude (text-only fallback).
 */
async function analyzeWithClaude(base64Images: string[]): Promise<any> {
  const anthropic = getAnthropic();

  const contentArray: any[] = base64Images.map(base64 => ({
    type: "image" as const,
    source: { type: "base64" as const, media_type: "image/jpeg" as const, data: base64 }
  }));

  contentArray.push({
    type: "text" as const,
    text: aiPromptInstruction
  });

  const modelName = process.env.VISION_MODEL_NAME || 'claude-opus-4-8';

  try {
    const response = await anthropic.messages.create({
      model: modelName,
      max_tokens: 1000,
      messages: [{ role: "user", content: contentArray }]
    });

    const responseText = response.content[0].type === 'text' ? response.content[0].text : '';
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    return JSON.parse(jsonMatch ? jsonMatch[0] : responseText);
  } catch (error: any) {
    console.error('Error in Claude Service:', error.message);
    throw new Error('Failed to analyze images with Claude');
  }
}

export interface GradingResult {
  grading: any;
  annotatedFiles: string[];
  annotatedPdf: string | null;
}

/**
 * Routes to the appropriate AI service.
 * Prefers Gemini (with image annotation) if GEMINI_API_KEY is set.
 * Falls back to Claude (text-only grading) otherwise.
 */
export async function analyzeAnswerSheets(base64Images: string[], tempDir: string): Promise<GradingResult> {
  if (process.env.GEMINI_API_KEY) {
    console.log('Using Gemini with image annotation...');
    return analyzeWithGemini(base64Images, tempDir);
  }

  console.log('Gemini key not set. Falling back to Claude (text-only)...');
  const grading = await analyzeWithClaude(base64Images);
  return { grading, annotatedFiles: [], annotatedPdf: null };
}
