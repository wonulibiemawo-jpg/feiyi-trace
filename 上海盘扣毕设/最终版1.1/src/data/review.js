// Attempts arrive newest first. A later correct answer retires the question.
export function outstanding(bank, attempts) {
  const seen = new Set(), missed = new Set()
  for (const attempt of attempts) {
    const wrong = new Set(attempt.wrong.map(String))
    for (const id of Object.keys(attempt.answers)) {
      if (seen.has(id)) continue
      seen.add(id)
      if (wrong.has(id)) missed.add(id)
    }
  }
  return bank.filter(q => missed.has(String(q.id)))
}
