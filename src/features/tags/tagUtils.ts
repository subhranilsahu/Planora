export const MAX_TAG_LENGTH = 40

/** "  #Errands  " becomes "Errands": no leading #, trimmed, single spaces, at most 40 characters. */
export function normalizeTagName(raw: string): string {
  return raw.trim().replace(/^#+/, '').trim().replace(/\s+/g, ' ').slice(0, MAX_TAG_LENGTH).trim()
}

/** Normalises every name, drops empty ones and duplicates (ignoring upper/lower case). First spelling wins. */
export function normalizeTagNames(names: string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const raw of names) {
    const name = normalizeTagName(raw)
    const key = name.toLowerCase()
    if (!name || seen.has(key)) continue
    seen.add(key)
    result.push(name)
  }
  return result
}

/** True when both lists contain the same tags, ignoring order and upper/lower case. */
export function sameTagNames(a: string[], b: string[]): boolean {
  const left = normalizeTagNames(a).map((name) => name.toLowerCase()).sort()
  const right = normalizeTagNames(b).map((name) => name.toLowerCase()).sort()
  return left.length === right.length && left.every((name, index) => name === right[index])
}
