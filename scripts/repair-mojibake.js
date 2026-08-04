const fs = require('fs');
const path = require('path');

const TARGET_FILES = [
  'local-seed.json',
  'local-seed-life.json',
  'local-seed-social.json',
  'local-seed-commercial.json',
  path.join('supabase', 'migrations', '20260411231006_seed_practice_questions.sql'),
];

const LITERAL_REPLACEMENTS = [
  ['Ã—', '×'],
  ['Ã·', '÷'],
  ['â€”', '—'],
  ['â€“', '–'],
  ['â€˜', "'"],
  ['â€™', "'"],
  ['â€œ', '"'],
  ['â€�', '"'],
  ['â€¢', '•'],
  ['âœ“', '✓'],
  ['âˆš', '√'],
  ['Ã¢Ë†Å¡', '√'],
  ['â‰ˆ', '≈'],
  ['â‰ ', '≠'],
  ['â‰¤', '≤'],
  ['â‰¥', '≥'],
  ['â†’', '→'],
  ['â†”', '↔'],
  ['â‡Œ', '⇌'],
  ['â†‘', '↑'],
  ['âˆ�', '∝'],
  ['âˆ', '∝'],
  ['âˆ’', '−'],
  ['Ï€', 'π'],
  ['Ϭ', 'π'],
  ['Î©', 'Ω'],
  ['Î»', 'λ'],
  ['Î±', 'α'],
  ['Î²', 'β'],
  ['Î³', 'γ'],
  ['Î¸', 'θ'],
  ['Î”', 'Δ'],
  ['Ï‰', 'ω'],
  ['Â°', '°'],
  ['Â¹', '¹'],
  ['Â²', '²'],
  ['Â³', '³'],
  ['â°', '⁰'],
  ['â´', '⁴'],
  ['âµ', '⁵'],
  ['â¶', '⁶'],
  ['â·', '⁷'],
  ['â¸', '⁸'],
  ['â¹', '⁹'],
  ['âº', '⁺'],
  ['â»', '⁻'],
  ['â‚€', '₀'],
  ['â‚', '₁'],
  ['â‚‚', '₂'],
  ['â‚ƒ', '₃'],
  ['â‚„', '₄'],
  ['â‚…', '₅'],
  ['â‚†', '₆'],
  ['â‚‡', '₇'],
  ['â‚ˆ', '₈'],
  ['â‚‰', '₉'],
  ['Ë£', '^x'],
  ['Ã‚', ''],
  ['Â', ''],
];

function suspiciousScore(input) {
  const matches = input.match(/[ÃÂâÎÏË�]/g);
  return matches ? matches.length : 0;
}

function maybeDecodeUtf8Mojibake(input) {
  let current = input;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const decoded = Buffer.from(current, 'latin1').toString('utf8');
    if (decoded.includes('\uFFFD')) {
      break;
    }
    if (suspiciousScore(decoded) >= suspiciousScore(current)) {
      break;
    }
    current = decoded;
  }
  return current;
}

function cleanText(input) {
  let output = maybeDecodeUtf8Mojibake(input);
  for (const [needle, replacement] of LITERAL_REPLACEMENTS) {
    output = output.split(needle).join(replacement);
  }
  return output;
}

function walk(value) {
  if (typeof value === 'string') {
    return cleanText(value);
  }
  if (Array.isArray(value)) {
    return value.map(walk);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, walk(entry)]));
  }
  return value;
}

function repairJsonFile(filePath) {
  const absolutePath = path.resolve(filePath);
  const parsed = JSON.parse(fs.readFileSync(absolutePath, 'utf8'));
  fs.writeFileSync(absolutePath, `${JSON.stringify(walk(parsed), null, 2)}\n`, 'utf8');
}

function repairTextFile(filePath) {
  const absolutePath = path.resolve(filePath);
  const content = fs.readFileSync(absolutePath, 'utf8');
  fs.writeFileSync(absolutePath, cleanText(content), 'utf8');
}

for (const target of TARGET_FILES) {
  if (target.endsWith('.json')) {
    repairJsonFile(target);
  } else {
    repairTextFile(target);
  }
  console.log(`Repaired ${target}`);
}
