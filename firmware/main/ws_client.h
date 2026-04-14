#pragma once

/**
 * ws_client.h - Cliente WebSocket hacia el relay en VM
 *
 * Protocolo esperado (JSON):
 *   Recibe: {"type":"move","dir":"forward|back|left|right"}
 *   Recibe: {"type":"stop"}
 *   Envia:  {"type":"connected","role":"esp32"}
 *   Envia:  {"type":"ack","status":"ok"}
 */

/**
 * Inicia el cliente WebSocket.
 * @param uri  URI completa, ej: "ws://20.x.x.x:3000/ws"
 *             o "wss://tu-dominio.com/ws" para produccion con SSL
 */
void ws_client_start(const char *uri);
