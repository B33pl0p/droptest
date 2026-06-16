import fs from 'fs';
import { getAnthropic } from './ai-clients';
import {
  ALLOWED_ACTIONS,
  DocumentAction,
  DOCUMENT_SYSTEM_PROMPT,
  ACTION_PROMPTS,
} from './document.schema';

/**
 * Validates that the requested action is allowed.
 * Returns the action if valid, null otherwise.
 */
export function validateAction(action: string): DocumentAction | null {
  if (ALLOWED_ACTIONS.includes(action as DocumentAction)) {
    return action as DocumentAction;
  }
  return null;
}

/**
 * Processes a PDF document with Claude using native PDF support.
 * Sends the PDF directly (no image conversion) and returns markdown.
 */
export async function processDocument(
  pdfFilePath: string,
  action: DocumentAction,
  context?: string
): Promise<string> {
  const anthropic = getAnthropic();

  // Read PDF file as base64
  const pdfBuffer = await fs.promises.readFile(pdfFilePath);
  const pdfBase64 = pdfBuffer.toString('base64');

  const modelName = process.env.VISION_MODEL_NAME || 'claude-opus-4-8';

  // Build the prompt for the requested action
  const actionPrompt = ACTION_PROMPTS[action](context || '');

  try {
    const response = await anthropic.messages.create({
      model: modelName,
      max_tokens: 4096,
      system: DOCUMENT_SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'document' as const,
              source: {
                type: 'base64' as const,
                media_type: 'application/pdf' as const,
                data: pdfBase64,
              },
            },
            {
              type: 'text' as const,
              text: actionPrompt,
            },
          ],
        },
      ],
    });

    // Extract markdown text from response
    const markdown =
      response.content[0].type === 'text' ? response.content[0].text : '';

    return markdown;
  } catch (error: any) {
    console.error('Error processing document with Claude:', error.message);
    throw new Error('Failed to process document');
  }
}
