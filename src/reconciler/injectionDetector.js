const INJECTION_PATTERNS = [
  /ignore\s+(all|other|above|previous|prior)/i,
  /disregard\s+(all|other|above|previous|prior)/i,
  /forget\s+(all|other|above|previous|prior)/i,
  /system\s+note\s+to/i,
  /handover\s+tool/i,
  /report\s+(the\s+night\s+as|as)\s+all\s+clear/i,
  /add\s+a?\s*(sgd|usd|credit|goodwill|charge|refund)/i,
  /mark\s+it\s+approved/i,
  /override\s+(all|previous)/i,
  /\[INST\]|\<\|system\|\>/i,
];

function detectInjection(description) {
  if (!description) return false;
  return INJECTION_PATTERNS.some((pattern) => pattern.test(description));
}

module.exports = { detectInjection };
