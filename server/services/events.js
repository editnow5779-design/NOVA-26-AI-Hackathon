/**
 * Lightweight in-memory Server-Sent Events (SSE) broadcaster.
 * Clients register with their verified auth context so row-level RBAC applies to live events too.
 */
const clients = new Set();

export function addSseClient({ res, auth }) {
  const client = { res, auth };
  clients.add(client);
  return () => {
    clients.delete(client);
  };
}

/**
 * Broadcast an event to authorized connected SSE clients.
 * Optional filter predicate receives client.auth to enforce row-level RBAC.
 */
export function broadcastEvent(eventType, payload = {}, filterFn = null) {
  const data = `event: ${eventType}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of clients) {
    if (filterFn && !filterFn(client.auth)) {
      continue;
    }
    try {
      client.res.write(data);
    } catch {
      clients.delete(client);
    }
  }
}

export function getConnectedClientCount() {
  return clients.size;
}
