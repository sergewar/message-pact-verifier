import type { PathToken } from './message-consumer-types'

const SIMPLE_KEY = /^[A-Za-z_$][A-Za-z0-9_$]*$/
const BRACKET_TOKEN = /^\[((?:'(?:\\.|[^'])*'|"(?:\\.|[^"])*"|[^\]])*)\]/

export function formatPath(path: PathToken[]): string {
  let result = '$'
  for (const token of path) {
    if (typeof token === 'number') {
      result += `[${String(token)}]`
    } else if (token === '*') {
      result += '[*]'
    } else {
      const escaped = token.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
      result += escaped
        .replace(/^(?![A-Za-z_$][A-Za-z0-9_$]*$)[\s\S]*$/, "['$&']")
        .replace(SIMPLE_KEY, '.$&')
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
      const match = BRACKET_TOKEN.exec(rest)
      if (match === null) throw new TypeError(`Invalid JSON path: ${path}`)
      const token = match[1]
      const unquoted = token
        .replace(/^(['"])(.*)\1$/, '$2')
        .replace(/\\(['"\\])/g, '$1')
      if (token === '*') {
        tokens.push('*')
      } else if (/^\d+$/.test(token)) {
        tokens.push(Number(token))
      } else {
        tokens.push(unquoted)
      }
      rest = rest.slice(match[0].length)
      continue
    }

    throw new TypeError(`Invalid JSON path: ${path}`)
  }

  return tokens
}
