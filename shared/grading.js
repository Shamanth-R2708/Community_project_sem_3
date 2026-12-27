// Runs in the browser (instant marks, no network) and on the server (the marks
// that count). The server never trusts a score sent by a device, only answers.

/** answers: { [questionId]: optionIndex }. Unanswered counts as wrong. */
export function grade(questions, answers) {
  const results = questions.map((q) => {
    const given = Number.isInteger(answers?.[q.id]) ? answers[q.id] : null;
    return { id: q.id, given, answer: q.answer, right: given === q.answer };
  });
  return { results, correct: results.filter((r) => r.right).length, total: questions.length };
}

export const percent = (correct, total) => (total ? Math.round((correct / total) * 100) : 0);
export const PASS = 60;
