import {
  applyMatcher,
  deepEqual,
  fail,
  SampleMismatchError,
} from './message-consumer-matchers'
import { formatPath, parsePath } from './message-consumer-path'
import type {
  Matcher,
  PathToken,
  ReifiedMessage,
  Rule,
} from './message-consumer-types'

const WRAPPER_OR_ROOT_RULE = /^(?:\$|(?:\$\.(?:content|contentType|encoded)|\$\[['"](?:content|contentType|encoded)['"]\]))$/

function hasRuleOutsideWrapper(reified: ReifiedMessage): boolean {
  /* istanbul ignore next -- legacy wrapper shape without type/rules keeps payload direct */
  const body = reified.matchingRules?.body ?? {}
  return Object.keys(body).some((path) => !WRAPPER_OR_ROOT_RULE.test(path))
}

function unwrapContents(reified: ReifiedMessage): unknown {
  const contents = reified.contents
  const wrapperShape = typeof contents === 'object'
    && contents !== null
    && Object.keys(contents).length === 3
    && 'content' in contents
    && 'contentType' in contents
    && 'encoded' in contents
  const isWrapper = reified.type === 'Asynchronous/Messages'
    || (wrapperShape && hasRuleOutsideWrapper(reified))
  return isWrapper ? (contents as { content: unknown }).content : contents
}

function compareAtPath(
  expected: unknown,
  actual: unknown,
  path: PathToken[],
  rules: Record<string, Rule>,
): void {
  const ruleKey = formatPath(path)
  const rule = Object.prototype.hasOwnProperty.call(rules, ruleKey)
    ? rules[ruleKey]
    : undefined
  if (rule !== undefined) {
    const matchers = rule.matchers ?? []
    const matches = (matcher: Matcher): boolean => {
      try {
        applyMatcher(matcher, expected, actual, path)
        return true
      } catch (error) {
        if (error instanceof SampleMismatchError) return false
        throw error
      }
    }

    const passed = rule.combine === 'OR'
      ? matchers.some(matches)
      : matchers.every(matches)
    if (!passed) {
      fail(path, 'matching rule did not match')
    }

    const typeMatcher = matchers.find(
      (matcher) => matcher.match === 'type' && matches(matcher),
    )
    if (typeMatcher && Array.isArray(expected)) {
      const actualArray = actual as unknown[]
      const min = typeMatcher.min ?? 0
      const max = typeMatcher.max
      if (actualArray.length < min) fail(path, `expected at least ${String(min)} entries`)
      if (max !== undefined && actualArray.length > max) {
        fail(path, `expected at most ${String(max)} entries`)
      }

      if (typeMatcher.min !== undefined || typeMatcher.max !== undefined) {
        for (const actualValue of actualArray) {
          compareAtPath(expected[0], actualValue, [...path, '*'], rules)
        }
      } else {
        if (actualArray.length !== expected.length) fail(path, 'expected the same array length')
        for (let index = 0; index < actualArray.length; index += 1) {
          compareAtPath(expected[index], actualArray[index], [...path, index], rules)
        }
      }
      return
    }

    if (typeMatcher && typeof expected === 'object' && expected !== null && !Array.isArray(expected)) {
      const expectedRecord = expected as Record<string, unknown>
      const actualRecord = actual as Record<string, unknown>
      const expectedKeys = Object.keys(expectedRecord)
      const actualKeys = Object.keys(actualRecord)
      if (expectedKeys.length !== actualKeys.length) fail(path, 'expected the same object entries')
      for (const key of expectedKeys) {
        if (!Object.prototype.hasOwnProperty.call(actualRecord, key)) {
          fail([...path, key], 'expected property to exist')
        }
        compareAtPath(expectedRecord[key], actualRecord[key], [...path, key], rules)
      }
      return
    }

    if (typeMatcher && typeof expected !== 'object') return
    if (matchers.some((matcher) => matcher.match === 'regex')) return
    if (matchers.some((matcher) => matcher.match === 'arrayContains')) {
      if (!Array.isArray(actual)) fail(path, 'expected an array')
      const arrayMatcher = matchers.find(
        (matcher) => matcher.match === 'arrayContains',
      ) as Matcher
      for (const variant of arrayMatcher.variants ?? []) {
        const matched = (actual as unknown[]).some((candidate, index) => {
          try {
            const variantRules: Record<string, Rule> = {}
            for (const [rulePath, variantRule] of Object.entries(variant.rules)) {
              const fullPath = [...path, index, ...parsePath(rulePath)]
              variantRules[formatPath(fullPath)] = variantRule
            }
            compareAtPath(
              (expected as unknown[])[variant.index],
              candidate,
              [...path, index],
              variantRules,
            )
            return true
          } catch (error) {
            if (error instanceof SampleMismatchError) return false
            throw error
          }
        })
        if (!matched) fail(path, 'arrayContaining variant did not match')
      }
      return
    }
    if (matchers.some((matcher) => matcher.match === 'values')) {
      if (typeof expected !== 'object' || expected === null || Array.isArray(expected)) {
        fail(path, 'expected an object')
      }
      if (typeof actual !== 'object' || actual === null || Array.isArray(actual)) {
        fail(path, 'expected an object')
      }
      const expectedRecord = expected as Record<string, unknown>
      const actualRecord = actual as Record<string, unknown>
      const expectedValues = Object.values(expectedRecord)
      const actualValues = Object.values(actualRecord)
      if (expectedValues.length === 0) return
      for (const value of actualValues) {
        compareAtPath(expectedValues[0], value, [...path, '*'], rules)
      }
      return
    }
    if (matchers.some((matcher) => matcher.match === 'eachKey')) return
    if (matchers.some((matcher) => matcher.match === 'eachValue')) return
    return
  }

  if (Array.isArray(expected)) {
    if (!Array.isArray(actual)) fail(path, 'expected an array')
    const actualArray = actual as unknown[]
    if (expected.length !== actualArray.length) fail(path, 'expected the same array length')
    for (let index = 0; index < expected.length; index += 1) {
      compareAtPath(expected[index], actualArray[index], [...path, index], rules)
    }
    return
  }

  if (typeof expected === 'object' && expected !== null) {
    if (typeof actual !== 'object' || actual === null || Array.isArray(actual)) {
      fail(path, 'expected an object')
    }
    const expectedRecord = expected as Record<string, unknown>
    const actualRecord = actual as Record<string, unknown>
    const expectedKeys = Object.keys(expectedRecord)
    const actualKeys = Object.keys(actualRecord)
    if (expectedKeys.length !== actualKeys.length) fail(path, 'expected the same object entries')
    for (const key of expectedKeys) {
      if (!Object.prototype.hasOwnProperty.call(actualRecord, key)) {
        fail([...path, key], 'expected property to exist')
      }
      compareAtPath(expectedRecord[key], actualRecord[key], [...path, key], rules)
    }
    return
  }

  if (!deepEqual(expected, actual)) fail(path, 'expected an equal value')
}

export function compareMessageSample(reifiedMessage: string, sample: unknown): void {
  const reified = JSON.parse(reifiedMessage) as ReifiedMessage
  const bodyRules = Object.fromEntries(
    Object.entries(reified.matchingRules?.body ?? {}).map(([path, rule]) => [
      formatPath(parsePath(path)),
      rule,
    ]),
  )
  compareAtPath(unwrapContents(reified), sample, [], bodyRules)
}
