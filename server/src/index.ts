import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';

const app = express();
const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

const PORT = process.env.PORT ?? 3000;

// --- Estado del relay ---
let esp32: WebSocket | null = null;
const browsers = new Set<WebSocket>();

type Role = 'esp32' | 'browser';

interface WsMessage {
  type: string;
  role?: Role;
  dir?: string;
  connected?: boolean;
  browsers?: number;
}

function send(ws: WebSocket, msg: WsMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastBrowsers(msg: WsMessage) {
  browsers.forEach(c => send(c, msg));
}

function notifyEsp32Status() {
  const connected = esp32 !== null && esp32.readyState === WebSocket.OPEN;
  broadcastBrowsers({ type: 'esp32_status', connected, browsers: browsers.size });
}

// --- WebSocket relay ---
wss.on('connection', (ws) => {
  let role: Role | null = null;

  ws.on('message', (raw) => {
    let msg: WsMessage;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    // Identificacion del cliente al conectarse
    if (msg.type === 'connected' && msg.role) {
      role = msg.role;

      if (role === 'esp32') {
        if (esp32 && esp32.readyState === WebSocket.OPEN) {
          esp32.close(); // cerrar conexion previa del ESP32
        }
        esp32 = ws;
        console.log('[ESP32] Conectado');
        notifyEsp32Status();
        return;
      }

      if (role === 'browser') {
        browsers.add(ws);
        console.log(`[Browser] Conectado (total: ${browsers.size})`);
        // informar al browser recien conectado sobre el estado del ESP32
        send(ws, {
          type: 'esp32_status',
          connected: esp32 !== null && esp32.readyState === WebSocket.OPEN,
          browsers: browsers.size
        });
        return;
      }
    }

    // Comandos de movimiento: browser → ESP32
    if ((msg.type === 'move' || msg.type === 'stop') && role === 'browser') {
      if (esp32 && esp32.readyState === WebSocket.OPEN) {
        esp32.send(JSON.stringify(msg));
      }
    }

    // ACK del ESP32: reenviar a browsers si se necesita
    if (msg.type === 'ack' && role === 'esp32') {
      broadcastBrowsers(msg);
    }
  });

  ws.on('close', () => {
    if (role === 'esp32') {
      esp32 = null;
      console.log('[ESP32] Desconectado');
      notifyEsp32Status();
    } else if (role === 'browser') {
      browsers.delete(ws);
      console.log(`[Browser] Desconectado (total: ${browsers.size})`);
    }
  });

  ws.on('error', (err) => {
    console.error(`[WS Error] ${err.message}`);
    if (role === 'esp32') esp32 = null;
    browsers.delete(ws);
  });
});

// --- HTTP endpoints ---
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    esp32Connected: esp32 !== null && esp32.readyState === WebSocket.OPEN,
    browsers: browsers.size
  });
});

httpServer.listen(PORT, () => {
  console.log(`AutoRC server corriendo en puerto ${PORT}`);
  console.log(`WS endpoint: ws://localhost:${PORT}/ws`);
  console.log(`Health:      http://localhost:${PORT}/health`);
});
