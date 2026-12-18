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
  v3RootMatcherCases,
  v3MatcherContent,
  v3MatcherSample,
} from '../v3/v3-matcher-mutations'
import {
  v4CombinationContent,
  v4CombinationSample,
} from './v4-matcher-mutations'

describe('CustomMessageConsumerPact v4', () => {
  let dir: string

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pact-message-consumer-v4-'))
  })

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true })
  })

  test('compares all V3 matcher types with v4 pact specification', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 4,
    })

    await expect(pact
      .withContent(v3MatcherContent)
      .verifyBySample(v3MatcherSample)).resolves.toBeUndefined()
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
      spec: 4,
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
      spec: 4,
    })

    await expect(pact.withContent(sample).verifyBySample(sample)).resolves.toBeUndefined()
  })

  test('compares combined matcher scenarios', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 4,
    })

    await expect(pact
      .withContent(v4CombinationContent)
      .verifyBySample(v4CombinationSample)).resolves.toBeUndefined()
  })

  test('compares complex eachLike object combinations', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 4,
    })

    await expect(pact.withContent({
      order: {
        products: MatchersV3.eachLike({
          id: MatchersV3.like('product-id'),
          attributes: {
            tags: MatchersV3.eachLike(MatchersV3.like('tag')),
            matrix: MatchersV3.eachLike(
              MatchersV3.eachLike(MatchersV3.integer(1)),
            ),
            groups: MatchersV3.eachLike({
              name: MatchersV3.like('group-name'),
              members: MatchersV3.eachLike({
                id: MatchersV3.integer(1),
                active: MatchersV3.boolean(true),
              }),
            }),
          },
        }),
      },
    }).verifyBySample({
      order: {
        products: [
          {
            id: 'product-a',
            attributes: {
              tags: ['sale', 'featured'],
              matrix: [
                [10, 11],
                [20, 21],
              ],
              groups: [
                {
                  name: 'group-a',
                  members: [
                    { id: 1, active: true },
                    { id: 2, active: false },
                  ],
                },
              ],
            },
          },
          {
            id: 'product-b',
            attributes: {
              tags: ['clearance'],
              matrix: [
                [30],
              ],
              groups: [
                {
                  name: 'group-b',
                  members: [
                    { id: 3, active: false },
                  ],
                },
              ],
            },
          },
        ],
      },
    })).resolves.toBeUndefined()
  })

  test('compares complex object field combinations', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 4,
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

  test('creates the pact JSON file after verification', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 4,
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

  test('rejects mismatched nested values', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 4,
    })

    await expect(pact.withContent({
      order: {
        products: [
          {
            id: MatchersV3.like('product-id'),
          },
        ],
      },
    }).verifyBySample({
      order: {
        products: [
          {
            id: 42,
          },
        ],
      },
    })).rejects.toThrow('Sample mismatch at $.order.products[0].id')
  })

  test.each([
    [
      'active',
      {
        order: {
          products: [{
            attributes: {
              groups: [{
                members: [{ id: 1, active: 'not-a-boolean' }],
              }],
              matrix: [[1]],
            },
          }],
        },
      },
      '$.order.products[*].attributes.groups[*].members[*].active',
    ],
    [
      'matrix',
      {
        order: {
          products: [{
            attributes: {
              groups: [{
                members: [{ id: 1, active: true }],
              }],
              matrix: [['not-an-integer']],
            },
          }],
        },
      },
      '$.order.products[*].attributes.matrix[*][*]',
    ],
  ])('rejects mismatched nested %s values', async (_name, sample, expectedPath) => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 4,
    })

    await expect(pact.withContent({
      order: {
        products: MatchersV3.eachLike({
          attributes: {
            groups: MatchersV3.eachLike({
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
})
