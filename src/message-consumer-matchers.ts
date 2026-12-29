import { formatPath } from './message-consumer-path'
import type { Matcher, PathToken } from './message-consumer-types'

export class SampleMismatchError extends TypeError {
  constructor(message: string) {
    super(message)
    this.name = 'SampleMismatchError'
  }
}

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
  throw new SampleMismatchError(`Sample mismatch at ${formatPath(path)}: ${message}`)
}

const SHORT_MONTHS = 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec'
const LONG_MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December'
const SHORT_WEEKDAYS = 'Mon|Tue|Wed|Thu|Fri|Sat|Sun'
const LONG_WEEKDAYS = 'Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday'

const DATE_FORMAT_TOKENS: Record<string, string | undefined> = {
  yyyy: '\\d{4}',
  YYYY: '\\d{4}',
  uuuu: '\\d{4}',
  yy: '\\d{2}',
  YY: '\\d{2}',
  uu: '\\d{2}',
  y: '\\d{1,4}',
  Y: '\\d{1,4}',
  u: '\\d{1,4}',
  MMMM: `(?:${LONG_MONTHS})`,
  MMM: `(?:${SHORT_MONTHS})`,
  MM: '(?:0[1-9]|1[0-2])',
  M: '(?:1[0-2]|0?[1-9])',
  EEEE: `(?:${LONG_WEEKDAYS})`,
  EEE: `(?:${SHORT_WEEKDAYS})`,
  EE: `(?:${SHORT_WEEKDAYS})`,
  E: `(?:${SHORT_WEEKDAYS})`,
  dd: '(?:0[1-9]|[12]\\d|3[01])',
  d: '(?:[1-9]|[12]\\d|3[01])',
  DDD: '(?:00[1-9]|0[1-9]\\d|[12]\\d{2}|3[0-5]\\d|36[0-6])',
  DD: '(?:0[1-9]|[1-9]\\d|[12]\\d{2}|3[0-5]\\d|36[0-6])',
  D: '(?:[1-9]|[1-9]\\d|[12]\\d{2}|3[0-5]\\d|36[0-6])',
  HH: '(?:[01]\\d|2[0-3])',
  H: '(?:2[0-3]|[0-1]?\\d)',
  KK: '(?:0\\d|1[01])',
  K: '(?:1[01]|[0-9])',
  kk: '(?:0[1-9]|1\\d|2[0-4])',
  k: '(?:2[0-4]|1\\d|[1-9])',
  hh: '(?:0[1-9]|1[0-2])',
  h: '(?:1[0-2]|0?[1-9])',
  mm: '[0-5]\\d',
  m: '[0-5]?\\d',
  ss: '[0-5]\\d',
  s: '[0-5]?\\d',
  SSS: '\\d{3}',
  SS: '\\d{2}',
  S: '\\d',
  XXX: '(?:Z|[+-](?:[01]\\d|2[0-3]):[0-5]\\d)',
  XX: '(?:Z|[+-](?:[01]\\d|2[0-3])[0-5]\\d)',
  X: '(?:Z|[+-](?:[01]\\d|2[0-3])(?::?[0-5]\\d)?)',
  ZZZ: '[+-](?:[01]\\d|2[0-3])[0-5]\\d',
  ZZ: '[+-](?:[01]\\d|2[0-3])[0-5]\\d',
  Z: '[+-](?:[01]\\d|2[0-3])[0-5]\\d',
  z: `(?:[A-Za-z]{2,5}|GMT[+-](?:[01]\\d|2[0-3]):[0-5]\\d)`,
  G: '(?:AD|BC)',
  w: '(?:[1-9]|[1-4]\\d|5[0-3])',
  W: '[1-5]',
  F: '[1-5]',
  A: '(?:AM|PM)',
  a: '(?:am|pm)',
}

const DATE_FORMAT_PATTERN = /'([^']*)'|YYYY|yyyy|uuuu|yy|YY|uu|y|Y|u|MMMM|MMM|MM|M|EEEE|EEE|EE|E|dd|d|DDD|DD|D|HH|H|KK|K|kk|k|hh|h|mm|m|ss|s|SSS|SS|S|XXX|XX|X|ZZZ|ZZ|Z|z|G|w|W|F|A|a|./g

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function formatToRegExp(format: string): RegExp {
  const pattern = format.replace(
    DATE_FORMAT_PATTERN,
    (match: string, literal: string | undefined): string => {
      if (literal !== undefined) return escapeRegExp(literal)
      return DATE_FORMAT_TOKENS[match] ?? escapeRegExp(match)
    },
  )
  return new RegExp(`^${pattern}$`)
}

function isValidDateLike(actual: string, matcher: Matcher): boolean {
  /* istanbul ignore if -- reified date/time/datetime matchers include a format */
  if (matcher.format === undefined) {
    const candidate = matcher.match === 'time' ? `1970-01-01T${actual}` : actual
    return !Number.isNaN(Date.parse(candidate))
  }
  return formatToRegExp(matcher.format).test(actual)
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
    case 'time':
      if (typeof actual !== 'string' || !isValidDateLike(actual, matcher)) {
        fail(path, `expected a valid ${matcher.match}`)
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
      throw new SampleMismatchError(`Sample mismatch at ${formatPath(path)}: unsupported matcher unknown`)
    default:
      fail(path, `unsupported matcher ${matcher.match}`)
  }
}
