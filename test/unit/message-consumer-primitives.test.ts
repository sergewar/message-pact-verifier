import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { MessageConsumerPact } from '@pact-foundation/pact/src/messageConsumerPact'
import { CustomMessageConsumerPact } from '../../src/message-consumer'

describe('primitive withContent behaviour', () => {
  let dir: string

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pact-message-consumer-primitives-'))
  })

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true })
  })

  test.each([
    ['number', 33],
    ['boolean true', true],
    ['boolean false', false],
    ['empty string', ''],
    ['empty array', []],
    ['empty object', {}],
    ['null', null],
  ])('pact-js rejects a %s root content value', (_name, content) => {
    const pact = new MessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    expect(() => pact.withContent(content)).toThrow(
      'You must provide a valid JSON document or primitive for the Message.',
    )
  })

  test.each([
    ['number', 33],
    ['boolean true', true],
    ['boolean false', false],
    ['empty string', ''],
    ['empty array', []],
    ['empty object', {}],
    ['null', null],
  ])('CustomMessageConsumerPact verifies a %s root content value', async (_name, sample) => {
    const pact = new CustomMessageConsumerPact({
      consumer: 'C',
      provider: 'P',
      dir,
      spec: 3,
    })

    await expect(pact.withContent(sample).verifyBySample(sample)).resolves.toBeUndefined()
  })
})
