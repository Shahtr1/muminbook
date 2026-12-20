type SearchField = string | number | null | undefined;

export function normalizeSearchText(value: string) {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .normalize('NFD')
    .replace(/([\p{Script=Latin}\p{Script=Arabic}])\p{M}+/gu, '$1')
    .normalize('NFC')
    .replace(
      /[\u0640\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069'‘’ʼʻʽʿʾ]/gu,
      ''
    )
    .replace(/ٱ/gu, 'ا')
    .replace(/ی/gu, 'ي')
    .replace(/ک/gu, 'ك')
    .replace(/[٠-٩]/gu, (digit) =>
      String(digit.charCodeAt(0) - '٠'.charCodeAt(0))
    )
    .replace(/[۰-۹]/gu, (digit) =>
      String(digit.charCodeAt(0) - '۰'.charCodeAt(0))
    )
    .replace(/[\p{Dash_Punctuation}\s]+/gu, ' ')
    .trim();
}

export function createNameSearch(query: string) {
  const literal = query.trim().toLowerCase();
  const normalized = normalizeSearchText(literal) || literal;
  const compact = normalized.replace(/ /g, '');
  const terms = normalized.split(' ');

  function score(...fields: SearchField[]) {
    if (!literal) return 0;
    let best = 0;
    const names: string[] = [];
    for (const field of fields) {
      if (field == null) continue;
      const value = String(field);
      if (value.trim().toLowerCase() === literal) return 4;
      if (typeof field === 'number') {
        if (value === normalized) best = Math.max(best, 3);
        names.push(value);
        continue;
      }
      const name = normalizeSearchText(value) || value.trim().toLowerCase();
      names.push(name);
      const compactName = name.replace(/ /g, '');
      if (name === normalized || compactName === compact) {
        best = Math.max(best, 3);
      } else if (name.includes(normalized)) {
        best = Math.max(best, 2);
      } else if (compactName.includes(compact)) {
        best = Math.max(best, 1);
      }
    }
    if (best) return best;
    return terms.length > 1 &&
      terms.every((term) =>
        names.some((name) =>
          /^\d+$/u.test(name) ? name === term : name.includes(term)
        )
      )
      ? 1
      : 0;
  }

  return {
    score,
    matches: (...fields: SearchField[]) => !literal || score(...fields) > 0,
    filter<T>(items: readonly T[], fields: (item: T) => SearchField[]): T[] {
      if (!literal) return [...items];
      return items
        .map((item) => ({ item, score: score(...fields(item)) }))
        .filter((entry) => entry.score > 0)
        .sort((left, right) => right.score - left.score)
        .map(({ item }) => item);
    },
  };
}
