// Defines the required JSON structure the AI should return
export const aiResponseSchema = {
  type: "object",
  properties: {
    paperType: { 
      type: "string", 
      enum: ["MCQ", "QA"],
      description: "The AI-detected type of the exam paper. 'MCQ' for multiple choice, 'QA' for written question & answers."
    },
    totalScore: { type: "integer", description: "Total marks obtained" },
    totalQuestions: { type: "integer", description: "Total number of questions" },
    results: {
      type: "array",
      description: "Array of graded answers. The shape depends on paperType.",
      items: {
        type: "object",
        properties: {
          questionNumber: { type: "integer" },
          // Fields exclusively for MCQ:
          isCorrect: { type: "boolean", description: "Only for MCQ. True if the correct option is marked." },
          isAmbiguous: { type: "boolean", description: "Only for MCQ. True if the answer has multiple ticks, is scribbled over, or intent is unclear." },
          // Field exclusively for QA:
          grade: { 
            type: "string", 
            enum: ["good", "average", "wrong"],
            description: "Only for QA. Evaluates the written answer quality."
          }
        }
      }
    }
  }
};

// Provides the prompt text describing the schema constraints (Claude)
export const aiPromptInstruction = `
You are an expert AI assistant that grades student exam papers.
The attached images are scanned pages of a student's answer sheet.

First, determine if the paper is a Multiple Choice Question (MCQ) exam or a written Question & Answer (QA) exam.
Then grade accordingly. Assume 1 mark per question for calculation purposes.

CRITICAL RULES FOR MCQ GRADING:
1. Set "paperType" to "MCQ".
2. If clearly marked with the correct answer, set "isCorrect": true, "isAmbiguous": false.
3. If clearly marked with the wrong answer, set "isCorrect": false, "isAmbiguous": false.
4. If there are DOUBLE TICKS, multiple conflicting marks, or intent is unclear, set "isCorrect": false, "isAmbiguous": true.
5. If left blank, set "isCorrect": false, "isAmbiguous": false.
6. Do NOT include the "grade" field for MCQ.

CRITICAL RULES FOR QA GRADING:
1. Set "paperType" to "QA".
2. Read the written answer and determine its quality based on general factual correctness.
3. Evaluate it into one of three categories: "good" (mostly correct), "average" (partially correct), or "wrong" (incorrect or blank).
4. Assign the appropriate category string to the "grade" field.
5. Do NOT include the "isCorrect" or "isAmbiguous" fields for QA.

You MUST return the result strictly in the following JSON format without any markdown wrappers or extra text:

Example for MCQ:
{
  "paperType": "MCQ",
  "totalScore": 1,
  "totalQuestions": 2,
  "results": [
    { "questionNumber": 1, "isCorrect": true, "isAmbiguous": false },
    { "questionNumber": 2, "isCorrect": false, "isAmbiguous": true }
  ]
}

Example for QA:
{
  "paperType": "QA",
  "totalScore": 1,
  "totalQuestions": 2,
  "results": [
    { "questionNumber": 1, "grade": "good" },
    { "questionNumber": 2, "grade": "wrong" }
  ]
}`;

// Prompt for Gemini with image annotation capability
export const geminiPromptInstruction = `
You are an expert AI assistant that grades student exam papers.
The attached images are scanned pages of a student's answer sheet.

IMPORTANT: You must output BOTH of the following:
1. An annotated version of EACH page image — mark correct answers with a GREEN CIRCLE or CHECKMARK,
   mark wrong answers with a RED CROSS, and mark ambiguous/conflicting answers with an ORANGE QUESTION MARK.
   For QA papers, write the grade (good/average/wrong) next to each answer in the annotated image.
2. A structured JSON grading result (as text).

First, determine if the paper is a Multiple Choice Question (MCQ) exam or a written Question & Answer (QA) exam.
Then grade accordingly. Assume 1 mark per question for calculation purposes.

CRITICAL RULES FOR MCQ GRADING:
1. Set "paperType" to "MCQ".
2. If clearly marked with the correct answer, set "isCorrect": true, "isAmbiguous": false.
3. If clearly marked with the wrong answer, set "isCorrect": false, "isAmbiguous": false.
4. If there are DOUBLE TICKS, multiple conflicting marks, or intent is unclear, set "isCorrect": false, "isAmbiguous": true.
5. If left blank, set "isCorrect": false, "isAmbiguous": false.
6. Do NOT include the "grade" field for MCQ.

CRITICAL RULES FOR QA GRADING:
1. Set "paperType" to "QA".
2. Read the written answer and determine its quality based on general factual correctness.
3. Evaluate it into one of three categories: "good" (mostly correct), "average" (partially correct), or "wrong" (incorrect or blank).
4. Assign the appropriate category string to the "grade" field.
5. Do NOT include the "isCorrect" or "isAmbiguous" fields for QA.

Return the JSON result in the following format (no markdown wrappers):

Example for MCQ:
{
  "paperType": "MCQ",
  "totalScore": 1,
  "totalQuestions": 2,
  "results": [
    { "questionNumber": 1, "isCorrect": true, "isAmbiguous": false },
    { "questionNumber": 2, "isCorrect": false, "isAmbiguous": true }
  ]
}

Example for QA:
{
  "paperType": "QA",
  "totalScore": 1,
  "totalQuestions": 2,
  "results": [
    { "questionNumber": 1, "grade": "good" },
    { "questionNumber": 2, "grade": "wrong" }
  ]
}`;
