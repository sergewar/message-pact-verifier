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
  v3MutationCases,
  v3MutationContent,
  v3MutationSample,
} from './v3-matcher-mutations'

interface MutableSample {
  id: unknown;
  count: unknown;
  active: unknown;
  event: unknown;
  nested: {
    tags?: unknown[];
    rows: {
      id: unknown;
      values: unknown[];
    }[];
  };
  variants: {
    kind: unknown;
    value: unknown;
  }[][];
}

const baseSample: MutableSample = {
  id: 'record-id',
  count: 1,
  active: true,
  event: 'CREATED',
  nested: {
    tags: ['tag-a'],
    rows: [
      {
        id: 1,
        values: ['alpha'],
      },
    ],
  },
  variants: [
    [
      {
        kind: 'kind-a',
        value: 1,
      },
    ],
  ],
}

const mutations: [string, (sample: MutableSample) => MutableSample, string][] = [
  ['id type', (sample) => ({ ...sample, id: 1 }), '$.id'],
  ['count type', (sample) => ({ ...sample, count: 1.5 }), '$.count'],
  ['active type', (sample) => ({ ...sample, active: 'true' }), '$.active'],
  ['event regex', (sample) => ({ ...sample, event: 'INVALID' }), '$.event'],
  [
    'nested tag regex',
    (sample) => ({
      ...sample,
      nested: {
        ...sample.nested,
        tags: ['invalid'],
      },
    }),
    '$.nested.tags[*]',
  ],
  [
    'nested row id',
    (sample) => ({
      ...sample,
      nested: {
        ...sample.nested,
        rows: [{ ...sample.nested.rows[0], id: 'not-an-integer' }],
      },
    }),
    '$.nested.rows[*].id',
  ],
  [
    'nested row value',
    (sample) => ({
      ...sample,
      nested: {
        ...sample.nested,
        rows: [{ ...sample.nested.rows[0], values: [1] }],
      },
    }),
    '$.nested.rows[*].values[*]',
  ],
  [
    'arrayContaining kind',
    (sample) => ({
      ...sample,
      variants: [[{ ...sample.variants[0][0], kind: 'invalid' }]],
    }),
    '$.variants',
  ],
  [
    'arrayContaining value',
    (sample) => ({
      ...sample,
      variants: [[{ ...sample.variants[0][0], value: 1.5 }]],
    }),
    '$.variants',
  ],
  ['extra root key', (sample) => ({ ...sample, extra: true }), '$'],
  [
    'missing nested tags',
    (sample) => ({
      ...sample,
      nested: {
        rows: sample.nested.rows,
      },
    }),
    '$.nested',
  ],
  [
    'empty eachLike array',
    (sample) => ({
      ...sample,
      nested: {
        ...sample.nested,
        rows: [],
      },
    }),
    '$.nested.rows',
  ],
]

describe('CustomMessageConsumerPact v3 mutations', () => {
  let dir: string

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pact-message-consumer-v3-mutation-'))
  })

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true })
  })

  test.each(mutations)('rejects a mutated %s sample', async (_name, mutate, expectedPath) => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })
    const sample = mutate(structuredClone(baseSample))

    await expect(pact.withContent({
      id: MatchersV3.like('id'),
      count: MatchersV3.integer(1),
      active: MatchersV3.boolean(true),
      event: MatchersV3.regex('^CREATED$', 'CREATED'),
      nested: {
        tags: MatchersV3.eachLike(MatchersV3.regex('^tag-', 'tag-a')),
        rows: MatchersV3.eachLike({
          id: MatchersV3.integer(1),
          values: MatchersV3.eachLike(MatchersV3.like('value')),
        }),
      },
      variants: MatchersV3.arrayContaining([
        {
          kind: MatchersV3.regex('^kind-', 'kind-a'),
          value: MatchersV3.integer(1),
        },
      ]),
    }).verifyBySample(sample)).rejects.toThrow(`Sample mismatch at ${expectedPath}`)
  })

  test.each(v3MutationCases)(
    'rejects a mutated %s matcher sample',
    async (_name, mutate, expectedPath) => {
      const pact = new CustomMessageConsumerPact({
        consumer: 'C',
        provider: 'P',
        dir,
        spec: 3,
      })
      const sample = mutate(structuredClone(v3MutationSample))

      await expect(pact
        .withContent(v3MutationContent)
        .verifyBySample(sample))
        .rejects.toThrow(`Sample mismatch at ${expectedPath}`)
    },
  )
})
