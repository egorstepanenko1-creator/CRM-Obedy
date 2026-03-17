/**
 * Push notification provider abstraction.
 * Implement FCM (Firebase Cloud Messaging) or other backends here.
 */
export type PushPayload = {
  title: string;
  body: string;
  data?: Record<string, string>;
};

export type PushSendResult = {
  sent: number;
  failed: number;
  invalidTokens?: string[];
};

export interface IPushProvider {
  send(tokens: string[], payload: PushPayload): Promise<PushSendResult>;
}

/** FCM stub: logs and returns success. Replace with real FCM SDK when ready. */
export const fcmPushProvider: IPushProvider = {
  async send(tokens: string[], payload: PushPayload): Promise<PushSendResult> {
    if (tokens.length === 0) {
      return { sent: 0, failed: 0 };
    }
    // TODO: integrate firebase-admin SDK, use FCM API
    // eslint-disable-next-line no-console
    console.info('[PushProvider] stub send', { count: tokens.length, title: payload.title });
    return { sent: tokens.length, failed: 0 };
  },
};

let defaultProvider: IPushProvider = fcmPushProvider;

export function setPushProvider(provider: IPushProvider): void {
  defaultProvider = provider;
}

export function getPushProvider(): IPushProvider {
  return defaultProvider;
}
