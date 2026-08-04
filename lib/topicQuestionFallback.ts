import type { Difficulty, Lesson, Question, QuestionOption, Subject } from '@/types/database';
import { getSubjectTopicTitles } from '@/lib/educationEngine';

function stripLine(line: string) {
  return line
    .replace(/^\d+[.)]\s*/, '')
    .replace(/^[-*]\s*/, '')
    .replace(/^example:\s*/i, '')
    .replace(/^exam tip:\s*/i, '')
    .replace(/^steps?:\s*/i, '')
    .trim();
}

function uniqueByValue(values: string[]) {
  return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));
}

function makeOptions(correct: string, distractors: string[]): QuestionOption[] {
  const labels = ['A', 'B', 'C', 'D'];
  const values = [correct, ...distractors.slice(0, 3)];
  return values.map((text, index) => ({
    label: labels[index],
    text,
  }));
}

function explanationFor(lesson: Lesson, answer: string) {
  return [
    `Answer: ${answer}`,
    "Teacher-style breakdown",
    `Step 1: Stay inside the topic. This lesson belongs to ${lesson.topic}.`,
    `Step 2: Match the teaching point to the lesson title "${lesson.title}".`,
    `Step 3: The correct idea is: ${answer}`,
    "Note: Distractors may sound related but they belong to another topic or lesson point.",
    `Quick Tip: Read the exact wording of the topic before choosing an answer.`,
  ].join('\n');
}

function generateLessonLineQuestions(lesson: Lesson, subjectLessons: Lesson[], limit: number): Question[] {
  const ownLines = uniqueByValue(
    lesson.content
      .split('\n')
      .map(stripLine)
      .filter((line) => line.length >= 16)
  );

  const distractorLines = uniqueByValue(
    subjectLessons
      .filter((item) => item.id !== lesson.id)
      .flatMap((item) =>
        item.content
          .split('\n')
          .map(stripLine)
          .filter((line) => line.length >= 16)
      )
  );

  const topicDistractors = getSubjectTopicTitles(lesson.subject)
    .filter((topic) => topic !== lesson.topic)
    .map((topic) => `${topic} is a different topic from this lesson.`);

  const lineQuestions = ownLines.flatMap((line, index) => {
    const distractorPool = uniqueByValue([...distractorLines, ...topicDistractors]).filter((item) => item !== line);
    const difficulty: Difficulty = index >= 6 ? 'hard' : index >= 3 ? 'medium' : 'easy';
    const options = makeOptions(line, distractorPool);

    return [
      {
        id: `generated-${lesson.id}-line-${index}`,
        subject: lesson.subject,
        exam_type: 'BOTH',
        year: null,
        question_text: `Which teaching point belongs to "${lesson.title}"?`,
        options,
        correct_answer: 'A',
        explanation: explanationFor(lesson, line),
        difficulty,
        topic: lesson.topic,
        created_at: lesson.created_at,
      },
      {
        id: `generated-${lesson.id}-concept-${index}`,
        subject: lesson.subject,
        exam_type: 'BOTH',
        year: null,
        question_text: `Which of these statements best matches the topic "${lesson.topic}"?`,
        options,
        correct_answer: 'A',
        explanation: explanationFor(lesson, line),
        difficulty,
        topic: lesson.topic,
        created_at: lesson.created_at,
      },
    ] satisfies Question[];
  });

  const summaryDistractors = uniqueByValue(
    subjectLessons
      .filter((item) => item.id !== lesson.id)
      .map((item) => item.summary)
      .filter(Boolean)
  );

  const topicOptions = makeOptions(
    lesson.topic,
    getSubjectTopicTitles(lesson.subject).filter((topic) => topic !== lesson.topic)
  );

  const summaryOptions = makeOptions(
    lesson.summary,
    [...summaryDistractors, ...getSubjectTopicTitles(lesson.subject).map((topic) => `This summary belongs to ${topic}.`)]
  );

  const extraQuestions: Question[] = [
    {
      id: `generated-${lesson.id}-topic-match`,
      subject: lesson.subject,
      exam_type: 'BOTH',
      year: null,
      question_text: `Which topic does "${lesson.title}" belong to?`,
      options: topicOptions,
      correct_answer: 'A',
      explanation: explanationFor(lesson, lesson.topic),
      difficulty: 'easy',
      topic: lesson.topic,
      created_at: lesson.created_at,
    },
    {
      id: `generated-${lesson.id}-summary-match`,
      subject: lesson.subject,
      exam_type: 'BOTH',
      year: null,
      question_text: `Which summary best matches "${lesson.title}"?`,
      options: summaryOptions,
      correct_answer: 'A',
      explanation: explanationFor(lesson, lesson.summary),
      difficulty: 'medium',
      topic: lesson.topic,
      created_at: lesson.created_at,
    },
  ];

  return [...extraQuestions, ...lineQuestions].slice(0, limit);
}

export function generateFallbackTopicQuestions(
  subjectLessons: Lesson[],
  subjects: Subject[],
  topics: string[],
  desiredCount: number
): Question[] {
  const normalizedTopics = new Set(topics.map((topic) => topic.trim().toLowerCase()).filter(Boolean));
  const targetLessons = subjectLessons.filter((lesson) => {
    const subjectMatch = subjects.length === 0 || subjects.includes(lesson.subject);
    const topicMatch = normalizedTopics.size === 0 || normalizedTopics.has(lesson.topic.trim().toLowerCase());
    return subjectMatch && topicMatch;
  });

  const perLessonLimit = Math.max(6, Math.ceil(desiredCount / Math.max(targetLessons.length, 1)) * 2);
  return targetLessons.flatMap((lesson) => generateLessonLineQuestions(lesson, subjectLessons, perLessonLimit));
}
