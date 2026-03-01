/**
 * In-memory bus for SSE: push events to connected clients by userId.
 * Single-instance only; for multi-instance use Redis pub/sub.
 */

type StreamController = ReadableStreamDefaultController<Uint8Array>;

const streamsByUser = new Map<string, Set<StreamController>>();

export function registerStream(userId: string, controller: StreamController): void {
  let set = streamsByUser.get(userId);
  if (!set) {
    set = new Set();
    streamsByUser.set(userId, set);
  }
  set.add(controller);
}

export function unregisterStream(userId: string, controller: StreamController): void {
  const set = streamsByUser.get(userId);
  if (set) {
    set.delete(controller);
    if (set.size === 0) streamsByUser.delete(userId);
  }
}

export function pushToUser(userId: string, event: string, data: Record<string, unknown>): void {
  const set = streamsByUser.get(userId);
  if (!set) return;
  const payload = JSON.stringify(data);
  const message = `event: ${event}\ndata: ${payload}\n\n`;
  const encoded = new TextEncoder().encode(message);
  for (const controller of set) {
    try {
      controller.enqueue(encoded);
    } catch {
      set.delete(controller);
    }
  }
  if (set.size === 0) streamsByUser.delete(userId);
}
