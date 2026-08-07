declare module '@rails/actioncable' {
  export type Channel = {
    unsubscribe(): void;
    perform(action: string, data?: any): void;
  };

  export type Subscription = {
    received: (data: any) => void;
    connected?: () => void;
    disconnected?: () => void;
    changes_requested?: () => void;
  };

  export interface Cable {
    subscriptions: {
      create(channel: object | string, mixin: Subscription): Channel;
      remove(channel: Channel): void;
    };
  }

  export function createConsumer(url: string): Cable;
}
