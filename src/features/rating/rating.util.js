export const RATING_MODES = ["detail", "half", "whole"];

// Each label's chosen score is its lower bound, except the top category.
export const RATING_GRADES = [
  { label: "Absolute Cinema", score: 10, min: 9.5 },
  { label: "Great", score: 9, min: 9 },
  { label: "Good", score: 8, min: 8 },
  { label: "Enjoyable", score: 7, min: 7 },
  { label: "Fine", score: 6, min: 6 },
  { label: "Average", score: 5, min: 5 },
  { label: "Disappointing", score: 4, min: 4 },
  { label: "Poor", score: 3, min: 3 },
  { label: "Bad", score: 2, min: 2 },
  { label: "Awful", score: 1, min: 1 },
  { label: "Unwatchable", score: 0, min: 0 },
];

export const RATING_QUESTIONS = [
  { id: "enjoyment", label: "How much did you enjoy it?", weight: 3, options: ["Loved it", "Enjoyed it", "It was okay", "Didn't enjoy it much", "Didn't enjoy it at all"] },
  { id: "engagement", label: "How engaged were you from beginning to end?", weight: 2, options: ["Engaged throughout", "Mostly engaged", "Engaged at times", "Often felt slow", "Struggled to stay engaged"] },
  { id: "impact", label: "How much did it stay with you?", weight: 2, options: ["It really stayed with me", "Quite a bit", "A few moments stood out", "Only a little", "Not at all"] },
  { id: "flaws", label: "How much did its shortcomings affect your experience?", weight: 2, options: ["Hardly at all", "Only a little", "I noticed them", "They affected it quite a bit", "They spoiled the experience"] },
  { id: "rewatch", label: "Would you watch it again or recommend it?", weight: 1, options: ["Definitely", "Probably", "Not sure", "Probably not", "Definitely not"] },
];

export function gradeForRating(value) {
  if (value === "" || value === null || value === undefined) return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > 10) return null;
  return RATING_GRADES.find((grade) => number >= grade.min) || null;
}

export function calculateSuggestedRating(answers) {
  if (!RATING_QUESTIONS.every((question) => Number.isInteger(answers[question.id]) && answers[question.id] >= 0 && answers[question.id] < question.options.length)) return null;
  const totalWeight = RATING_QUESTIONS.reduce((sum, question) => sum + question.weight, 0);
  const weightedScore = RATING_QUESTIONS.reduce((sum, question) => sum + (4 - answers[question.id]) * 2.5 * question.weight, 0);
  return Math.round((weightedScore / totalWeight) * 10) / 10;
}

export function normalizeRatingMode(value) {
  return RATING_MODES.includes(value) ? value : "detail";
}
