import swaggerUi from 'swagger-ui-express';
import { Express } from 'express';

const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'Drop Answer Checker API',
    version: '1.0.0',
    description: 'Upload PDF answer sheets for AI grading and document processing.',
  },
  servers: [
    { url: 'http://localhost:3000', description: 'Development server' },
  ],
  paths: {
    '/api/upload-exam': {
      post: {
        summary: 'Upload a PDF exam paper for grading',
        description:
          'Converts PDF to images, grades with Gemini (returns annotated images + PDF) or falls back to Claude (text-only).',
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['pdf'],
                properties: {
                  pdf: {
                    type: 'string',
                    format: 'binary',
                    description: 'The PDF file containing the exam paper.',
                  },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Exam graded successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    message: { type: 'string' },
                    data: {
                      type: 'object',
                      properties: {
                        grading: {
                          type: 'object',
                          description: 'Structured grading result (paperType, totalScore, results).',
                        },
                        annotatedPages: {
                          type: 'array',
                          items: { type: 'string' },
                          description: 'URLs to annotated JPEG images (empty with Claude fallback).',
                        },
                        annotatedPdf: {
                          type: 'string',
                          nullable: true,
                          description: 'URL to combined annotated PDF (null with Claude fallback).',
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/document-action': {
      post: {
        summary: 'Process a document with AI',
        description:
          'Upload a PDF/image and specify an action. Claude processes the document natively. Actions: grade, summarize, explain, review, find-mistakes, custom.',
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['file', 'action'],
                properties: {
                  file: {
                    type: 'string',
                    format: 'binary',
                    description: 'PDF or image file to process.',
                  },
                  action: {
                    type: 'string',
                    enum: ['grade', 'summarize', 'explain', 'review', 'find-mistakes', 'custom'],
                    description: 'The action to perform.',
                  },
                  context: {
                    type: 'string',
                    description:
                      'Optional extra instructions. Required when action is "custom".',
                  },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Document processed successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'object',
                      properties: {
                        markdown: {
                          type: 'string',
                          description: 'AI-generated response in Markdown format.',
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          '400': {
            description: 'Invalid action, missing file, or missing context for custom action',
          },
        },
      },
    },
  },
};

export const setupSwagger = (app: Express): void => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
};
