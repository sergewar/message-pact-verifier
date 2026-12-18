import { MatchersV3 } from '@pact-foundation/pact'

export const v3MatcherContent = {
  like: MatchersV3.like('value'),
  objectLike: MatchersV3.like({ id: 'id' }),
  arrayLike: MatchersV3.like([1]),
  equality: MatchersV3.equal('value'),
  regex: MatchersV3.regex('^a', 'abc'),
  integer: MatchersV3.integer(1),
  decimal: MatchersV3.decimal(1.2),
  number: MatchersV3.number(1),
  boolean: MatchersV3.boolean(true),
  string: MatchersV3.string('value'),
  date: MatchersV3.date('yyyy-MM-dd', '2020-01-01'),
  time: MatchersV3.time('HH:mm:ss', '12:00:00'),
  datetime: MatchersV3.datetime("yyyy-MM-dd'T'HH:mm:ss", '2020-01-01T12:00:00'),
  timestamp: MatchersV3.timestamp('yyyy-MM-dd HH:mm:ss', '2020-01-01 12:00:00'),
  includes: MatchersV3.includes('needle'),
  nullValue: MatchersV3.nullValue(),
  uuid: MatchersV3.uuid('ce118b6e-d8e1-11e7-9296-cec278b6b50a'),
  url: MatchersV3.url(['users', '123']),
  url2: MatchersV3.url2('http://example.com', ['users', '123']),
  providerState: MatchersV3.fromProviderState('${id}', '1'),
  arrayContaining: MatchersV3.arrayContaining([{ id: MatchersV3.like('id') }]),
  eachLike: MatchersV3.eachLike({ id: MatchersV3.like('id') }),
  atLeastLike: MatchersV3.atLeastLike({ id: MatchersV3.like('id') }, 1),
  atLeastOneLike: MatchersV3.atLeastOneLike({ id: MatchersV3.like('id') }),
  atMostLike: MatchersV3.atMostLike({ id: MatchersV3.like('id') }, 2),
  constrainedArrayLike: MatchersV3.constrainedArrayLike({ id: MatchersV3.like('id') }, 1, 2),
  eachKeyMatches: MatchersV3.eachKeyMatches(
    { key: 'value' },
    MatchersV3.like('key'),
  ),
  eachValueMatches: MatchersV3.eachValueMatches(
    { key: 'value' },
    MatchersV3.like('value'),
  ),
  eachKeyLike: MatchersV3.eachKeyLike('key', MatchersV3.like('value')),
}

export const v3MatcherSample = {
  like: 'different',
  objectLike: { id: 'id' },
  arrayLike: [1],
  equality: 'value',
  regex: 'anything',
  integer: 2,
  decimal: 2.5,
  number: 3,
  boolean: false,
  string: 'different',
  date: '2020-02-02',
  time: '13:00:00',
  datetime: '2020-02-02T13:00:00',
  timestamp: '2020-02-02 13:00:00',
  includes: 'haystack-needle-haystack',
  nullValue: null,
  uuid: '11111111-2222-3333-4444-555555555555',
  url: 'http://localhost:8080/users/123',
  url2: 'http://example.com/users/123',
  providerState: '2',
  arrayContaining: [[{ id: 'first' }], [{ id: 'second' }]],
  eachLike: [{ id: 'first' }, { id: 'second' }],
  atLeastLike: [{ id: 'first' }],
  atLeastOneLike: [{ id: 'first' }],
  atMostLike: [{ id: 'first' }],
  constrainedArrayLike: [{ id: 'first' }],
  eachKeyMatches: { anotherKey: 'value' },
  eachValueMatches: { anotherKey: 'different' },
  eachKeyLike: { anotherKey: 'different' },
}

