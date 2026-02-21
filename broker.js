/**
 * MakX MQTT Broker
 * Lightweight Aedes-based MQTT broker for motor control testing.
 * 
 * Supports:
 *  - MQTT over TCP (port 1883)
 *  - MQTT over WebSocket (port from env or 8083)
 *  - Optional username/password authentication
 *  - Topic logging for debugging
 */

const aedes = require('aedes')();
const { createServer } = require('net');
const http = require('http');
const ws = require('ws');

/* ── Configuration ─────────────────────────────────────── */
const MQTT_PORT = parseInt(process.env.MQTT_PORT || '1883', 10);
const WS_PORT   = parseInt(process.env.PORT || process.env.WS_PORT || '8083', 10);

// Optional auth — set env vars to enable
const AUTH_USER = process.env.MQTT_USER || '';
const AUTH_PASS = process.env.MQTT_PASS || '';

/* ── Authentication ────────────────────────────────────── */
if (AUTH_USER && AUTH_PASS) {
  aedes.authenticate = (client, username, password, callback) => {
    const passStr = password ? password.toString() : '';
    if (username === AUTH_USER && passStr === AUTH_PASS) {
      console.log(`✓ Auth OK: ${client.id} (${username})`);
      callback(null, true);
    } else {
      console.log(`✗ Auth FAIL: ${client.id} (${username})`);
      const error = new Error('Authentication failed');
      error.returnCode = 4; // CONNACK bad credentials
      callback(error, false);
    }
  };
  console.log(`Authentication enabled (user: ${AUTH_USER})`);
} else {
  console.log('Authentication disabled — open broker');
}

/* ── TCP Server (standard MQTT) ────────────────────────── */
const tcpServer = createServer(aedes.handle);

tcpServer.listen(MQTT_PORT, () => {
  console.log(`MQTT broker listening on tcp://0.0.0.0:${MQTT_PORT}`);
});

/* ── WebSocket Server (MQTT over WS) ──────────────────── */
const httpServer = http.createServer((req, res) => {
  // Health check endpoint for Render
  if (req.url === '/' || req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      broker: 'makx-mqtt',
      clients: aedes.connectedClients,
      uptime: process.uptime()
    }));
    return;
  }
  res.writeHead(404);
  res.end('Not Found');
});

const wsServer = new ws.Server({ server: httpServer });

wsServer.on('connection', (socket, req) => {
  const stream = ws.createWebSocketStream(socket);
  aedes.handle(stream);
});

httpServer.listen(WS_PORT, () => {
  console.log(`MQTT WebSocket listening on ws://0.0.0.0:${WS_PORT}`);
  console.log(`Health check: http://0.0.0.0:${WS_PORT}/health`);
});

/* ── Event Logging ─────────────────────────────────────── */
aedes.on('client', (client) => {
  console.log(`→ Client connected: ${client.id}`);
});

aedes.on('clientDisconnect', (client) => {
  console.log(`← Client disconnected: ${client.id}`);
});

aedes.on('publish', (packet, client) => {
  if (client && !packet.topic.startsWith('$SYS')) {
    const payload = packet.payload.toString().substring(0, 200);
    console.log(`📨 [${packet.topic}] from ${client.id}: ${payload}`);
  }
});

aedes.on('subscribe', (subscriptions, client) => {
  if (client) {
    const topics = subscriptions.map(s => s.topic).join(', ');
    console.log(`👂 ${client.id} subscribed to: ${topics}`);
  }
});

aedes.on('unsubscribe', (subscriptions, client) => {
  if (client) {
    console.log(`🔇 ${client.id} unsubscribed from: ${subscriptions.join(', ')}`);
  }
});

/* ── Graceful Shutdown ─────────────────────────────────── */
process.on('SIGINT', () => {
  console.log('\nShutting down MQTT broker...');
  aedes.close(() => {
    tcpServer.close();
    httpServer.close();
    console.log('Broker stopped.');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  aedes.close(() => {
    tcpServer.close();
    httpServer.close();
    process.exit(0);
  });
});

console.log('─────────────────────────────────');
console.log('  MakX MQTT Broker — Ready');
console.log('─────────────────────────────────');
