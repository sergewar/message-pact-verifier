import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

jest.mock('@pact-foundation/pact', () => ({
  MessageConsumerPact: jest.requireActual('@pact-foundation/pact/src/messageConsumerPact').MessageConsumerPact,
  MatchersV2: jest.requireActual('@pact-foundation/pact/src/dsl/matchers'),
}))

import { MatchersV2 } from '@pact-foundation/pact'
import { CustomMessageConsumerPact } from '../../src/message-consumer'

describe('CustomMessageConsumerPact v2 matchers', () => {
  let dir: string

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pact-message-consumer-v2-'))
  })

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true })
  })

  test('compares a primitive sample without a JSON object wrapper', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact
      .withContent(MatchersV2.like('id'))
      .verifyBySample('one')).resolves.toBeUndefined()
  })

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

  test.each([
    ['somethingLike', MatchersV2.somethingLike('value'), 1],
    ['like', MatchersV2.like('value'), 1],
    ['term', MatchersV2.term({ generate: 'abc-123', matcher: '^[a-z]+-\\d+$' }), 'bad'],
    ['regex', MatchersV2.regex({ generate: 'xyz-9', matcher: '^[a-z]+-\\d+$' }), 'bad'],
    ['email', MatchersV2.email('a@b.com'), 'bad'],
    ['uuid', MatchersV2.uuid('ce118b6e-d8e1-11e7-9296-cec278b6b50a'), 'bad'],
    ['ipv4', MatchersV2.ipv4Address('127.0.0.1'), 'bad'],
    ['ipv6', MatchersV2.ipv6Address('::1'), 'bad'],
    ['datetime', MatchersV2.iso8601DateTime('2015-08-06T16:53:10+01:00'), 'bad'],
    ['date', MatchersV2.iso8601Date('2013-02-01'), 'bad'],
    ['time', MatchersV2.iso8601Time('T22:44:30.652Z'), 'bad'],
    ['timestamp', MatchersV2.rfc1123Timestamp('Mon, 31 Oct 2016 15:21:41 -0400'), 'bad'],
    ['hex', MatchersV2.hexadecimal('3F'), 'xyz'],
    ['decimal', MatchersV2.decimal(13.01), 'bad'],
    ['integer', MatchersV2.integer(42), 'bad'],
    ['boolean', MatchersV2.boolean(true), 'bad'],
    ['string', MatchersV2.string('value'), 1],
  ])('rejects mismatched %s matcher', async (_name, matcher, sample) => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact.withContent({ value: matcher }).verifyBySample({ value: sample }))
      .rejects.toThrow('Sample mismatch at $.value')
  })

  test('compares all V2 matcher types', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact.withContent({
      somethingLike: MatchersV2.somethingLike('value'),
      likeAlias: MatchersV2.like('value'),
      term: MatchersV2.term({ generate: 'abc-123', matcher: '^[a-z]+-\\d+$' }),
      regexAlias: MatchersV2.regex({ generate: 'xyz-9', matcher: '^[a-z]+-\\d+$' }),
      eachLike: MatchersV2.eachLike({ id: 1 }, { min: 1 }),
      email: MatchersV2.email('a@b.com'),
      uuid: MatchersV2.uuid('ce118b6e-d8e1-11e7-9296-cec278b6b50a'),
      ipv4: MatchersV2.ipv4Address('127.0.0.1'),
      ipv6: MatchersV2.ipv6Address('::1'),
      datetime: MatchersV2.iso8601DateTime('2015-08-06T16:53:10+01:00'),
      date: MatchersV2.iso8601Date('2013-02-01'),
      time: MatchersV2.iso8601Time('T22:44:30.652Z'),
      timestamp: MatchersV2.rfc1123Timestamp('Mon, 31 Oct 2016 15:21:41 -0400'),
      hex: MatchersV2.hexadecimal('3F'),
      decimal: MatchersV2.decimal(13.01),
      integer: MatchersV2.integer(42),
      boolean: MatchersV2.boolean(true),
      string: MatchersV2.string('value'),
    }).verifyBySample({
      somethingLike: 'different',
      likeAlias: 'different',
      term: 'def-456',
      regexAlias: 'uvw-7',
      eachLike: [{ id: 1 }, { id: 1 }],
      email: 'b@c.com',
      uuid: '11111111-2222-3333-4444-555555555555',
      ipv4: '192.168.0.1',
      ipv6: '2001:db8::1',
      datetime: '2015-08-06T16:53:10+01:00',
      date: '2013-02-01',
      time: 'T22:44:30.652Z',
      timestamp: 'Mon, 31 Oct 2016 15:21:41 -0400',
      hex: 'AB',
      decimal: 14.02,
      integer: 43,
      boolean: false,
      string: 'different',
    })).resolves.toBeUndefined()
  })

  test('compares nested arrays and objects', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact
      .expectsToReceive('a message with nested arrays and objects')
      .withContent({
        envelope: {
          rows: [
            {
              id: MatchersV2.like('id'),
              values: [MatchersV2.like('value')],
            },
          ],
        },
      })
      .verifyBySample({
        envelope: {
          rows: [
            {
              id: 'first',
              values: ['alpha'],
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
      records: MatchersV2.eachLike({
        id: 1,
        details: {
          tags: ['tag-a'],
          values: [1],
        },
      }, { min: 1 }),
    }).verifyBySample({
      records: [
        {
          id: 1,
          details: {
            tags: ['tag-a'],
            values: [1],
          },
        },
        {
          id: 1,
          details: {
            tags: ['tag-a'],
            values: [1],
          },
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
      field2: MatchersV2.string('two'),
      field3: 1,
      field4: MatchersV2.integer(4),
      field5: ['four', 2, true],
      field6: ['four', MatchersV2.integer(2), true],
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
      field10: MatchersV2.like({
        nestedString: 'nested',
        nestedObject: {
          id: 1,
          active: true,
        },
        nestedArray: [
          { name: 'a' },
          { name: 'b' },
        ],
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
    })).resolves.toBeUndefined()
  })

  test('creates the pact JSON file after verification', async () => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact
      .withContent(MatchersV2.like('id'))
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
})
