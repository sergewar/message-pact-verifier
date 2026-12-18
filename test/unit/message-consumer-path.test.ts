import { formatPath, parsePath } from '../../src/message-consumer-path'

describe('message consumer JSON paths', () => {
  test('formats string, number, and wildcard path tokens', () => {
    expect(formatPath(['users', 0, '*', 'id'])).toBe('$.users[0][*].id')
  })

  test('parses string, number, and wildcard path tokens', () => {
    expect(parsePath('$.users[0][*].id')).toEqual(['users', 0, '*', 'id'])
    expect(parsePath('$[key]')).toEqual(['key'])
    expect(parsePath('$')).toEqual([])
  })

  test('rejects invalid JSON paths', () => {
    expect(() => parsePath('$[key')).toThrow('Invalid JSON path')
    expect(() => parsePath('key')).toThrow('Invalid JSON path')
  })
})
