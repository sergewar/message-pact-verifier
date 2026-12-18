import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

jest.mock('@pact-foundation/pact', () => ({
  MessageConsumerPact: jest.requireActual('@pact-foundation/pact/src/messageConsumerPact').MessageConsumerPact,
  MatchersV2: jest.requireActual('@pact-foundation/pact/src/dsl/matchers'),
}))

import { MatchersV2 } from '@pact-foundation/pact'
import { CustomMessageConsumerPact } from '../../src/message-consumer'
import {
  v2MutationCases,
  v2MutationContent,
  v2MutationSample,
} from './v2-matcher-mutations'

type MutableSample = Record<string, unknown> & {
  rows: Record<string, unknown>[];
};

const baseSample: MutableSample = {
  id: 'record-id',
  event: 'CREATED',
  rows: [
    {
      id: 1,
      values: ['alpha'],
    },
  ],
}

const mutations: [string, (sample: MutableSample) => MutableSample, string][] = [
  ['id type', (sample) => ({ ...sample, id: 1 }), '$.id'],
  ['event regex', (sample) => ({ ...sample, event: 'INVALID' }), '$.event'],
  [
    'row id type',
    (sample) => ({
      ...sample,
      rows: [{ ...sample.rows[0], id: 'not-an-integer' }],
    }),
    '$.rows[0].id',
  ],
  [
    'row value type',
    (sample) => ({
      ...sample,
      rows: [{ ...sample.rows[0], values: [1] }],
    }),
    '$.rows[0].values[0]',
  ],
  ['extra root key', (sample) => ({ ...sample, extra: true }), '$'],
  [
    'missing event',
    (sample) => {
      const mutated = { ...sample }
      delete mutated.event
      return mutated
    },
    '$',
  ],
]

describe('CustomMessageConsumerPact v2 mutations', () => {
  let dir: string

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pact-message-consumer-v2-mutation-'))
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
      id: MatchersV2.like('id'),
      event: MatchersV2.regex({ generate: 'CREATED', matcher: '^CREATED$' }),
      rows: [
        {
          id: MatchersV2.integer(1),
          values: [MatchersV2.like('value')],
        },
      ],
    }).verifyBySample(sample)).rejects.toThrow(`Sample mismatch at ${expectedPath}`)
  })

  test.each(v2MutationCases)(
    'rejects a mutated %s matcher sample',
    async (_name, mutate, expectedPath) => {
      const pact = new CustomMessageConsumerPact({
        consumer: 'C',
        provider: 'P',
        dir,
        spec: 3,
      })
      const sample = mutate(structuredClone(v2MutationSample))

      await expect(pact
        .withContent(v2MutationContent)
        .verifyBySample(sample))
        .rejects.toThrow(`Sample mismatch at ${expectedPath}`)
    },
  )
})
