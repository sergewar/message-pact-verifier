import type { PathToken } from './message-consumer-types'

export function formatPath(path: PathToken[]): string {
  let result = '$'
  for (const token of path) {
    if (typeof token === 'number') {
      result += `[${String(token)}]`
    } else if (token === '*') {
      result += '[*]'
    } else {
      result += `.${token}`
    }
  }
  return result
}

export function parsePath(path: string): PathToken[] {
  const tokens: PathToken[] = []
  let rest = path.startsWith('$') ? path.slice(1) : path

  while (rest.length > 0) {
    if (rest.startsWith('.')) {
      rest = rest.slice(1)
      const end = rest.search(/[.[\]]/)
      const key = end === -1 ? rest : rest.slice(0, end)
      if (key) tokens.push(key)
      rest = end === -1 ? '' : rest.slice(end)
      continue
    }

    if (rest.startsWith('[')) {
      const end = rest.indexOf(']')
      if (end === -1) throw new TypeError(`Invalid JSON path: ${path}`)
      const token = rest.slice(1, end)
      if (token === '*') {
        tokens.push('*')
      } else if (/^\d+$/.test(token)) {
        tokens.push(Number(token))
      } else {
        tokens.push(token)
      }
      rest = rest.slice(end + 1)
      continue
    }

    throw new TypeError(`Invalid JSON path: ${path}`)
  }

  return tokens
}
