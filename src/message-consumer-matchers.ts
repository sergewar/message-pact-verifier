import { formatPath } from './message-consumer-path'
import type { Matcher, PathToken } from './message-consumer-types'

export function deepEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false
    return left.every((value, index) => deepEqual(value, right[index]))
  }
  if (typeof left !== 'object' || left === null || typeof right !== 'object' || right === null) {
    return false
  }

  const leftRecord = left as Record<string, unknown>
  const rightRecord = right as Record<string, unknown>
  const leftKeys = Object.keys(leftRecord)
  const rightKeys = Object.keys(rightRecord)
  if (leftKeys.length !== rightKeys.length) return false
  return leftKeys.every(
    (key) => Object.prototype.hasOwnProperty.call(rightRecord, key)
      && deepEqual(leftRecord[key], rightRecord[key]),
  )
}

export function fail(path: PathToken[], message: string): never {
  throw new TypeError(`Sample mismatch at ${formatPath(path)}: ${message}`)
}

export function applyMatcher(
  matcher: Matcher,
  expected: unknown,
  actual: unknown,
  path: PathToken[],
): void {
  switch (matcher.match) {
    case 'type': {
      if (expected === null) {
        if (actual !== null) fail(path, 'expected null')
        return
      }
      if (Array.isArray(expected)) {
        if (!Array.isArray(actual)) fail(path, 'expected an array')
        return
      }
      if (typeof expected === 'object') {
        if (typeof actual !== 'object' || actual === null || Array.isArray(actual)) {
          fail(path, 'expected an object')
        }
        return
      }
      if (typeof actual !== typeof expected) {
        fail(path, `expected ${typeof expected}, received ${typeof actual}`)
      }
      return
    }
    case 'regex':
      if (typeof actual !== 'string' || !new RegExp(matcher.regex ?? '').test(actual)) {
        fail(path, `expected to match ${String(matcher.regex)}`)
      }
      return
    case 'integer':
      if (!Number.isInteger(actual)) fail(path, 'expected an integer')
      return
    case 'number':
      if (typeof actual !== 'number' || !Number.isFinite(actual)) fail(path, 'expected a number')
      return
    case 'decimal':
      if (typeof actual !== 'number' || !Number.isFinite(actual) || Number.isInteger(actual)) {
        fail(path, 'expected a decimal')
      }
      return
    case 'boolean':
      if (typeof actual !== 'boolean') fail(path, 'expected a boolean')
      return
    case 'equality':
      if (!deepEqual(expected, actual)) fail(path, 'expected an equal value')
      return
    case 'include':
      if (typeof actual === 'string') {
        if (!actual.includes(String(matcher.value))) {
          fail(path, 'expected a value to include the matcher value')
        }
      } else if (Array.isArray(actual)) {
        if (!actual.includes(matcher.value)) {
          fail(path, 'expected an array to include the matcher value')
        }
      } else {
        fail(path, 'expected a string or array')
      }
      return
    case 'notEmpty':
      if (
        actual === null
        || actual === undefined
        || (typeof actual === 'string' && actual.length === 0)
        || (Array.isArray(actual) && actual.length === 0)
        || (typeof actual === 'object' && Object.keys(actual).length === 0)
      ) {
        fail(path, 'expected a non-empty value')
      }
      return
    case 'date':
    case 'datetime':
      if (typeof actual !== 'string' || Number.isNaN(Date.parse(actual))) {
        fail(path, `expected a valid ${matcher.match}`)
      }
      return
    case 'time':
      if (
        typeof actual !== 'string'
        || Number.isNaN(Date.parse(`1970-01-01T${actual}`))
      ) {
        fail(path, 'expected a valid time')
      }
      return
    case 'null':
      if (actual !== null) fail(path, 'expected null')
      return
    case 'arrayContains':
    case 'values':
      return
    case 'eachKey': {
      if (typeof actual !== 'object' || actual === null || Array.isArray(actual)) {
        fail(path, 'expected an object')
      }
      const actualRecord = actual as Record<string, unknown>
      for (const key of Object.keys(actualRecord)) {
        for (const rule of matcher.rules ?? []) {
          applyMatcher(rule, key, key, path)
        }
      }
      return
    }
    case 'eachValue': {
      if (typeof actual !== 'object' || actual === null || Array.isArray(actual)) {
        fail(path, 'expected an object')
      }
      const expectedRecord = typeof expected === 'object' && expected !== null && !Array.isArray(expected)
        ? expected as Record<string, unknown>
        : {}
      const expectedValues = Object.values(expectedRecord)
      const actualRecord = actual as Record<string, unknown>
      for (const value of Object.values(actualRecord)) {
        for (const rule of matcher.rules ?? []) {
          applyMatcher(rule, expectedValues[0] ?? value, value, path)
        }
      }
      return
    }
    case undefined:
      throw new TypeError(`Sample mismatch at ${formatPath(path)}: unsupported matcher unknown`)
    default:
      fail(path, `unsupported matcher ${matcher.match}`)
  }
}
