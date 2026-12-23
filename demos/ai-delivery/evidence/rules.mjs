// A deliberately tiny rule set, standing in for the AI review or security scanner that raised the finding.
// The evidence tool re-runs the finding's rule on the old and new code to show the finding is gone.
// In a real project, re-run the real scanner instead and attach its output.

export const RULES = {
  'sql-string-concat': {
    title: 'SQL built by string concatenation or interpolation',
    pattern: /\b(SELECT|INSERT|UPDATE|DELETE)\b[^;\n]*(\$\{|['"`]\s*\+\s*\w)/i,
  },
  'hardcoded-secret': {
    title: 'Credential written in source code',
    pattern: /\b(password|secret|api[_-]?key|token)\b\s*[:=]\s*['"][^'"]{6,}['"]/i,
  },
};

/** Lines of `text` that match the rule, as [{ line, text }]. */
export function scan(text, ruleId) {
  const rule = RULES[ruleId];
  if (!rule) throw new Error(`Unknown rule: ${ruleId}`);
  if (text === null || text === undefined) return [];
  return text
    .split('\n')
    .map((t, i) => ({ line: i + 1, text: t.trim() }))
    .filter((l) => rule.pattern.test(l.text));
}