export const v3RootMatcherCases: [string, unknown, unknown][] = [
  ['like', MatchersV3.like('id'), 'one'],
  ['object-like', MatchersV3.like({ id: 'id' }), { id: 'id' }],
  ['array-like', MatchersV3.like([1]), [1]],
  ['equality', MatchersV3.equal('value'), 'value'],
  ['regex', MatchersV3.regex('^a', 'abc'), 'anything'],
  ['integer', MatchersV3.integer(1), 2],
  ['decimal', MatchersV3.decimal(1.2), 2.5],
  ['number', MatchersV3.number(1), 3],
  ['boolean', MatchersV3.boolean(true), false],
  ['string', MatchersV3.string('value'), 'different'],
  ['date', MatchersV3.date('yyyy-MM-dd', '2020-01-01'), '2020-02-02'],
  ['time', MatchersV3.time('HH:mm:ss', '12:00:00'), '13:00:00'],
  [
    'datetime',
    MatchersV3.datetime("yyyy-MM-dd'T'HH:mm:ss", '2020-01-01T12:00:00'),
    '2020-02-02T13:00:00',
  ],
  [
    'timestamp',
    MatchersV3.timestamp('yyyy-MM-dd HH:mm:ss', '2020-01-01 12:00:00'),
    '2020-02-02 13:00:00',
  ],
  ['include', MatchersV3.includes('needle'), 'haystack-needle-haystack'],
  ['null', MatchersV3.nullValue(), null],
  [
    'uuid',
    MatchersV3.uuid('ce118b6e-d8e1-11e7-9296-cec278b6b50a'),
    '11111111-2222-3333-4444-555555555555',
  ],
  ['url', MatchersV3.url(['users', '123']), 'http://localhost:8080/users/123'],
  [
    'url2',
    MatchersV3.url2('http://example.com', ['users', '123']),
    'http://example.com/users/123',
  ],
  ['provider-state', MatchersV3.fromProviderState('${id}', '1'), '2'],
  [
    'array-containing',
    MatchersV3.arrayContaining([{ id: MatchersV3.like('id') }]),
    [[{ id: 'first' }], [{ id: 'second' }]],
  ],
  [
    'each-like',
    MatchersV3.eachLike({ id: MatchersV3.like('id') }),
    [{ id: 'first' }, { id: 'second' }],
  ],
  [
    'at-least-like',
    MatchersV3.atLeastLike({ id: MatchersV3.like('id') }, 1),
    [{ id: 'first' }],
  ],
  [
    'at-least-one-like',
    MatchersV3.atLeastOneLike({ id: MatchersV3.like('id') }),
    [{ id: 'first' }],
  ],
  [
    'at-most-like',
    MatchersV3.atMostLike({ id: MatchersV3.like('id') }, 2),
    [{ id: 'first' }],
  ],
  [
    'constrained-array-like',
    MatchersV3.constrainedArrayLike({ id: MatchersV3.like('id') }, 1, 2),
    [{ id: 'first' }],
  ],
  [
    'each-key-matches',
    MatchersV3.eachKeyMatches(
      { key: 'value' },
      MatchersV3.like('key'),
    ),
    { anotherKey: 'value' },
  ],
  [
    'each-value-matches',
    MatchersV3.eachValueMatches(
      { key: 'value' },
      MatchersV3.like('value'),
    ),
    { anotherKey: 'different' },
  ],
  [
    'each-key-like',
    MatchersV3.eachKeyLike('key', MatchersV3.like('value')),
    { anotherKey: 'different' },
  ],
]

export const v3CombinationContent = {
  nestedLike: MatchersV3.like({
    id: MatchersV3.like('id'),
    tags: MatchersV3.eachLike(MatchersV3.regex('^tag-', 'tag-a')),
  }),
  arrayContainingNested: MatchersV3.arrayContaining([
    {
      id: MatchersV3.like('id'),
      tags: MatchersV3.eachLike(MatchersV3.regex('^tag-', 'tag-a')),
    },
  ]),
  eachKeyMultiple: MatchersV3.eachKeyMatches(
    { key: 'value' },
    [
      MatchersV3.like('key'),
      MatchersV3.regex('^key-', 'key-a'),
    ],
  ),
  eachValueMultiple: MatchersV3.eachValueMatches(
    { key: 'value' },
    [
      MatchersV3.like('value'),
      MatchersV3.regex('^value-', 'value-a'),
    ],
  ),
  atLeastNested: MatchersV3.atLeastLike({
    id: MatchersV3.like('id'),
    details: {
      tags: MatchersV3.eachLike(MatchersV3.regex('^tag-', 'tag-a')),
    },
  }, 1),
  atMostNested: MatchersV3.atMostLike({
    id: MatchersV3.like('id'),
    details: {
      tags: MatchersV3.eachLike(MatchersV3.regex('^tag-', 'tag-a')),
    },
  }, 2),
  constrainedNested: MatchersV3.constrainedArrayLike({
    id: MatchersV3.like('id'),
    details: {
      tags: MatchersV3.eachLike(MatchersV3.regex('^tag-', 'tag-a')),
    },
  }, 1, 2),
  eachKeyLikeNested: MatchersV3.eachKeyLike(
    'key',
    { id: 'id' },
  ),
}

