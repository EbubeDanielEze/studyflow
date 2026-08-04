import { getLessonSchemaPlan, getSubjectDefinition, getSubjectTopicTitles, getTopicLessonTitles } from '@/lib/educationEngine';
import { SUBJECT_KEYS } from '@/types/database';
import type { EducationConfig, EducationLessonConfig, EducationSubjectConfig, EducationTopicConfig, Subject } from '@/types/database';

function normalizeText(value: string | null | undefined, fallback = '') {
  return typeof value === 'string' ? value.trim() || fallback : fallback;
}

function createLessonConfig(subject: Subject, topic: string, title: string): EducationLessonConfig {
  const schema = getLessonSchemaPlan(subject, topic, title);
  return {
    title,
    lesson_type: schema.lessonType,
    mode: schema.mode,
    supported_interactions: schema.supportedInteractions,
    supported_assessments: schema.supportedAssessments,
  };
}

function createTopicConfig(subject: Subject, title: string): EducationTopicConfig {
  const lessons = getTopicLessonTitles(subject, title).map((lessonTitle) => createLessonConfig(subject, title, lessonTitle));
  return {
    title,
    lessons,
  };
}

function createSubjectConfig(subject: Subject): EducationSubjectConfig {
  const definition = getSubjectDefinition(subject);
  return {
    subject,
    label: definition.label,
    mode: definition.mode,
    topics: getSubjectTopicTitles(subject).map((title) => createTopicConfig(subject, title)),
  };
}

export function createDefaultEducationConfig(): EducationConfig {
  return {
    version: 1,
    subjects: SUBJECT_KEYS.map((subject) => createSubjectConfig(subject)),
  };
}

export function normalizeEducationConfig(config: EducationConfig | null | undefined): EducationConfig {
  const fallback = createDefaultEducationConfig();
  if (!config || config.version !== 1 || !Array.isArray(config.subjects) || config.subjects.length === 0) {
    return fallback;
  }

  const subjects = SUBJECT_KEYS.map((subject) => {
    const definition = getSubjectDefinition(subject);
    const storedSubject = config.subjects.find((item) => item.subject === subject);
    const fallbackSubject = fallback.subjects.find((item) => item.subject === subject)!;

    const topics = fallbackSubject.topics.map((defaultTopic) => {
      const storedTopic = storedSubject?.topics?.find((item) => normalizeText(item.title) === defaultTopic.title);
      const lessons = defaultTopic.lessons.map((defaultLesson) => {
        const storedLesson = storedTopic?.lessons?.find((item) => normalizeText(item.title) === defaultLesson.title);
        return {
          title: normalizeText(storedLesson?.title, defaultLesson.title),
          lesson_type: storedLesson?.lesson_type ?? defaultLesson.lesson_type,
          mode: storedLesson?.mode ?? defaultLesson.mode,
          supported_interactions:
            Array.isArray(storedLesson?.supported_interactions) && storedLesson.supported_interactions.length > 0
              ? storedLesson.supported_interactions
              : defaultLesson.supported_interactions,
          supported_assessments:
            Array.isArray(storedLesson?.supported_assessments) && storedLesson.supported_assessments.length > 0
              ? storedLesson.supported_assessments
              : defaultLesson.supported_assessments,
        };
      });

      return {
        title: defaultTopic.title,
        lessons,
      };
    });

    return {
      subject,
      label: normalizeText(storedSubject?.label, definition.label),
      mode: storedSubject?.mode ?? definition.mode,
      topics,
    };
  });

  return {
    version: 1,
    subjects,
  };
}

