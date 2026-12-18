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
  v4MutationCases,
  v4MutationContent,
  v4MutationSample,
} from './v4-matcher-mutations'

interface MutableSample {
  order: {
    products: {
      id: unknown;
      attributes: {
        tags: unknown[];
        groups: {
          name: unknown;
          members: {
            id: unknown;
            active: unknown;
          }[];
        }[];
        matrix: unknown[][];
      };
    }[];
  };
}

const baseSample: MutableSample = {
  order: {
    products: [
      {
        id: 'product-id',
        attributes: {
          tags: ['tag-a'],
          groups: [
            {
              name: 'group-a',
              members: [
                {
                  id: 1,
                  active: true,
                },
              ],
            },
          ],
          matrix: [[1, 2]],
        },
      },
    ],
  },
}

const mutations: [string, (sample: MutableSample) => MutableSample, string][] = [
  [
    'product id type',
    (sample) => ({
      ...sample,
      order: {
        ...sample.order,
        products: [{ ...sample.order.products[0], id: 1 }],
      },
    }),
    '$.order.products[*].id',
  ],
  [
    'tag type',
    (sample) => ({
      ...sample,
      order: {
        ...sample.order,
        products: [{
          ...sample.order.products[0],
          attributes: {
            ...sample.order.products[0].attributes,
            tags: [1],
          },
        }],
      },
    }),
    '$.order.products[*].attributes.tags[*]',
  ],
  [
    'group name type',
    (sample) => ({
      ...sample,
      order: {
        ...sample.order,
        products: [{
          ...sample.order.products[0],
          attributes: {
            ...sample.order.products[0].attributes,
            groups: [{
              ...sample.order.products[0].attributes.groups[0],
              name: 1,
            }],
          },
        }],
      },
    }),
    '$.order.products[*].attributes.groups[*].name',
  ],
  [
    'member id type',
    (sample) => ({
      ...sample,
      order: {
        ...sample.order,
        products: [{
          ...sample.order.products[0],
          attributes: {
            ...sample.order.products[0].attributes,
            groups: [{
              ...sample.order.products[0].attributes.groups[0],
              members: [{
                ...sample.order.products[0].attributes.groups[0].members[0],
                id: 'not-an-integer',
              }],
            }],
          },
        }],
      },
    }),
    '$.order.products[*].attributes.groups[*].members[*].id',
  ],
  [
    'member active type',
    (sample) => ({
      ...sample,
      order: {
        ...sample.order,
        products: [{
          ...sample.order.products[0],
          attributes: {
            ...sample.order.products[0].attributes,
            groups: [{
              ...sample.order.products[0].attributes.groups[0],
              members: [{
                ...sample.order.products[0].attributes.groups[0].members[0],
                active: 'true',
              }],
            }],
          },
        }],
      },
    }),
    '$.order.products[*].attributes.groups[*].members[*].active',
  ],
  [
    'matrix integer',
    (sample) => ({
      ...sample,
      order: {
        ...sample.order,
        products: [{
          ...sample.order.products[0],
          attributes: {
            ...sample.order.products[0].attributes,
            matrix: [['not-an-integer']],
          },
        }],
      },
    }),
    '$.order.products[*].attributes.matrix[*][*]',
  ],
  [
    'extra product key',
    (sample) => ({
      ...sample,
      order: {
        ...sample.order,
        products: [{
          ...sample.order.products[0],
          extra: true,
        }],
      },
    }),
    '$.order.products[*]',
  ],
]

describe('CustomMessageConsumerPact v4 mutations', () => {
  let dir: string

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pact-message-consumer-v4-mutation-'))
  })

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true })
  })

  test.each(mutations)('rejects a mutated %s sample', async (_name, mutate, expectedPath) => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 4,
    })
    const sample = mutate(structuredClone(baseSample))

    await expect(pact.withContent({
      order: {
        products: MatchersV3.eachLike({
          id: MatchersV3.like('product-id'),
          attributes: {
            tags: MatchersV3.eachLike(MatchersV3.like('tag')),
            groups: MatchersV3.eachLike({
              name: MatchersV3.like('group-name'),
              members: MatchersV3.eachLike({
                id: MatchersV3.integer(1),
                active: MatchersV3.boolean(true),
              }),
            }),
            matrix: MatchersV3.eachLike(
              MatchersV3.eachLike(MatchersV3.integer(1)),
            ),
          },
        }),
      },
    }).verifyBySample(sample)).rejects.toThrow(`Sample mismatch at ${expectedPath}`)
  })

  test.each(v4MutationCases)(
    'rejects a mutated %s matcher sample',
    async (_name, mutate, expectedPath) => {
      const pact = new CustomMessageConsumerPact({
        consumer: 'C',
        provider: 'P',
        dir,
        spec: 4,
      })
      const sample = mutate(structuredClone(v4MutationSample))

      await expect(pact
        .withContent(v4MutationContent)
        .verifyBySample(sample))
        .rejects.toThrow(`Sample mismatch at ${expectedPath}`)
    },
  )
})
