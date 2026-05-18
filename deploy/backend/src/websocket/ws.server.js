const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const url = require('url');

let wss = null;
const clients = new Map(); // clientId → { ws, userId, role }

/**
 * Initialize WebSocket server on the existing HTTP server
 */
const initWebSocketServer = (server) => {
  wss = new WebSocket.Server({
    server,
    path: '/ws',
    clientTracking: true,
  });

  wss.on('connection', (ws, req) => {
    const clientId = generateClientId();
    let user = null;

    // Extract token from query string: ws://host/ws?token=JWT
    try {
      const query = url.parse(req.url, true).query;
      const token = query.token;

      if (token) {
        user = jwt.verify(token, process.env.JWT_SECRET);
      }
    } catch (err) {
      // Invalid token — allow connection but mark as anonymous
      console.warn('WS: Invalid token, connecting as anonymous');
    }

    clients.set(clientId, { ws, userId: user?.id, role: user?.role });
    console.log(`🔌 WS client connected: ${clientId} (user: ${user?.email || 'anonymous'})`);

    // Send welcome with current connection count
    sendToClient(ws, 'connected', {
      clientId,
      connected: wss.clients.size,
      user: user ? { id: user.id, email: user.email, role: user.role } : null,
    });

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        handleClientMessage(clientId, message, ws);
      } catch (err) {
        console.error('WS message parse error:', err);
      }
    });

    ws.on('close', () => {
      clients.delete(clientId);
      console.log(`🔌 WS client disconnected: ${clientId}`);
    });

    ws.on('error', (err) => {
      console.error(`WS error for ${clientId}:`, err.message);
      clients.delete(clientId);
    });

    // Set up ping/pong to detect dead connections
    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });
  });

  // Heartbeat to remove dead connections
  const heartbeat = setInterval(() => {
    if (!wss) return clearInterval(heartbeat);

    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) {
        ws.terminate();
        return;
      }
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  wss.on('close', () => clearInterval(heartbeat));

  console.log('✅ WebSocket server initialized at /ws');
  return wss;
};

/**
 * Handle messages from clients (e.g., auth refresh, subscriptions)
 */
const handleClientMessage = (clientId, message, ws) => {
  const client = clients.get(clientId);
  if (!client) return;

  switch (message.type) {
    case 'ping':
      sendToClient(ws, 'pong', { ts: Date.now() });
      break;

    case 'auth':
      try {
        const user = jwt.verify(message.token, process.env.JWT_SECRET);
        clients.set(clientId, { ...client, userId: user.id, role: user.role });
        sendToClient(ws, 'auth_success', { user: { id: user.id, role: user.role } });
      } catch {
        sendToClient(ws, 'auth_error', { error: 'Invalid token' });
      }
      break;

    default:
      break;
  }
};

/**
 * Send a message to a single client
 */
const sendToClient = (ws, type, data) => {
  if (ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify({ type, data, ts: Date.now() }));
    } catch (err) {
      console.error('WS send error:', err.message);
    }
  }
};

/**
 * Broadcast an event to all connected authenticated clients
 */
const broadcastEvent = (type, data) => {
  if (!wss) return;

  const message = JSON.stringify({ type, data, ts: Date.now() });
  let sent = 0;

  wss.clients.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(message);
        sent++;
      } catch (err) {
        console.error('Broadcast send error:', err.message);
      }
    }
  });

  if (sent > 0) {
    console.log(`📡 Broadcast '${type}' to ${sent} client(s)`);
  }
};

/**
 * Broadcast only to clients with specific roles
 */
const broadcastToRole = (type, data, ...roles) => {
  if (!wss) return;

  const message = JSON.stringify({ type, data, ts: Date.now() });

  clients.forEach(({ ws, role }) => {
    if (roles.includes(role) && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(message);
      } catch (err) {
        console.error('Role broadcast error:', err.message);
      }
    }
  });
};

const generateClientId = () => Math.random().toString(36).substr(2, 9);

module.exports = { initWebSocketServer, broadcastEvent, broadcastToRole };
