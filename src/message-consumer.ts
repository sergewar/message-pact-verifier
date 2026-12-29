import { MessageConsumerPact } from '@pact-foundation/pact'
import type {
  Message,
  MessageConsumer,
  Metadata,
  ProviderState,
} from '@pact-foundation/pact'
import { compareMessageSample } from './message-consumer-comparator'

interface PactMessageInternals {
  message: {
    withContents(content: string, contentType: string): void
    reifyMessage(): string
  }
  state: {
    contentType?: number
  }
}

const JSON_MEDIA_TYPE = 'application/json'
// pact-js ContentType.JSON
const PACT_CONTENT_TYPE_JSON = 0
// pact-js ContentType.BINARY
const PACT_CONTENT_TYPE_BINARY = 1

function serializeContent(content: unknown): string | undefined {
  return JSON.stringify(content)
}

function getInternals(pact: CustomMessageConsumerPact): PactMessageInternals {
  const internals = pact as unknown as {
    message?: {
      reifyMessage?: unknown
    }
    state?: unknown
  }
  /* istanbul ignore if -- guards against private pact-js internals changing */
  if (
    typeof internals.message?.reifyMessage !== 'function'
    || typeof internals.state !== 'object'
    || internals.state === null
  ) {
    throw new Error(
      'Unsupported @pact-foundation/pact version: expected message and state internals from 17.1.4',
    )
  }
  return internals as unknown as PactMessageInternals
}

/**
 * Extends pact-js MessageConsumerPact with sample-driven verification.
 *
 * Usage mirrors pact-js consumer pacts: configure withContent, then call verifyBySample.
 */
export class CustomMessageConsumerPact extends MessageConsumerPact {
  declare given: (state: string | ProviderState) => CustomMessageConsumerPact
  declare expectsToReceive: (description: string) => CustomMessageConsumerPact
  declare withTextContent: (content: string, contentType: string) => CustomMessageConsumerPact
  declare withBinaryContent: (content: Buffer, contentType: string) => CustomMessageConsumerPact
  declare withMetadata: (metadata: Metadata) => CustomMessageConsumerPact
  declare verify: (handler: MessageConsumer) => Promise<unknown>
  declare json: () => Message

  withContent(content: unknown): this {
    const serialized = serializeContent(content)
    /* istanbul ignore if -- non-JSON values should keep pact-js validation error */
    if (serialized === undefined) {
      super.withContent(content)
      return this
    }

    // pact-js rejects lodash-empty JSON values in withContent, but its core accepts them.
    const pact = getInternals(this)
    pact.message.withContents(serialized, JSON_MEDIA_TYPE)
    pact.state.contentType = PACT_CONTENT_TYPE_JSON
    return this
  }

  verifyBySample(sample: unknown): Promise<unknown> {
    const internals = getInternals(this)
    const reifiedMessage = internals.message.reifyMessage()
    /* istanbul ignore next -- pact-js stores binary message contents as base64 */
    const comparableSample = internals.state.contentType === PACT_CONTENT_TYPE_BINARY
      && Buffer.isBuffer(sample)
      ? sample.toString('base64')
      : sample

    return this.verify(() => Promise.resolve().then(() => {
      compareMessageSample(reifiedMessage, comparableSample)
    }))
  }
}

export { CustomMessageConsumerPact as SampleMessageConsumerPact }
