export type PathToken = string | number

export interface Matcher {
  match?: string
  regex?: string
  format?: string
  min?: number
  max?: number
  value?: unknown
  variants?: { index: number; rules: Record<string, Rule> }[]
  rules?: Matcher[]
}

export interface Rule {
  combine?: 'AND' | 'OR'
  matchers?: Matcher[]
}

export interface ReifiedMessage {
  contents: unknown
  type?: string
  matchingRules?: {
    body?: Record<string, Rule>
  }
}
