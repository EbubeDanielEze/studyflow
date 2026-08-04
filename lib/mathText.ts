const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '\u2070',
  '1': '\u00B9',
  '2': '\u00B2',
  '3': '\u00B3',
  '4': '\u2074',
  '5': '\u2075',
  '6': '\u2076',
  '7': '\u2077',
  '8': '\u2078',
  '9': '\u2079',
  '+': '\u207A',
  '-': '\u207B',
};

const MOJIBAKE_REPLACEMENTS: Array<[string, string]> = [
  ['Ã—', '\u00D7'],
  ['Ã·', '\u00F7'],
  ['â€”', '\u2014'],
  ['â€“', '\u2013'],
  ['â€˜', '\''],
  ['â€™', '\''],
  ['â€œ', '"'],
  ['â€�', '"'],
  ['â€¢', '\u2022'],
  ['âœ“', '\u2713'],
  ['âˆš', '\u221A'],
  ['Ã¢Ë†Å¡', '\u221A'],
  ['â‰ˆ', '\u2248'],
  ['â‰ ', '\u2260'],
  ['â‰¤', '\u2264'],
  ['â‰¥', '\u2265'],
  ['â†’', '\u2192'],
  ['â†”', '\u2194'],
  ['â‡Œ', '\u21CC'],
  ['â†‘', '\u2191'],
  ['âˆ', '\u221D'],
  ['Ï€', '\u03C0'],
  ['Ϭ', '\u03C0'],
  ['Î©', '\u03A9'],
  ['Î»', '\u03BB'],
  ['Î±', '\u03B1'],
  ['Î²', '\u03B2'],
  ['Î³', '\u03B3'],
  ['Î¸', '\u03B8'],
  ['Î”', '\u0394'],
  ['Ï‰', '\u03C9'],
  ['Â°', '\u00B0'],
  ['Â¹', '\u00B9'],
  ['Â²', '\u00B2'],
  ['Â³', '\u00B3'],
  ['â°', '\u2070'],
  ['â´', '\u2074'],
  ['âµ', '\u2075'],
  ['â¶', '\u2076'],
  ['â·', '\u2077'],
  ['â¸', '\u2078'],
  ['â¹', '\u2079'],
  ['âº', '\u207A'],
  ['â»', '\u207B'],
  ['â‚€', '\u2080'],
  ['â‚', '\u2081'],
  ['â‚‚', '\u2082'],
  ['â‚ƒ', '\u2083'],
  ['â‚„', '\u2084'],
  ['â‚…', '\u2085'],
  ['â‚†', '\u2086'],
  ['â‚‡', '\u2087'],
  ['â‚ˆ', '\u2088'],
  ['â‚‰', '\u2089'],
  ['Ë£', '^x'],
  ['Ã‚', ''],
  ['Â', ''],
];

function toSuperscript(exponent: string): string {
  return exponent
    .split('')
    .map((character) => SUPERSCRIPT_MAP[character] ?? character)
    .join('');
}

function replaceWordToken(input: string, token: string, replacement: string): string {
  const pattern = new RegExp(`(^|[^A-Za-z])${token}(?=[^A-Za-z]|$)`, 'gi');
  return input.replace(pattern, (_, prefix: string) => `${prefix}${replacement}`);
}

export function normalizeMojibake(input: string): string {
  let output = input;
  for (const [needle, replacement] of MOJIBAKE_REPLACEMENTS) {
    output = output.split(needle).join(replacement);
  }
  return output;
}

export function formatScientificText(text: string): string {
  const normalized = normalizeMojibake(text.replace(/\\n/g, '\n'));

  return replaceWordToken(replaceWordToken(normalized, 'sqrt', '\u221A'), 'pi', '\u03C0')
    .replace(/\^([+-]?\d+)/g, (_, exponent: string) => toSuperscript(exponent))
    .replace(/\*/g, '\u00D7');
}
