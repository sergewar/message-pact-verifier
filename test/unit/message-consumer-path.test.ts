import { formatPath, parsePath } from '../../src/message-consumer-path'

describe('message consumer JSON paths', () => {
  test('formats string, number, and wildcard path tokens', () => {
    expect(formatPath(['users', 0, '*', 'id'])).toBe('$.users[0][*].id')
  })

  test('parses string, number, and wildcard path tokens', () => {
    expect(parsePath('$.users[0][*].id')).toEqual(['users', 0, '*', 'id'])
    expect(parsePath('$[key]')).toEqual(['key'])
    expect(parsePath('$')).toEqual([])
    expect(parsePath('$..users')).toEqual(['users'])
  })

  test('rejects invalid JSON paths', () => {
    expect(() => parsePath('$[key')).toThrow('Invalid JSON path')
    expect(() => parsePath('key')).toThrow('Invalid JSON path')
  })

  test('formats and parses keys containing dots and brackets', () => {
    const path = ['a.b', 'items[0]', "owner's", 'plain']
    const formatted = formatPath(path)

    expect(formatted).toBe("$['a.b']['items[0]']['owner\\'s'].plain")
    expect(parsePath(formatted)).toEqual(path)
    expect(parsePath("$['a.b'][\"items[0]\"]")).toEqual(['a.b', 'items[0]'])
  })
})
