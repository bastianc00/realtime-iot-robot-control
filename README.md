# Realtime IoT Robot Control

Control remoto en tiempo real de un vehiculo robotico mediante una aplicacion web, usando WebSockets como canal de comunicacion entre el browser, un servidor relay en la nube y un microcontrolador ESP32-S3.

---

## Demo

El usuario abre la aplicacion web desde cualquier dispositivo con internet, usa el joystick tactil o el teclado para enviar comandos, y el vehiculo responde en tiempo real sin importar en que red este cada parte del sistema.

---

## Arquitectura

```
Browser (React)  ──WSS──►  Express Server  ──WS──►  ESP32-S3
   Joystick UI               Relay de mensajes             L298N + Motores DC
```

El servidor actua como relay: recibe comandos del browser y los reenvía al ESP32. Esto elimina el problema de mixed content (HTTPS → HTTP local) y permite operar desde cualquier red.

### Flujo de un comando

```
1. Usuario presiona "adelante" en el joystick
2. Browser envia  {"type":"move","dir":"forward"}  via WSS
3. VM recibe y reenvía al ESP32 conectado
4. ESP32 parsea el JSON y activa los motores via PWM
5. El vehiculo avanza
```

---

## Stack

| Capa | Tecnologia |
|---|---|
| Frontend | React 18 + TypeScript + Vite |
| Backend | Node.js + Express + ws |
| Firmware | ESP-IDF (C) + esp_websocket_client |
| Infraestructura | VM + Static Web Apps |
| Hardware | ESP32-S3, L298N, motores DC |

---

## Estructura del repositorio

```
.
├── server/          Express + TypeScript — relay WebSocket
│   └── src/
│       └── index.ts
├── web/             React + TypeScript — interfaz de control
│   └── src/
│       ├── App.tsx
│       ├── components/Joystick.tsx
│       └── ws/wsClient.ts
└── firmware/        ESP-IDF — WiFi STA + WS client + control de motores
    └── main/
        ├── main.c
        ├── motor.c / motor.h
        └── ws_client.c / ws_client.h
```

---

## Protocolo de mensajes

Todos los mensajes son JSON sobre WebSocket.

| Origen | Mensaje | Descripcion |
|---|---|---|
| Browser → Server | `{"type":"move","dir":"forward"}` | Comando de movimiento |
| Browser → Server | `{"type":"stop"}` | Frenar |
| Server → ESP32 | (mismo mensaje) | Relay transparente |
| ESP32 → Server | `{"type":"connected","role":"esp32"}` | Registro al conectar |
| ESP32 → Server | `{"type":"ack","status":"ok"}` | Confirmacion de comando |

Valores de `dir`: `forward` `back` `left` `right`

---

## Setup local

### Requisitos

- Node.js 20+
- ESP-IDF v5+ con target `esp32s3`

### Server

```bash
cd server
npm install
npm run dev
# escucha en ws://localhost:3000/ws
```

### Web

```bash
cd web
npm install
npm run dev
# abre http://localhost:5173
# el proxy de Vite redirige /ws → localhost:3000
```

### Firmware

Editar en `firmware/main/main.c`:

```c
#define WIFI_SSID      "tu_red"
#define WIFI_PASSWORD  "tu_password"
#define WS_SERVER_URI  "ws://IP_DEL_SERVER:3000/ws"
```

```bash
cd firmware
idf.py set-target esp32s3
idf.py build
idfx flash <PORTS> && idfx monitor <PORTS>
```

---

## Deploy en produccion (cloud)

| Servicio | Tipo | Descripcion |
|---|---|---|
| VM | Web Service | Corre el servidor Express |
| Static Web Apps | Static Site | Sirve el build de React via CDN |

En produccion el firmware apunta a `wss://tu-vm.cloud.com/ws` (WSS con certificado Let's Encrypt via nginx).

---

## Hardware

| Componente | Modelo | Conexion |
|---|---|---|
| Microcontrolador | ESP32-S3 N16R8 | — |
| Puente H | L298N | GPIO 5, 6, 15, 16, 17, 18 |
| Motores | DC amarillos | 4x pilas AA (~6V) |

---


