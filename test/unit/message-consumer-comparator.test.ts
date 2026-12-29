import { compareMessageSample } from '../../src/message-consumer-comparator'

describe('compareMessageSample', () => {
  test('compares direct v3 content', () => {
    const reifiedMessage = JSON.stringify({
      contents: {
        id: 'id',
        count: 1,
      },
      matchingRules: {
        body: {
          '$.id': { matchers: [{ match: 'type' }] },
          '$.count': { matchers: [{ match: 'integer' }] },
        },
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, {
      id: 'one',
      count: 2,
    }) }).not.toThrow()
  })

  test('unwraps v4 content', () => {
    const reifiedMessage = JSON.stringify({
      contents: {
        content: {
          id: 'id',
        },
        contentType: 'application/json',
        encoded: false,
      },
      matchingRules: {
        body: {
          '$.id': { matchers: [{ match: 'type' }] },
        },
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, {
      id: 'one',
    }) }).not.toThrow()
  })

  test('compares primitive root content', () => {
    const reifiedMessage = JSON.stringify({
      contents: 'id',
      matchingRules: {
        body: {
          '$': { matchers: [{ match: 'type' }] },
        },
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, 'one') }).not.toThrow()
  })

  test('compares array root content', () => {
    const reifiedMessage = JSON.stringify({
      contents: [{ id: 'id' }],
      matchingRules: {
        body: {
          '$': { matchers: [{ match: 'type', min: 1 }] },
          '$[*].id': { matchers: [{ match: 'type' }] },
        },
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, [
      { id: 'one' },
      { id: 'two' },
    ]) }).not.toThrow()
  })

  test('throws the mismatch path', () => {
    const reifiedMessage = JSON.stringify({
      contents: {
        event: 'CREATED',
      },
      matchingRules: {
        body: {
          '$.event': {
            matchers: [{ match: 'regex', regex: '^CREATED$' }],
          },
        },
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, {
      event: 'INVALID',
    }) }).toThrow('Sample mismatch at $.event')
  })

  test('rethrows non-TypeError matcher failures', () => {
    const reifiedMessage = JSON.stringify({
      contents: {
        event: 'CREATED',
      },
      matchingRules: {
        body: {
          '$.event': {
            matchers: [{ match: 'regex', regex: '[' }],
          },
        },
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, {
      event: 'CREATED',
    }) }).toThrow(SyntaxError)
  })

  test('checks object type matcher failures', () => {
    const reifiedMessage = JSON.stringify({
      contents: {
        id: 'id',
      },
      matchingRules: {
        body: {
          '$': { matchers: [{ match: 'type' }] },
        },
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, []) })
      .toThrow('Sample mismatch at $: matching rule did not match')
    expect(() => { compareMessageSample(reifiedMessage, { name: 'one' }) })
      .toThrow('Sample mismatch at $.id: expected property to exist')
  })

  test('checks values matcher failures', () => {
    const arrayReifiedMessage = JSON.stringify({
      contents: [],
      matchingRules: {
        body: {
          '$': { matchers: [{ match: 'values' }] },
        },
      },
    })
    expect(() => { compareMessageSample(arrayReifiedMessage, []) })
      .toThrow('Sample mismatch at $: expected an object')

    const objectReifiedMessage = JSON.stringify({
      contents: {
        key: 'value',
      },
      matchingRules: {
        body: {
          '$': { matchers: [{ match: 'values' }] },
        },
      },
    })
    expect(() => { compareMessageSample(objectReifiedMessage, 'bad') })
      .toThrow('Sample mismatch at $: expected an object')
  })

  test('checks object comparison failures without rules', () => {
    const reifiedMessage = JSON.stringify({
      contents: {
        id: 'id',
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, []) })
      .toThrow('Sample mismatch at $: expected an object')
    expect(() => { compareMessageSample(reifiedMessage, { name: 'one' }) })
      .toThrow('Sample mismatch at $.id: expected property to exist')
  })

  test('rethrows non-TypeError arrayContaining failures', () => {
    const reifiedMessage = JSON.stringify({
      contents: [[{ id: 'id' }]],
      matchingRules: {
        body: {
          '$': {
            matchers: [{
              match: 'arrayContains',
              variants: [{
                index: 0,
                rules: {
                  '$[0].id': {
                    matchers: [{ match: 'regex', regex: '[' }],
                  },
                },
              }],
            }],
          },
        },
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, [[{ id: 'one' }]]) })
      .toThrow(SyntaxError)
  })

  test('supports OR matcher rules', () => {
    const reifiedMessage = JSON.stringify({
      contents: {
        event: 'CREATED',
      },
      matchingRules: {
        body: {
          '$.event': {
            combine: 'OR',
            matchers: [
              { match: 'regex', regex: '^UPDATED$' },
              { match: 'regex', regex: '^CREATED$' },
            ],
          },
        },
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, {
      event: 'CREATED',
    }) }).not.toThrow()
  })

  test('supports rules without matchers', () => {
    const reifiedMessage = JSON.stringify({
      contents: {
        id: 'id',
      },
      matchingRules: {
        body: {
          '$': {},
        },
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, {
      id: 'id',
    }) }).not.toThrow()
  })

  test('checks object type matcher key count failures', () => {
    const reifiedMessage = JSON.stringify({
      contents: {
        id: 'id',
      },
      matchingRules: {
        body: {
          '$': { matchers: [{ match: 'type' }] },
        },
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, {
      id: 'one',
      extra: true,
    }) }).toThrow('Sample mismatch at $: expected the same object entries')
  })

  test('checks arrayContaining non-array and empty variants', () => {
    const nonArrayReifiedMessage = JSON.stringify({
      contents: [[{ id: 'id' }]],
      matchingRules: {
        body: {
          '$': {
            matchers: [{
              match: 'arrayContains',
              variants: [{
                index: 0,
                rules: {},
              }],
            }],
          },
        },
      },
    })
    expect(() => { compareMessageSample(nonArrayReifiedMessage, 'bad') })
      .toThrow('Sample mismatch at $: expected an array')

    const emptyVariantsReifiedMessage = JSON.stringify({
      contents: [],
      matchingRules: {
        body: {
          '$': {
            matchers: [{ match: 'arrayContains' }],
          },
        },
      },
    })
    expect(() => { compareMessageSample(emptyVariantsReifiedMessage, []) })
      .not.toThrow()
  })

  test('checks values matcher empty expected values', () => {
    const reifiedMessage = JSON.stringify({
      contents: {},
      matchingRules: {
        body: {
          '$': { matchers: [{ match: 'values' }] },
        },
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, {}) }).not.toThrow()
  })

  test('checks array comparison failures without rules', () => {
    const reifiedMessage = JSON.stringify({
      contents: [1],
    })

    expect(() => { compareMessageSample(reifiedMessage, 'bad') })
      .toThrow('Sample mismatch at $: expected an array')
    expect(() => { compareMessageSample(reifiedMessage, [1, 2]) })
      .toThrow('Sample mismatch at $: expected the same array length')
  })

  test('applies matching rules to keys containing dots and brackets', () => {
    const reifiedMessage = JSON.stringify({
      contents: {
        'a.b': 'id',
        'items[0]': 'value',
      },
      matchingRules: {
        body: {
          "$['a.b']": { matchers: [{ match: 'type' }] },
          "$['items[0]']": { matchers: [{ match: 'regex', regex: '^value$' }] },
        },
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, {
      'a.b': 'different',
      'items[0]': 'value',
    }) }).not.toThrow()
    expect(() => { compareMessageSample(reifiedMessage, {
      'a.b': 'different',
      'items[0]': 'invalid',
    }) }).toThrow("Sample mismatch at $['items[0]']")
  })

  test('keeps spec 3 payload with wrapper-like keys direct with field rules', () => {
    const reifiedMessage = JSON.stringify({
      contents: {
        content: 'payload',
        contentType: 'text/plain',
        encoded: false,
      },
      matchingRules: {
        body: {
          '$.content': { matchers: [{ match: 'type' }] },
        },
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, {
      content: 'different',
      contentType: 'text/plain',
      encoded: false,
    }) }).not.toThrow()
  })

  test('keeps spec 3 payload with wrapper-like keys direct with a root rule', () => {
    const reifiedMessage = JSON.stringify({
      contents: {
        content: 'payload',
        contentType: 'text/plain',
        encoded: false,
      },
      matchingRules: {
        body: {
          '$': { matchers: [{ match: 'type' }] },
        },
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, {
      content: 'payload',
      contentType: 'text/plain',
      encoded: false,
    }) }).not.toThrow()
    expect(() => { compareMessageSample(reifiedMessage, {
      content: 'other',
      contentType: 'text/plain',
      encoded: false,
    }) }).toThrow('Sample mismatch at $.content')
  })

  test('keeps spec 3 payload with wrapper-like keys direct without rules', () => {
    const reifiedMessage = JSON.stringify({
      contents: {
        content: 'payload',
        contentType: 'text/plain',
        encoded: false,
      },
    })

    expect(() => { compareMessageSample(reifiedMessage, {
      content: 'payload',
      contentType: 'text/plain',
      encoded: false,
    }) }).not.toThrow()
  })
})
