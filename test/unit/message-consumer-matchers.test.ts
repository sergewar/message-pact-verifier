import {
  applyMatcher,
  deepEqual,
  fail,
} from '../../src/message-consumer-matchers'

describe('message consumer matcher helpers', () => {
  test('deepEqual compares arrays and objects', () => {
    expect(deepEqual([1, { id: 'one' }], [1, { id: 'one' }])).toBe(true)
    expect(deepEqual([1], [1, 2])).toBe(false)
    expect(deepEqual([1], '1')).toBe(false)
    expect(deepEqual({ id: 'one' }, { id: 'one' })).toBe(true)
    expect(deepEqual({ id: 'one' }, { id: 'two' })).toBe(false)
    expect(deepEqual({ id: 'one' }, { name: 'one' })).toBe(false)
    expect(deepEqual({ id: 'one' }, { id: 'one', extra: true })).toBe(false)
    expect(deepEqual({ id: 'one' }, null)).toBe(false)
  })

  test('fail includes the formatted path', () => {
    expect(() => fail(['users', 0, 'id'], 'expected a value'))
      .toThrow('Sample mismatch at $.users[0].id: expected a value')
  })

  test('checks null and object type matchers', () => {
    expect(() => { applyMatcher({ match: 'type' }, null, null, []) }).not.toThrow()
    expect(() => { applyMatcher({ match: 'type' }, null, 'null', []) })
      .toThrow('expected null')
    expect(() => { applyMatcher({ match: 'type' }, {}, {}, []) }).not.toThrow()
    expect(() => { applyMatcher({ match: 'type' }, {}, [], []) })
      .toThrow('expected an object')
    expect(() => { applyMatcher({ match: 'type' }, [], 'not-an-array', []) })
      .toThrow('expected an array')
  })

  test('checks boolean matcher failures', () => {
    expect(() => { applyMatcher({ match: 'boolean' }, true, true, []) }).not.toThrow()
    expect(() => { applyMatcher({ match: 'boolean' }, true, 'true', []) })
      .toThrow('expected a boolean')
  })

  test('checks regex matcher failures for non-string values', () => {
    expect(() => { applyMatcher(
      { match: 'regex', regex: '^value-' },
      'value-a',
      1,
      [],
    ) }).toThrow('expected to match')
    expect(() => { applyMatcher(
      { match: 'regex' },
      'value',
      'value',
      [],
    ) }).not.toThrow()
  })

  test('checks include matcher values', () => {
    expect(() => { applyMatcher(
      { match: 'include', value: 'needle' },
      'needle',
      'haystack-needle',
      [],
    ) }).not.toThrow()
    expect(() => { applyMatcher(
      { match: 'include', value: 'needle' },
      ['needle'],
      ['needle'],
      [],
    ) }).not.toThrow()
    expect(() => { applyMatcher(
      { match: 'include', value: 'needle' },
      ['needle'],
      ['other'],
      [],
    ) }).toThrow('expected an array to include')
    expect(() => { applyMatcher(
      { match: 'include', value: 'needle' },
      'needle',
      1,
      [],
    ) }).toThrow('expected a string or array')
  })

  test.each([
    null,
    undefined,
    '',
    [],
    {},
  ])('checks notEmpty failure for %p', (actual) => {
    expect(() => { applyMatcher({ match: 'notEmpty' }, 'example', actual, []) })
      .toThrow('expected a non-empty value')
  })

  test('checks eachKey matcher values', () => {
    expect(() => { applyMatcher(
      {
        match: 'eachKey',
        rules: [{ match: 'regex', regex: '^key-' }],
      },
      { key: 'value' },
      { 'key-one': 'value' },
      [],
    ) }).not.toThrow()
    expect(() => { applyMatcher(
      {
        match: 'eachKey',
        rules: [{ match: 'regex', regex: '^key-' }],
      },
      { key: 'value' },
      { bad: 'value' },
      [],
    ) }).toThrow('expected to match')
    expect(() => { applyMatcher(
      { match: 'eachKey', rules: [] },
      { key: 'value' },
      [],
      [],
    ) }).toThrow('expected an object')
    expect(() => { applyMatcher(
      { match: 'eachKey' },
      { key: 'value' },
      { key: 'value' },
      [],
    ) }).not.toThrow()
  })

  test('checks eachValue matcher values', () => {
    expect(() => { applyMatcher(
      {
        match: 'eachValue',
        rules: [{ match: 'regex', regex: '^value-' }],
      },
      { key: 'value-a' },
      { other: 'value-b' },
      [],
    ) }).not.toThrow()
    expect(() => { applyMatcher(
      {
        match: 'eachValue',
        rules: [{ match: 'regex', regex: '^value-' }],
      },
      { key: 'value-a' },
      { other: 'bad' },
      [],
    ) }).toThrow('expected to match')
    expect(() => { applyMatcher(
      { match: 'eachValue', rules: [] },
      { key: 'value-a' },
      [],
      [],
    ) }).toThrow('expected an object')
    expect(() => { applyMatcher(
      { match: 'eachValue' },
      'value-a',
      { key: 'value-b' },
      [],
    ) }).not.toThrow()
    expect(() => { applyMatcher(
      {
        match: 'eachValue',
        rules: [{ match: 'regex', regex: '^value-' }],
      },
      {},
      { key: 'value-b' },
      [],
    ) }).not.toThrow()
  })

  test('rejects unsupported matcher types', () => {
    expect(() => { applyMatcher({ match: 'unsupported' }, 'value', 'value', []) })
      .toThrow('unsupported matcher unsupported')
    expect(() => { applyMatcher({}, 'value', 'value', []) })
      .toThrow('unsupported matcher unknown')
  })
})
