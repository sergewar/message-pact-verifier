import { MessageConsumerPact } from '@pact-foundation/pact'
import type {
  Message,
  MessageConsumer,
  Metadata,
  ProviderState,
} from '@pact-foundation/pact'
import { compareMessageSample } from './message-consumer-comparator'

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
    if (typeof content === 'number' || typeof content === 'boolean') {
      const pact = this as unknown as {
        message: {
          withContents(content: string, contentType: string): void;
        };
        state: {
          contentType: number;
        };
      }
      const serialized = JSON.stringify(content)

      // pact-js rejects number/boolean values in withContent, but its core accepts JSON primitives.
      pact.message.withContents(serialized, 'application/json')
      pact.state.contentType = 0
      return this
    }

    super.withContent(content)
    return this
  }

  verifyBySample(sample: unknown): Promise<unknown> {
    const reifiedMessage = (this as unknown as {
      message: { reifyMessage(): string };
    }).message.reifyMessage()

    return this.verify(() => Promise.resolve().then(() => {
      compareMessageSample(reifiedMessage, sample)
    }))
  }
}

export { CustomMessageConsumerPact as SampleMessageConsumerPact }
