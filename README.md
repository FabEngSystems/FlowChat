<div align="center">

# 💬 FlowChat

### Plataforma de mensajería en tiempo real con IA integrada

**Chatea, colabora y automatiza — todo en una sola plataforma.**

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-010101?style=for-the-badge&logo=socket.io&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)

</div>

---

## 🚀 ¿Qué es FlowChat?

**FlowChat** es una plataforma de mensajería de clase mundial construida con **React + TypeScript** en el frontend y **Node.js + Socket.io** en el backend. Incluye canales, mensajes directos, hilos, encuestas, reacciones, posts, búsqueda global, autenticación con 2FA, notificaciones push, PWA instalable y un **asistente de IA integrado**.

## ✨ Características principales

- 💬 **Chats en tiempo real** — canales y mensajes directos con WebSockets
- 🧵 **Hilos** para conversaciones paralelas
- 🗳️ **Encuestas y reacciones** — vota y reacciona con mega-emoji
- 🤖 **Asistente de IA** integrado en el chat
- 🔐 **Autenticación completa** — login, registro, recuperación y 2FA
- 🔍 **Búsqueda global** de mensajes, canales y usuarios
- 📱 **PWA instalable** con notificaciones push
- 🌐 **Multilenguaje** — español e inglés
- 🎙️ **Canales de voz** con WebRTC
- ⚡ **Automatizaciones** y bots configurables

## 🏗️ Arquitectura

```
flowchat/
├── client/          # Frontend React + TypeScript + Vite
│   ├── src/
│   │   ├── components/   # Componentes de UI
│   │   ├── context/      # Auth, Chat, Theme, Voice
│   │   ├── pages/        # Login, Chat, Dashboard, Profile...
│   │   └── i18n/         # Traducciones ES/EN
│   └── Dockerfile
├── server/          # Backend Node.js + Express + Socket.io
│   ├── src/
│   │   ├── controllers/  # Auth, mensajes, canales, IA, bots...
│   │   ├── models/       # User, Message, Channel, Post...
│   │   ├── routes/       # API REST
│   │   └── socket/       # Eventos en tiempo real
│   └── Dockerfile
├── docker-compose.yml    # Orquestación completa
└── Dockerfile
```

## ⚙️ Inicio rápido

```bash
# Con Docker (recomendado)
docker-compose up -d

# O manualmente
cd server && npm install && npm run dev
cd client && npm install && npm run dev
```

## 🗺️ Roadmap

El plan estratégico completo está en [`ROADMAP.md`](ROADMAP.md) — 6 fases para convertir FlowChat en una plataforma de comunicación legendaria: tiempo real avanzado, IA profunda, automatización, UX premium, arquitectura escalable y analytics.

## 🛠️ Stack

| Capa | Tecnologías |
|------|-------------|
| **Frontend** | React 19, TypeScript, Vite, Socket.io Client |
| **Backend** | Node.js, Express, Socket.io, MongoDB |
| **Infra** | Docker, Docker Compose, Nginx |
| **Extras** | PWA, WebRTC, IA, i18n, Vitest |

---

<div align="center">

**Hecho por [FabEngSystems](https://github.com/FabEngSystems)** · Backend · SQL · AI · Distributed Systems

</div>