export const v3CombinationSample = {
  nestedLike: {
    id: 'first',
    tags: ['tag-a', 'tag-b'],
  },
  arrayContainingNested: [
    [{ id: 'first', tags: ['tag-a', 'tag-b'] }],
  ],
  eachKeyMultiple: {
    'key-a': 'value',
  },
  eachValueMultiple: {
    key: 'value-a',
  },
  atLeastNested: [
    {
      id: 'first',
      details: {
        tags: ['tag-a', 'tag-b'],
      },
    },
  ],
  atMostNested: [
    {
      id: 'first',
      details: {
        tags: ['tag-a'],
      },
    },
    {
      id: 'second',
      details: {
        tags: ['tag-b'],
      },
    },
  ],
  constrainedNested: [
    {
      id: 'first',
      details: {
        tags: ['tag-a'],
      },
    },
    {
      id: 'second',
      details: {
        tags: ['tag-b'],
      },
    },
  ],
  eachKeyLikeNested: {
    first: { id: 'id' },
    second: { id: 'id' },
  },
}

export type V3MutationCase = [
  name: string,
  mutate: (sample: Record<string, unknown>) => Record<string, unknown>,
  expectedPath: string,
];

export const v3MutationContent = {
  ...v3MatcherContent,
  eachKeyMatches: MatchersV3.eachKeyMatches(
    { key: 'value' },
    MatchersV3.regex('^key-', 'key-a'),
  ),
  eachValueMatches: MatchersV3.eachValueMatches(
    { key: 'value' },
    MatchersV3.regex('^value-', 'value-a'),
  ),
}

export const v3MutationSample: Record<string, unknown> = {
  ...v3MatcherSample,
  eachKeyMatches: { 'key-a': 'value' },
  eachValueMatches: { key: 'value-a' },
}

export const v3MutationCases: V3MutationCase[] = [
  ['like', (sample) => ({ ...sample, like: 1 }), '$.like'],
  ['object-like', (sample) => ({ ...sample, objectLike: { id: 1 } }), '$.objectLike.id'],
  ['array-like', (sample) => ({ ...sample, arrayLike: [1, 2] }), '$.arrayLike'],
  ['equality', (sample) => ({ ...sample, equality: 'different' }), '$.equality'],
  ['regex', (sample) => ({ ...sample, regex: 'zzz' }), '$.regex'],
  ['integer', (sample) => ({ ...sample, integer: 1.5 }), '$.integer'],
  ['decimal', (sample) => ({ ...sample, decimal: 1 }), '$.decimal'],
  ['number', (sample) => ({ ...sample, number: '3' }), '$.number'],
  ['boolean', (sample) => ({ ...sample, boolean: 'false' }), '$.boolean'],
  ['string', (sample) => ({ ...sample, string: 1 }), '$.string'],
  ['date', (sample) => ({ ...sample, date: 'bad' }), '$.date'],
  ['time', (sample) => ({ ...sample, time: 'bad' }), '$.time'],
  ['datetime', (sample) => ({ ...sample, datetime: 'bad' }), '$.datetime'],
  ['timestamp', (sample) => ({ ...sample, timestamp: 'bad' }), '$.timestamp'],
  ['include', (sample) => ({ ...sample, includes: 'no-match' }), '$.includes'],
  ['null', (sample) => ({ ...sample, nullValue: 'not-null' }), '$.nullValue'],
  ['uuid', (sample) => ({ ...sample, uuid: 'bad' }), '$.uuid'],
  ['url', (sample) => ({ ...sample, url: 'http://example.com/bad' }), '$.url'],
  ['url2', (sample) => ({ ...sample, url2: 'http://example.com/bad' }), '$.url2'],
  ['provider-state', (sample) => ({ ...sample, providerState: 2 }), '$.providerState'],
  [
    'array-containing',
    (sample) => ({ ...sample, arrayContaining: [[{ id: 42 }]] }),
    '$.arrayContaining',
  ],
  ['each-like', (sample) => ({ ...sample, eachLike: [] }), '$.eachLike'],
  ['at-least-like', (sample) => ({ ...sample, atLeastLike: [] }), '$.atLeastLike'],
  [
    'at-least-one-like',
    (sample) => ({ ...sample, atLeastOneLike: [] }),
    '$.atLeastOneLike',
  ],
  [
    'at-most-like',
    (sample) => ({
      ...sample,
      atMostLike: [{ id: 'one' }, { id: 'two' }, { id: 'three' }],
    }),
    '$.atMostLike',
  ],
  [
    'constrained-array-like',
    (sample) => ({ ...sample, constrainedArrayLike: [] }),
    '$.constrainedArrayLike',
  ],
  [
    'each-key-matches',
    (sample) => ({ ...sample, eachKeyMatches: { bad: 'value' } }),
    '$.eachKeyMatches',
  ],
  [
    'each-value-matches',
    (sample) => ({ ...sample, eachValueMatches: { key: 'bad' } }),
    '$.eachValueMatches',
  ],
  [
    'each-key-like',
    (sample) => ({ ...sample, eachKeyLike: { key: 1 } }),
    '$.eachKeyLike[*]',
  ],
]
