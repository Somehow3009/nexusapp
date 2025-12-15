type EventMap = {
  A_TASK_INSTANCE_STARTED: { taskInstanceId: string };
  A_TASK_INSTANCE_DONE: { taskInstanceId: string };
  A_REPORT_LOCKED: { taskInstanceId: string };
  A_EVIDENCE_ADDED: { taskInstanceId: string };
  B_COMPLIANCE_UPDATED: { workItemId: string };
  B_GATE_BLOCKED: { taskInstanceId: string; reason: string };
  B_PM_ALERT_CREATED: { workItemId: string; message: string };
};

type Handler<T> = (payload: T) => void | Promise<void>;

class EventBus {
  private listeners: { [K in keyof EventMap]?: Handler<EventMap[K]>[] } = {};

  on<K extends keyof EventMap>(event: K, handler: Handler<EventMap[K]>) {
    this.listeners[event] = this.listeners[event] || [];
    this.listeners[event]!.push(handler);
    return () => this.off(event, handler);
  }

  off<K extends keyof EventMap>(event: K, handler: Handler<EventMap[K]>) {
    this.listeners[event] = (this.listeners[event] || []).filter(
      (h) => h !== handler
    );
  }

  async emit<K extends keyof EventMap>(event: K, payload: EventMap[K]) {
    for (const handler of this.listeners[event] || []) {
      await handler(payload);
    }
  }
}

export const eventBus = new EventBus();
