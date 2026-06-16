import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenAI } from '@google/genai';

// Lazily initialized singleton clients — reused across requests
let _anthropic: Anthropic | null = null;
let _googleGenAI: GoogleGenAI | null = null;

export function getAnthropic(): Anthropic {
  if (!_anthropic) {
    _anthropic = new Anthropic({
      apiKey: process.env.CLAUDE_API_KEY,
    });
    console.log('Anthropic client initialized');
  }
  return _anthropic;
}

export function getGoogleGenAI(): GoogleGenAI {
  if (!_googleGenAI) {
    _googleGenAI = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });
    console.log('GoogleGenAI client initialized');
  }
  return _googleGenAI;
}
