// Allowed action types for the document endpoint
export const ALLOWED_ACTIONS = [
  'grade',
  'summarize',
  'explain',
  'review',
  'find-mistakes',
  'custom',
] as const;

export type DocumentAction = (typeof ALLOWED_ACTIONS)[number];

// System instruction that restricts Claude to education-only tasks
export const DOCUMENT_SYSTEM_PROMPT = `You are an educational document assistant. Your ONLY job is to help students and teachers with educational documents.

You STRICTLY perform these actions:
- grade: Grade answers on exam papers, quizzes, or assignments
- summarize: Summarize the content of educational documents
- explain: Explain concepts, answers, or topics from the document
- review: Review written answers and provide constructive feedback
- find-mistakes: Find mistakes, errors, or misconceptions in answers

REJECT anything outside education: coding requests, creative writing, business plans, scripts, poems, etc.
If asked something outside your scope, respond ONLY with:
"This request is outside my scope. I can only help with: grade, summarize, explain, review, find-mistakes."

Output format: Clean, well-structured Markdown. Use headings, tables, lists, bold/italic as needed.
Make responses clear, student-friendly, and actionable.`;

// Prompt templates for each action
export const ACTION_PROMPTS: Record<DocumentAction, (context: string) => string> = {
  grade: (context: string) => `
You are grading a student's answer sheet or exam paper attached as a PDF.

Instructions:
1. First, determine the paper type — Multiple Choice (MCQ) or written Question & Answer (QA).
2. For MCQ papers:
   - Check each answer against the correct options visible in the paper.
   - Mark answers as: Correct ✓, Wrong ✗, or Ambiguous ? (multiple marks, scribbles, unclear intent).
   - Present results in a table: Question Number | Status | Remark.
3. For QA papers:
   - Read each written answer and evaluate its quality.
   - Rate each as: Good (mostly correct), Average (partially correct), or Wrong (incorrect/blank).
   - Provide a brief comment explaining the rating for each question.
4. Calculate total score. Assume 1 mark per question unless the paper states otherwise.
5. End with a summary: total score, percentage, areas to improve.

${context ? `Additional context from teacher: ${context}` : ''}

Output as well-structured Markdown. Use tables for the per-question breakdown.`,

  summarize: (context: string) => `
Summarize the attached document in a clear, student-friendly way.

Include:
- Document type and topic
- Key points (bullet list)
- Important definitions or formulas
- A concise TL;DR at the top

${context ? `Focus on: ${context}` : ''}

Output as well-structured Markdown.`,

  explain: (context: string) => `
Explain the concepts, answers, or content from the attached document in detail.

Make it educational and easy to understand:
- Break down complex ideas step by step
- Use examples where helpful
- Define any technical terms
- Highlight key takeaways

${context ? `Focus on explaining: ${context}` : ''}

Output as well-structured Markdown.`,

  review: (context: string) => `
Review the student's answers in the attached document and provide constructive feedback.

For each answer:
- What was done well
- What needs improvement
- Specific suggestions for improvement
- Common misconceptions to watch out for

Be encouraging but honest. End with an overall assessment and study recommendations.

${context ? `Focus areas from teacher: ${context}` : ''}

Output as well-structured Markdown.`,

  'find-mistakes': (context: string) => `
Find and highlight mistakes, errors, or misconceptions in the attached document.

For each mistake found:
- Identify the question or section
- Show the incorrect answer/statement
- Explain why it's wrong
- Provide the correct answer/approach

Be thorough but constructive — the goal is learning, not just error-counting.

${context ? `Focus on: ${context}` : ''}

Output as well-structured Markdown. Use tables where helpful.`,

  custom: (context: string) => `
${context}

Follow the instructions above. Process the attached document accordingly.
Output as well-structured Markdown. Use headings, tables, lists, bold/italic as needed.`,
};
