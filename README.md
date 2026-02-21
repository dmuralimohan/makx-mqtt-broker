# MakX MQTT Broker

Lightweight MQTT broker for motor control testing, built with [Aedes](https://github.com/moscajs/aedes).

## Features
- MQTT over TCP (port 1883)
- MQTT over WebSocket (configurable port)
- Optional username/password auth
- Health check endpoint
- Real-time topic logging

## Deploy to Render

1. Create a new **Web Service** on Render
2. Connect this repo / directory
3. Set:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment:** Node
4. Add environment variables (optional):
   - `MQTT_USER` — username for auth
   - `MQTT_PASS` — password for auth

Render assigns `PORT` automatically for the WebSocket server.

## Local Testing

```bash
npm install
npm start
```

Connect at:
- TCP: `mqtt://localhost:1883`
- WebSocket: `ws://localhost:8083`
- Health: `http://localhost:8083/health`
