import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

jest.mock('@pact-foundation/pact', () => ({
  MessageConsumerPact: jest.requireActual('@pact-foundation/pact/src/messageConsumerPact').MessageConsumerPact,
  MatchersV3: jest.requireActual('@pact-foundation/pact/src/v3/matchers'),
}))

import { MatchersV3 } from '@pact-foundation/pact'
import { CustomMessageConsumerPact } from '../../src/message-consumer'
import {
  v3CombinationContent,
  v3CombinationSample,
  v3RootMatcherCases,
  v3MatcherContent,
  v3MatcherSample,
} from './v3-matcher-mutations'

describe('CustomMessageConsumerPact v3 matchers', () => {
  let dir: string

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pact-message-consumer-v3-'))
  })

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true })
  })

  test.each(v3RootMatcherCases)(
    'compares a root %s sample without a JSON object wrapper',
    async (
    _name,
    matcher,
    sample,
    ) => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact.withContent(matcher).verifyBySample(sample)).resolves.toBeUndefined()
    },
  )

  test.each([
    ['string', 'MessageName'],
    ['number', 33],
    ['boolean', true],
    ['array', [1, true, 'three']],
    ['object', {
      field1: 'one',
      field2: 1,
      field3: [1, true, 'three'],
    }],
  ])('compares an exact %s root sample', async (_name, sample) => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact.withContent(sample).verifyBySample(sample)).resolves.toBeUndefined()
  })

  test('compares combined matcher scenarios', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact
      .withContent(v3CombinationContent)
      .verifyBySample(v3CombinationSample)).resolves.toBeUndefined()
  })

  test('exposes the MessageConsumerPact methods with fluent return types', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    const fluentPact = pact
      .given({ name: 'state', params: { id: '1' } })
      .expectsToReceive('description')
      .withMetadata({ key: 'value' })
      .withContent({ ok: true })

    expect(fluentPact).toBe(pact)
    expect(pact.json()).toHaveProperty('contentType')
    await expect(pact.verify(() => Promise.resolve(undefined))).resolves.toBeUndefined()

    expect(pact.withTextContent('text', 'text/plain')).toBe(pact)
    expect(pact.withBinaryContent(Buffer.from('binary'), 'application/octet-stream')).toBe(pact)
    expect(pact.json()).toHaveProperty('contentType')
  })

  test('verifies text content samples', async () => {
    const matchingPact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })
    await expect(matchingPact
      .withTextContent('text message', 'text/plain')
      .verifyBySample('text message')).resolves.toBeUndefined()

    const mismatchingPact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })
    await expect(mismatchingPact
      .withTextContent('text message', 'text/plain')
      .verifyBySample('different')).rejects.toThrow('Sample mismatch at $')
  })

  test('verifies binary content Buffer samples', async () => {
    const matchingPact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })
    await expect(matchingPact
      .withBinaryContent(Buffer.from('binary'), 'application/octet-stream')
      .verifyBySample(Buffer.from('binary'))).resolves.toBeUndefined()

    const mismatchingPact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })
    await expect(mismatchingPact
      .withBinaryContent(Buffer.from('binary'), 'application/octet-stream')
      .verifyBySample(Buffer.from('different'))).rejects.toThrow('Sample mismatch at $')
  })

  test('creates the pact JSON file after verification', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact
      .withContent(MatchersV3.like('id'))
      .verifyBySample('one')).resolves.toBeUndefined()

    const pactFile = path.join(dir, 'C-P.json')
    expect(fs.existsSync(pactFile)).toBe(true)

    const pactJson = JSON.parse(fs.readFileSync(pactFile, 'utf8')) as {
      consumer: { name: string };
      provider: { name: string };
    }
    expect(pactJson.consumer.name).toBe('C')
    expect(pactJson.provider.name).toBe('P')
  })

  test.each([
    ['type', MatchersV3.like('value'), 1, '$.value'],
    ['object type', MatchersV3.like({ id: 'id' }), { id: 1 }, '$.value.id'],
    ['array type', MatchersV3.like([1]), [1, 2], '$'],
    ['regex', MatchersV3.regex('^a', 'abc'), 'zzz', '$.value'],
    ['integer', MatchersV3.integer(1), 1.5, '$.value'],
    ['decimal', MatchersV3.decimal(1.2), 1, '$.value'],
    ['number', MatchersV3.number(1), 'not-a-number', '$.value'],
    ['boolean', MatchersV3.boolean(true), 'true', '$.value'],
    ['string', MatchersV3.string('value'), 1, '$.value'],
    ['equality', MatchersV3.equal('value'), 'different', '$.value'],
    ['include', MatchersV3.includes('needle'), 'haystack', '$.value'],
    ['null', MatchersV3.nullValue(), 'not-null', '$.value'],
    ['date', MatchersV3.date('yyyy-MM-dd', '2020-01-01'), 'not-a-date', '$.value'],
    ['date format', MatchersV3.date('yyyy-MM-dd', '2020-01-01'), 'January 1, 2020', '$.value'],
    ['time', MatchersV3.time('HH:mm:ss', '12:00:00'), 'not-a-time', '$.value'],
    ['time format', MatchersV3.time('HH:mm', '12:00'), '12:00:00', '$.value'],
    [
      'datetime',
      MatchersV3.datetime("yyyy-MM-dd'T'HH:mm:ss", '2020-01-01T12:00:00'),
      'not-a-datetime',
      '$.value',
    ],
    [
      'datetime format',
      MatchersV3.datetime("yyyy-MM-dd'T'HH:mm:ss", '2020-01-01T12:00:00'),
      'January 1, 2020 12:00:00',
      '$.value',
    ],
    [
      'uuid',
      MatchersV3.uuid('ce118b6e-d8e1-11e7-9296-cec278b6b50a'),
      'not-a-uuid',
      '$.value',
    ],
    ['url', MatchersV3.url(['users', '123']), 'http://example.com/not-users/123', '$.value'],
    [
      'url2',
      MatchersV3.url2('http://example.com', ['users', '123']),
      'http://example.com/not-users/123',
      '$.value',
    ],
    ['provider state', MatchersV3.fromProviderState('${id}', '1'), 2, '$.value'],
  ])('rejects mismatched %s matcher', async (_name, matcher, sample, expectedPath) => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact.withContent({ value: matcher }).verifyBySample({ value: sample }))
      .rejects.toThrow(`Sample mismatch at ${expectedPath}`)
  })

  test.each([
    [
      'atLeastLike minimum',
      MatchersV3.atLeastLike({ id: MatchersV3.like('id') }, 1),
      [],
      '$.items',
    ],
    [
      'atMostLike maximum',
      MatchersV3.atMostLike({ id: MatchersV3.like('id') }, 2),
      [{ id: 'one' }, { id: 'two' }, { id: 'three' }],
      '$.items',
    ],
    [
      'constrainedArrayLike minimum',
      MatchersV3.constrainedArrayLike({ id: MatchersV3.like('id') }, 1, 2),
      [],
      '$.items',
    ],
    [
      'constrainedArrayLike maximum',
      MatchersV3.constrainedArrayLike({ id: MatchersV3.like('id') }, 1, 2),
      [{ id: 'one' }, { id: 'two' }, { id: 'three' }],
      '$.items',
    ],
  ])('rejects mismatched %s', async (_name, matcher, sample, expectedPath) => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact.withContent({ items: matcher }).verifyBySample({ items: sample }))
      .rejects.toThrow(`Sample mismatch at ${expectedPath}`)
  })

  test('rejects mismatched arrayContaining variants', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact.withContent({
      items: MatchersV3.arrayContaining([
        {
          id: MatchersV3.like('id'),
        },
      ]),
    }).verifyBySample({
      items: [[{ id: 42 }]],
    })).rejects.toThrow('Sample mismatch at $.items')
  })

  test.each([
    [
      'eachKeyMatches',
      MatchersV3.eachKeyMatches(
        { key: 'value' },
        MatchersV3.regex('^key-', 'key-a'),
      ),
      { bad: 'value' },
      '$.lookup',
    ],
    [
      'eachValueMatches',
      MatchersV3.eachValueMatches(
        { key: 'value' },
        MatchersV3.regex('^value-', 'value-a'),
      ),
      { key: 'bad' },
      '$.lookup',
    ],
    [
      'eachKeyLike',
      MatchersV3.eachKeyLike('key', MatchersV3.like('value')),
      { key: 1 },
      '$.lookup[*]',
    ],
  ])('rejects mismatched %s matcher', async (_name, matcher, sample, expectedPath) => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact.withContent({ lookup: matcher }).verifyBySample({ lookup: sample }))
      .rejects.toThrow(`Sample mismatch at ${expectedPath}`)
  })

  test('compares all V3 matcher types', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact
      .withContent(v3MatcherContent)
      .verifyBySample(v3MatcherSample)).resolves.toBeUndefined()
  })

  test('compares deeply nested arrays and objects', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact.withContent({
      envelope: {
        batches: MatchersV3.eachLike({
          id: MatchersV3.like('batch-id'),
          rows: MatchersV3.eachLike({
            id: MatchersV3.integer(1),
            values: [
              MatchersV3.eachLike(MatchersV3.like('value')),
              MatchersV3.eachLike(MatchersV3.regex('^x', 'x-value')),
            ],
          }),
        }),
      },
    }).verifyBySample({
      envelope: {
        batches: [
          {
            id: 'batch-a',
            rows: [
              {
                id: 10,
                values: [
                  ['alpha', 'beta'],
                  ['xray', 'xylophone'],
                ],
              },
              {
                id: 11,
                values: [
                  ['gamma'],
                  ['xenon'],
                ],
              },
            ],
          },
          {
            id: 'batch-b',
            rows: [
              {
                id: 12,
                values: [
                  ['delta'],
                  ['xerox'],
                ],
              },
            ],
          },
        ],
      },
    })).resolves.toBeUndefined()
  })

  test('compares complex eachLike object combinations', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact.withContent({
      records: MatchersV3.eachLike({
        id: MatchersV3.like('record-id'),
        profile: {
          name: MatchersV3.like('name'),
          flags: MatchersV3.eachLike(MatchersV3.boolean(true)),
        },
        details: {
          tags: MatchersV3.eachLike(MatchersV3.regex('^tag-', 'tag-a')),
          groups: MatchersV3.eachLike({
            name: MatchersV3.like('group-name'),
            values: MatchersV3.eachLike(MatchersV3.integer(1)),
          }),
        },
        variants: MatchersV3.arrayContaining([
          {
            kind: MatchersV3.regex('^kind-', 'kind-a'),
            value: MatchersV3.integer(1),
          },
        ]),
        metadata: MatchersV3.eachKeyMatches(
          { key: 'value' },
          MatchersV3.like('key'),
        ),
        lookup: MatchersV3.eachValueMatches(
          { key: 'value' },
          MatchersV3.like('value'),
        ),
        children: MatchersV3.eachLike({
          code: MatchersV3.regex('^code-', 'code-a'),
          payload: {
            active: MatchersV3.boolean(true),
          },
        }),
      }),
    }).verifyBySample({
      records: [
        {
          id: 'record-a',
          profile: {
            name: 'Ada',
            flags: [false],
          },
          details: {
            tags: ['tag-one', 'tag-two'],
            groups: [
              {
                name: 'group-a',
                values: [10, 11],
              },
              {
                name: 'group-b',
                values: [12],
              },
            ],
          },
          variants: [[
            {
              kind: 'kind-a',
              value: 20,
            },
          ]],
          metadata: {
            anotherKey: 'ignored',
          },
          lookup: {
            anotherKey: 'different',
          },
          children: [
            {
              code: 'code-a',
              payload: {
                active: false,
              },
            },
          ],
        },
        {
          id: 'record-b',
          profile: {
            name: 'Grace',
            flags: [true],
          },
          details: {
            tags: ['tag-three'],
            groups: [
              {
                name: 'group-c',
                values: [13],
              },
            ],
          },
          variants: [[
            {
              kind: 'kind-b',
              value: 21,
            },
          ]],
          metadata: {
            thirdKey: 'ignored',
          },
          lookup: {
            thirdKey: 'another',
          },
          children: [
            {
              code: 'code-b',
              payload: {
                active: true,
              },
            },
          ],
        },
      ],
    })).resolves.toBeUndefined()
  })

  test('compares complex object field combinations', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact.withContent({
      field1: 'one',
      field2: MatchersV3.string('two'),
      field3: 1,
      field4: MatchersV3.integer(4),
      field5: ['four', 2, true],
      field6: ['four', MatchersV3.integer(2), true],
      field9: {
        nestedString: 'nested',
        nestedObject: {
          id: 1,
          active: true,
        },
        nestedArray: [
          { name: 'a' },
          { name: 'b' },
        ],
      },
      field10: MatchersV3.like({
        nestedString: MatchersV3.like('nested'),
        nestedObject: {
          id: MatchersV3.integer(1),
          active: MatchersV3.boolean(true),
        },
        nestedArray: MatchersV3.eachLike({
          name: MatchersV3.like('name'),
          flags: MatchersV3.eachLike(MatchersV3.boolean(true)),
        }),
      }),
    }).verifyBySample({
      field1: 'one',
      field2: 'different',
      field3: 1,
      field4: 5,
      field5: ['four', 2, true],
      field6: ['four', 6, true],
      field9: {
        nestedString: 'nested',
        nestedObject: {
          id: 1,
          active: true,
        },
        nestedArray: [
          { name: 'a' },
          { name: 'b' },
        ],
      },
      field10: {
        nestedString: 'different',
        nestedObject: {
          id: 2,
          active: false,
        },
        nestedArray: [
          {
            name: 'c',
            flags: [true, false],
          },
          {
            name: 'd',
            flags: [false],
          },
        ],
      },
    })).resolves.toBeUndefined()
  })

  test('rejects mismatched nested eachLike object values', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact.withContent({
      records: MatchersV3.eachLike({
        details: {
          groups: MatchersV3.eachLike({
            values: MatchersV3.eachLike(MatchersV3.integer(1)),
          }),
        },
      }),
    }).verifyBySample({
      records: [
        {
          details: {
            groups: [
              {
                values: ['not-an-integer'],
              },
            ],
          },
        },
      ],
    })).rejects.toThrow('Sample mismatch at $.records[*].details.groups[*].values[*]')
  })

  test('supports notEmpty matching rules', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })
    pact.withContent({ placeholder: 'value' });
    (pact as unknown as {
      message: { reifyMessage(): string };
    }).message = {
      reifyMessage: () => JSON.stringify({
        contents: { value: 'example' },
        matchingRules: {
          body: {
            '$.value': { matchers: [{ match: 'notEmpty' }] },
          },
        },
      }),
    }

    await expect(pact.verifyBySample({ value: 'sample' }))
      .resolves.toBeUndefined()
  })

  test('rejects a mismatched sample', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact.withContent({
      event: MatchersV3.regex('^(CREATED|UPDATED|DELETED)$', 'UPDATED'),
    }).verifyBySample({ event: 'INVALID' })).rejects.toThrow('Sample mismatch at $.event')
  })
})
