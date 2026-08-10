<p align="center">
  <img src="https://img.shields.io/badge/FlowChat-v1.0.0-6366f1?style=for-the-badge" alt="FlowChat v1.0.0" />
  <img src="https://img.shields.io/badge/Status-Planning-yellow?style=for-the-badge" />
</p>

<h1 align="center">🗺️ FlowChat — Roadmap Legendario</h1>
<p align="center">Plan estratégico para convertir un chat funcional en una plataforma de comunicación de clase mundial</p>

---

## 📋 Índice del Roadmap

- [🎯 Priorización y Dependencias](#-priorización-y-dependencias)
- [⚡ Fase 1 — Tiempo Real NEXT LEVEL](#-fase-1--tiempo-real-next-level)
- [🧠 Fase 2 — IA Integrada](#-fase-2--ia-integrada)
- [🤖 Fase 3 — Automatización y Extensibilidad](#-fase-3--automatización-y-extensibilidad)
- [🎨 Fase 4 — UX de Otro Nivel](#-fase-4--ux-de-otro-nivel)
- [🏗️ Fase 5 — Arquitectura Legendaria](#️-fase-5--arquitectura-legendaria)
- [📊 Fase 6 — Analytics & Insights](#-fase-6--analytics--insights)
- [🏆 MVP Legendario (Top 3 Prioridades)](#-mvp-legendario-top-3-prioridades)
- [📐 Especificaciones Técnicas Detalladas](#-especificaciones-técnicas-detalladas)
- [📦 Arquitectura de Archivos Propuesta](#-arquitectura-de-archivos-propuesta)

---

## 🎯 Priorización y Dependencias

### Matriz Impacto/Esfuerzo

```
ALTO IMPACTO │                           │
             │  Threads    Comandos       │
             │  Docker     1-click        │
             │             Perfiles       │
             │   Búsqueda                 │
MEDIO        │             Temas          │
             │             Reacciones     │
             │  WebRTC                    │
             │             Traducción     │
             │  Moderación IA             │
             │             CLI            │
BAJO IMPACTO │   CRDTs    Analytics       │
             │                            │
             │  BAJO         MEDIO        ALTO
             │         ESFUERZO
             └────────────────────────────┘
```

### Dependencias entre fases

```
Fase 1 (Tiempo Real) ─────────────────────┐
  ├── WebRTC requiere: Socket.io signaling │
  └── CRDTs requiere: Y.js + ws           │
                                          ├── Fase 5 (Docker + CLI)
Fase 3 (Automatización) ──────────────────┘
  ├── Bots requiere: Webhook system       │
  └── Comandos requiere: Parser           │
                                          ├── Fase 6 (Analytics)
Fase 2 (IA) ──────────────────────────────┘
  ├── Asistente requiere: Embeddings API  │
  └── Traducción requiere: API externa    │
```

---

## ⚡ Fase 1 — Tiempo Real NEXT LEVEL

### 📌 Objetivo
Llevar la experiencia de tiempo real más allá del simple envío de mensajes.

### 🧩 Feature 1.1: CRDTs para Edición Colaborativa

**Descripción**: Implementar CRDTs (Conflict-free Replicated Data Types) con Y.js para permitir que múltiples usuarios editen el mismo mensaje simultáneamente, viendo los cambios del otro en vivo — como Google Docs.

**Valor**: Los mensajes editados muestran los caracteres cambiando *mientras el otro escribe*.

**Archivos a crear/modificar**:
| Archivo | Acción | Propósito |
|---------|--------|-----------|
| `server/src/socket/yjs.ts` | **Crear** | Servidor Y.js que sincroniza documentos |
| `server/src/models/Document.ts` | **Crear** | Modelo para persistir documentos Y.js |
| `client/src/hooks/useCollaborativeEdit.ts` | **Crear** | Hook React para integrar Y.js |
| `client/src/components/MessageInput.tsx` | **Modificar** | Integrar editor colaborativo |
| `client/src/components/MessageBubble.tsx` | **Modificar** | Mostrar ediciones en vivo |
| `server/src/socket/index.ts` | **Modificar** | Agregar handlers de Y.js |
| `client/package.json` | **Modificar** | Agregar `yjs`, `y-websocket` |

**Dependencias**:
```
npm install yjs y-websocket y-protocols
```

**Flujo técnico**:
```
1. Usuario A empieza a editar un mensaje
2. Y.js crea un documento compartido
3. Los cambios se replican vía WebSocket a todos los usuarios en el canal
4. Usuario B ve los caracteres aparecer en tiempo real
5. Al guardar, se persiste el documento final en MongoDB
6. Si hay conflictos, CRDT los resuelve automáticamente (sin perder datos)
```

**Tiempo estimado**: ⏱️ 4-6 horas

---

### 🧩 Feature 1.2: Canales de Voz con WebRTC

**Descripción**: Agregar canales de voz dentro de los canales de texto. Los usuarios pueden unirse a una sala de voz con un clic, usando WebRTC peer-to-peer.

**Valor**: Comunicación verbal sin salir de la app. Para más de 2 personas, usar SFU (Selective Forwarding Unit).

**Arquitectura**:
```
                    ┌─────────────┐
                    │   Signaling │
                    │  (Socket.io)│
                    └──────┬──────┘
                           │
          ┌────────────────┼────────────────┐
          │                │                │
     ┌────▼────┐     ┌────▼────┐     ┌────▼────┐
     │Peer A   │     │Peer B   │     │Peer C   │
     │(Browser)│◄───►│(Browser)│◄───►│(Browser)│
     │         │     │         │     │         │
     └─────────┘     └─────────┘     └─────────┘
          ▲                              ▲
          └─────────── SFU ──────────────┘
```

**Archivos a crear/modificar**:
| Archivo | Acción | Propósito |
|---------|--------|-----------|
| `client/src/components/VoiceChannel.tsx` | **Crear** | UI del canal de voz (join/leave, mute) |
| `client/src/hooks/useWebRTC.ts` | **Crear** | Hook para manejar WebRTC |
| `client/src/hooks/useMediaDevices.ts` | **Crear** | Acceso a micrófono y altavoces |
| `server/src/socket/voiceSignaling.ts` | **Crear** | Señalización WebRTC (offer/answer/ICE) |
| `client/src/components/Sidebar.tsx` | **Modificar** | Indicador de voz activa en canales |
| `client/package.json` | **Modificar** | Agregar `simple-peer` |

**Dependencias**:
```
npm install simple-peer
```

**Eventos Socket nuevos**:
| Evento | Dirección | Payload |
|--------|-----------|---------|
| `voice:join` | Cliente → Servidor | `{ channelId }` |
| `voice:leave` | Cliente → Servidor | `{ channelId }` |
| `voice:signal` | Bidireccional | `{ userId, signal }` |
| `voice:user-joined` | Servidor → Cliente | `{ userId }` |
| `voice:user-left` | Servidor → Cliente | `{ userId }` |

**Tiempo estimado**: ⏱️ 6-8 horas

---

### 🧩 Feature 1.3: Streaming de Pantalla

**Descripción**: Compartir pantalla con WebRTC, con overlay del cursor del otro usuario. Ideal para pair programming.

**Archivos**:
| Archivo | Acción | Propósito |
|---------|--------|-----------|
| `client/src/components/ScreenShare.tsx` | **Crear** | UI para compartir/ver pantalla |
| `client/src/hooks/useScreenShare.ts` | **Crear** | Lógica de captura de pantalla |

**Tiempo estimado**: ⏱️ 3-4 horas

---

## 🧠 Fase 2 — IA Integrada

### 📌 Objetivo
Integrar inteligencia artificial para asistencia, moderación y traducción.

### 🧩 Feature 2.1: Asistente IA en Canales

**Descripción**: Un bot de IA al que se puede llamar con `@bot` dentro de cualquier canal. El asistente tiene acceso al historial del canal para responder preguntas contextuales.

**Comandos del asistente**:
| Comando | Función |
|---------|---------|
| `@bot resume this week` | Resume la actividad del canal de la última semana |
| `@bot what did [user] say about X?` | Busca en el historial menciones de X |
| `@bot answer: [pregunta]` | Responde basado en el contexto del canal |
| `@bot suggest tasks from our discussion` | Extrae tareas de la conversación |
| `@bot summarize [número] messages` | Resume los últimos N mensajes |

**Arquitectura**:
```
Mensaje → ¿Contiene @bot? → Sí → Extraer prompt
                                   ↓
                           Embeddings API
                                   ↓
                      Buscar en MongoDB Atlas (vector search)
                                   ↓
                      Construir contexto + prompt
                                   ↓
                           LLM (GPT-4/Claude)
                                   ↓
                         Responder en el canal
```

**Archivos a crear/modificar**:
| Archivo | Acción | Propósito |
|---------|--------|-----------|
| `server/src/services/aiAssistant.ts` | **Crear** | Lógica del asistente IA |
| `server/src/services/embeddings.ts` | **Crear** | Generar y buscar embeddings |
| `server/src/services/llm.ts` | **Crear** | Cliente para API de LLM |
| `server/src/socket/aiHandler.ts` | **Crear** | Handler socket para @bot |
| `server/src/models/MessageEmbedding.ts` | **Crear** | Almacenar embeddings de mensajes |
| `client/src/components/AIAssistant.tsx` | **Crear** | UI del asistente (botón + modal) |
| `.env` | **Modificar** | Agregar API keys de IA |

**Dependencias**:
```
npm install openai @langchain/core @langchain/mongodb
```

**Tiempo estimado**: ⏱️ 8-12 horas

---

### 🧩 Feature 2.2: Moderación Automática

**Descripción**: Sistema de moderación que detecta spam, toxicidad y contenido sensible en tiempo real, con acciones configurables (ocultar, alertar, bloquear).

**Niveles de moderación**:
| Nivel | Acción | Descripción |
|-------|--------|-------------|
| 🔵 Bajo | Marcar como "sensible" | Whisper: "Mensaje oculto — click para revelar" |
| 🟡 Medio | Notificar al moderador | Enviar alerta al canal de moderación |
| 🔴 Alto | Bloquear automáticamente | Eliminar mensaje + ban temporal del usuario |

**Archivos a crear/modificar**:
| Archivo | Acción | Propósito |
|---------|--------|-----------|
| `server/src/services/moderation.ts` | **Crear** | Pipeline de moderación |
| `server/src/middleware/moderation.ts` | **Crear** | Middleware Express/Socket |
| `server/src/models/ModerationLog.ts` | **Crear** | Log de acciones de moderación |
| `client/src/components/ModeratedMessage.tsx` | **Crear** | Mensaje oculto por moderación |

**Tiempo estimado**: ⏱️ 4-6 horas

---

### 🧩 Feature 2.3: Traducción Automática

**Descripción**: Traducción en línea de mensajes. Cada mensaje tiene un botón "Translate" que lo traduce al idioma del usuario. Cada usuario configura su idioma preferido.

**Archivos a crear/modificar**:
| Archivo | Acción | Propósito |
|---------|--------|-----------|
| `server/src/services/translation.ts` | **Crear** | Servicio de traducción (DeepL/Google) |
| `client/src/components/TranslationBadge.tsx` | **Crear** | Badge "Translated from [idioma]" |
| `client/src/context/SettingsContext.tsx` | **Crear** | Preferencias de idioma del usuario |
| `client/src/components/MessageBubble.tsx` | **Modificar** | Botón de traducción |

**Tiempo estimado**: ⏱️ 3-5 horas

---

## 🤖 Fase 3 — Automatización y Extensibilidad

### 📌 Objetivo
Convertir FlowChat en una plataforma extensible con bots, comandos y automatizaciones.

### 🧩 Feature 3.1: Sistema de Bots + Webhooks

**Descripción**: API de plugins que permite conectar servicios externos (GitHub, Jira, Sentry, CI/CD) mediante webhooks. Los bots pueden escuchar eventos y responder en canales.

**Eventos del sistema**:
| Evento | Descripción | Webhook enviado a |
|--------|-------------|-------------------|
| `message.created` | Nuevo mensaje en canal | URL configurada del bot |
| `message.edited` | Mensaje editado | URL configurada del bot |
| `user.joined` | Usuario se unió al canal | URL configurada del bot |
| `channel.created` | Nuevo canal creado | URL configurada del bot |

**Bots nativos incluidos**:
| Bot | Función |
|-----|---------|
| **GitHub Bot** | Notifica PRs, issues, commits en canales configurados |
| **Jira Bot** | Notifica cambios en tickets, sprints |
| **Sentry Bot** | Alerta errores en producción |
| **RSS Bot** | Monitorea feeds RSS y publica en canales |

**Archivos a crear/modificar**:
| Archivo | Acción | Propósito |
|---------|--------|-----------|
| `server/src/models/Bot.ts` | **Crear** | Modelo de bot registrado |
| `server/src/models/Webhook.ts` | **Crear** | Modelo de webhook |
| `server/src/services/webhookDispatcher.ts` | **Crear** | Dispatcher de webhooks |
| `server/src/bots/github.ts` | **Crear** | Integración con GitHub |
| `server/src/bots/jira.ts` | **Crear** | Integración con Jira |
| `server/src/bots/sentry.ts` | **Crear** | Integración con Sentry |
| `server/src/bots/rss.ts` | **Crear** | Lector RSS |
| `server/src/routes/botRoutes.ts` | **Crear** | Rutas para bots/webhooks |
| `client/src/pages/BotSettings.tsx` | **Crear** | UI de configuración de bots |
| `client/src/App.tsx` | **Modificar** | Agregar ruta de settings |

**Tiempo estimado**: ⏱️ 10-14 horas

---

### 🧩 Feature 3.2: Comandos tipo Slack

**Descripción**: Sistema de comandos slash (`/`) que ejecutan acciones dentro del chat.

**Comandos a implementar**:
| Comando | Descripción | Implementación |
|---------|-------------|----------------|
| `/gif [query]` | Envía un GIF animado | API Tenor/Giphy |
| `/poll [pregunta] \| op1 \| op2` | Crea encuesta en línea | Lógica propia + socket |
| `/remind me [time] [texto]` | Recordatorio programado | Cron + notificación |
| `/code [language]` | Bloque de código | Syntax highlighting |
| `/me [acción]` | Acción en tercera persona | Estilo IRC |
| `/shrug` | Envía ¯\\_(ツ)_/¯ | Texto predefinido |
| `/tableflip` | Envía (╯°□°)╯︵ ┻━┻ | Texto predefinido |

**Arquitectura del parser**:
```
Mensaje entrante
    │
    ▼
¿Empieza con '/'?
    │         │
   Sí         No → Mensaje normal
    │
    ▼
Parser: extraer comando + args
    │
    ▼
Router de comandos
    │
    ├── /gif → buscar en API → embed GIF
    ├── /poll → crear encuesta → broadcast
    ├── /remind → programar → responder
    └── /code → formatear → enviar
```

**Archivos a crear/modificar**:
| Archivo | Acción | Propósito |
|---------|--------|-----------|
| `server/src/services/commandParser.ts` | **Crear** | Parser de comandos slash |
| `server/src/commands/gif.ts` | **Crear** | Comando /gif |
| `server/src/commands/poll.ts` | **Crear** | Comando /poll |
| `server/src/commands/remind.ts` | **Crear** | Comando /remind |
| `server/src/models/Poll.ts` | **Crear** | Modelo de encuesta |
| `client/src/components/PollView.tsx` | **Crear** | UI de encuesta interactiva |
| `client/src/components/GifPicker.tsx` | **Crear** | Selector de GIFs |
| `client/src/components/CodeBlock.tsx` | **Crear** | Bloque de código con highlight |
| `client/src/components/MessageInput.tsx` | **Modificar** | Detectar '/' y autocompletar |

**Tiempo estimado**: ⏱️ 6-8 horas

---

### 🧩 Feature 3.3: Threads (Hilos de Conversación)

**Descripción**: Sistema de hilos que permite responder a un mensaje específico, abriendo un panel lateral con la conversación del hilo — sin saturar el canal principal.

**Arquitectura**:
```
CANAL PRINCIPAL                    PANEL DE THREAD
┌─────────────────────┐     ┌────────────────────┐
│ Mensaje A           │────►│ Respuesta 1        │
│   └─ 3 replies      │     │ Respuesta 2        │
│ Mensaje B           │     │ Respuesta 3        │
│   └─ 1 reply        │     │ [Input...]         │
│ Mensaje C           │     └────────────────────┘
└─────────────────────┘
```

**Archivos a crear/modificar**:
| Archivo | Acción | Propósito |
|---------|--------|-----------|
| `server/src/models/Thread.ts` | **Crear** | Modelo de thread |
| `server/src/controllers/threadController.ts` | **Crear** | CRUD de threads |
| `server/src/routes/threadRoutes.ts` | **Crear** | Rutas de threads |
| `client/src/components/ThreadPanel.tsx` | **Crear** | Panel lateral de thread |
| `client/src/components/ThreadPreview.tsx` | **Crear** | Preview "N replies" |
| `client/src/components/MessageBubble.tsx` | **Modificar** | Botón "Reply in thread" |
| `client/src/pages/Chat.tsx` | **Modificar** | Layout con panel de thread |
| `client/src/index.css` | **Modificar** | Estilos del panel lateral |

**Eventos Socket nuevos**:
| Evento | Dirección | Descripción |
|--------|-----------|-------------|
| `thread:created` | Servidor → Cliente | Nuevo thread |
| `thread:reply` | Servidor → Cliente | Nueva respuesta en thread |
| `thread:open` | Cliente → Servidor | Usuario abrió un thread |

**Tiempo estimado**: ⏱️ 5-7 horas

---

## 🎨 Fase 4 — UX de Otro Nivel

### 📌 Objetivo
Hacer que FlowChart se sienta como un producto premium, con detalles que enamoran.

### 🧩 Feature 4.1: Temas Personalizables

**Descripción**: Editor visual de temas donde el usuario puede personalizar colores, y compartir temas con enlaces.

**Paleta editable**:
| Variable CSS | Control UI | Default |
|-------------|------------|---------|
| `--bg` | Color picker | `#0f1117` |
| `--surface` | Color picker | `#1a1d27` |
| `--primary` | Color picker | `#6366f1` |
| `--text` | Color picker | `#e8eaed` |
| `--border-radius` | Slider | `10px` |
| Font | Selector | `Inter` |

**Temas populares predefinidos**:
| Tema | Descripción |
|------|-------------|
| 🌙 **FlowDark** (default) | Oscuro con acentos índigo |
| ☀️ **FlowLight** | Claro, estilo moderno |
| 🏔️ **Nord** | Azules fríos, estilo Nord |
| 🦇 **Dracula** | Púrpuras oscuros |
| 🌅 **Solarized** | Tonos tierra, baja saturación |
| 🌸 **Tokyo Night** | Azules y rosas neón |

**Archivos a crear/modificar**:
| Archivo | Acción | Propósito |
|---------|--------|-----------|
| `client/src/context/ThemeContext.tsx` | **Crear** | Proveedor de tema |
| `client/src/pages/ThemeEditor.tsx` | **Crear** | Editor visual de temas |
| `client/src/components/ThemePreview.tsx` | **Crear** | Preview en vivo del tema |
| `client/src/index.css` | **Modificar** | Usar variables del tema |
| `client/src/components/Sidebar.tsx` | **Modificar** | Acceso al editor de temas |

**Tiempo estimado**: ⏱️ 3-5 horas

---

### 🧩 Feature 4.2: Perfiles de Usuario

**Descripción**: Perfiles enriquecidos con avatar, banner, bio, pronombres, zona horaria, estado personalizado e integración con Spotify.

**Modelo de perfil extendido**:
```typescript
interface UserProfile {
  avatar: string;           // URL de imagen
  banner: string;           // Imagen de portada (1400x400)
  bio: string;              // Biografía (máx 500 chars)
  pronouns: string;         // Ej: "they/them", "he/him"
  timezone: string;         // Ej: "America/Mexico_City"
  status: {
    text: string;           // Estado personalizado
    emoji: string;          // Emoji del estado
    expiresAt?: Date;       // "Vuelvo en 30 min"
  };
  spotify?: {
    track: string;
    artist: string;
    albumArt: string;
  };
}
```

**Archivos a crear/modificar**:
| Archivo | Acción | Propósito |
|---------|--------|-----------|
| `client/src/pages/Profile.tsx` | **Crear** | Página de perfil |
| `client/src/components/ProfileCard.tsx` | **Crear** | Card de perfil (hover en avatar) |
| `client/src/components/StatusPicker.tsx` | **Crear** | Selector de estado |
| `server/src/controllers/profileController.ts` | **Crear** | CRUD de perfiles |
| `server/src/routes/profileRoutes.ts` | **Crear** | Rutas de perfiles |
| `client/src/components/Sidebar.tsx` | **Modificar** | Indicador de estado + menú |

**Tiempo estimado**: ⏱️ 4-6 horas

---

### 🧩 Feature 4.3: Reacciones con Emojis Animados

**Descripción**: Sistema de reacciones como Slack/Discord, con emojis animados y "megamojis" (enviar solo un emoji lo muestra grande).

**Características**:
- Pick de emojis con búsqueda y categorías (usando `emoji-mart`)
- Reacciones con contador (click para sumar)
- Efectos de partículas al reaccionar
- Megamojis: si el mensaje es solo un emoji, se muestra 3x más grande
- Emojis personalizados (subir imagen → emoji del servidor)

**Archivos a crear/modificar**:
| Archivo | Acción | Propósito |
|---------|--------|-----------|
| `client/src/components/EmojiPicker.tsx` | **Crear** | Selector de emojis |
| `client/src/components/ReactionBar.tsx` | **Crear** | Barra de reacciones |
| `client/src/components/MessageBubble.tsx` | **Modificar** | Integrar reacciones + megamojis |
| `client/src/components/MegaEmoji.tsx` | **Crear** | Emoji gigante animado |
| `server/src/models/Reaction.ts` | **Crear** | Modelo de reacción |
| `server/src/socket/reactionHandler.ts` | **Crear** | Eventos socket de reacciones |

**Tiempo estimado**: ⏱️ 4-6 horas

---

## 🏗️ Fase 5 — Arquitectura Legendaria

### 📌 Objetivo
Hacer que FlowChat sea indestructible, portable y offline-first.

### 🧩 Feature 5.1: Modo Offline-First con Sync Engine

**Descripción**: Los mensajes se guardan en IndexedDB (navegador) primero, y se sincronizan con la BD cuando hay conexión. El chat funciona sin internet.

**Arquitectura**:
```
┌─────────────────────────────────────┐
│         Service Worker              │
│  ┌─────────┐    ┌───────────────┐   │
│  │ Cache   │    │ Sync Queue    │   │
│  │ (Assets)│    │ (Pendientes)  │   │
│  └─────────┘    └───────┬───────┘   │
│                         │           │
└─────────────────────────┼───────────┘
                          │
          ┌───────────────┼───────────────┐
          │ Online        │ Offline       │
     ┌────▼────┐     ┌────▼────┐     ┌────▼────┐
     │ MongoDB │     │ Dexie   │     │ Dexie   │
     │ (Cloud) │◄───►│ (Local) │     │ (Local) │
     └─────────┘     └─────────┘     └─────────┘
                          │               │
                     Live Sync       Sync cuando
                                     reconecta
```

**Archivos a crear/modificar**:
| Archivo | Acción | Propósito |
|---------|--------|-----------|
| `client/public/sw.js` | **Crear** | Service Worker |
| `client/src/services/db.ts` | **Crear** | Cliente Dexie.js (IndexedDB) |
| `client/src/services/syncEngine.ts` | **Crear** | Motor de sincronización |
| `client/src/hooks/useOffline.ts` | **Crear** | Hook de estado de conexión |
| `client/src/context/ChatContext.tsx` | **Modificar** | Integrar offline-first |
| `client/src/main.tsx` | **Modificar** | Registrar Service Worker |

**Dependencias**:
```
npm install dexie
```

**Tiempo estimado**: ⏱️ 8-12 horas

---

### 🧩 Feature 5.2: Cliente CLI en Terminal

**Descripción**: La misma app de FlowChat accesible desde la terminal. Leer y enviar mensajes sin abrir el navegador.

**Comandos CLI**:
```
flowchat login
flowchat channels
flowchat channel #general
flowchat send #general "Hola a todos"
flowchat listen #general
```

**Tecnología**: Node.js + `blessed` (TUI) + `socket.io-client`

**Archivos a crear**:
| Archivo | Propósito |
|---------|-----------|
| `cli/index.ts` | Entry point de la CLI |
| `cli/commands/auth.ts` | Comandos de autenticación |
| `cli/commands/channels.ts` | Listar y seleccionar canales |
| `cli/commands/messages.ts` | Enviar y recibir mensajes |
| `cli/ui/layout.ts` | Layout de terminal (blessed) |
| `cli/ui/chatView.ts` | Vista de conversación en terminal |
| `cli/ui/input.ts` | Input de mensajes en terminal |
| `cli/package.json` | Dependencias de la CLI |

**Tiempo estimado**: ⏱️ 6-8 horas

---

### 🧩 Feature 5.3: Docker Compose 1-Click

**Descripción**: Despliegue con un solo comando: `docker compose up`. Incluye MongoDB, Backend, Frontend, y configuración automática de HTTPS.

**Archivos a crear**:
| Archivo | Propósito |
|---------|-----------|
| `docker-compose.yml` | Orquestación de servicios |
| `Dockerfile.backend` | Imagen del backend |
| `Dockerfile.frontend` | Imagen del frontend (nginx) |
| `nginx.conf` | Configuración de nginx para el frontend |
| `.env.docker` | Variables de entorno para Docker |
| `scripts/init-db.sh` | Script de inicialización de BD |
| `scripts/backup.sh` | Script de backup automático |

**docker-compose.yml**:
```yaml
version: '3.8'
services:
  mongodb:
    image: mongo:7
    volumes:
      - mongo-data:/data/db
    restart: unless-stopped

  backend:
    build:
      context: ./server
      dockerfile: ../Dockerfile.backend
    environment:
      - MONGODB_URI=mongodb://mongodb:27017/flowchat
      - JWT_SECRET=${JWT_SECRET}
    depends_on:
      - mongodb
    restart: unless-stopped

  frontend:
    build:
      context: ./client
      dockerfile: ../Dockerfile.frontend
    ports:
      - "80:80"
      - "443:443"
    depends_on:
      - backend
    restart: unless-stopped

volumes:
  mongo-data:
```

**Tiempo estimado**: ⏱️ 2-3 horas

---

## 📊 Fase 6 — Analytics & Insights

### 📌 Objetivo
Proporcionar datos y métricas sobre la actividad del equipo.

### 🧩 Feature 6.1: Dashboard de Analytics

**Descripción**: Panel con gráficos y estadísticas sobre el uso del chat.

**Métricas**:
| Métrica | Visualización |
|---------|---------------|
| Mensajes por día | 📊 Gráfico de líneas (7/30 días) |
| Canales más activos | 📊 Bar chart |
| Horas pico de actividad | 📊 Heatmap |
| Usuarios más activos | 📊 Leaderboard (anónimo) |
| Tiempo de respuesta promedio | 📊 Stat card |
| Palabras más usadas | ☁️ Word cloud |

**Archivos a crear/modificar**:
| Archivo | Acción | Propósito |
|---------|--------|-----------|
| `server/src/services/analytics.ts` | **Crear** | Pipeline de agregación de datos |
| `server/src/routes/analyticsRoutes.ts` | **Crear** | Endpoints de analytics |
| `client/src/pages/Analytics.tsx` | **Crear** | Página de dashboard |
| `client/src/components/charts/LineChart.tsx` | **Crear** | Componente de gráfico de líneas |
| `client/src/components/charts/BarChart.tsx` | **Crear** | Componente de bar chart |
| `client/src/components/charts/Heatmap.tsx` | **Crear** | Componente de heatmap |
| `client/src/components/charts/WordCloud.tsx` | **Crear** | Nube de palabras |

**Dependencias**:
```
npm install recharts d3-cloud
```

**Tiempo estimado**: ⏱️ 6-8 horas

---

### 🧩 Feature 6.2: Búsqueda Full-Text

**Descripción**: Búsqueda tipo "Spotlight" con Cmd+K. Resultados ponderados por relevancia.

**Características**:
- Atajo de teclado: `Cmd+K` (Mac) / `Ctrl+K` (Windows/Linux)
- Búsqueda en todos los canales que el usuario puede ver
- Resultados ponderados: título de canal > nombre de usuario > contenido del mensaje
- Fragmento del mensaje con contexto alrededor del match
- Filtros: `in:#general`, `from:@usuario`, `before:2025-01-01`

**Archivos a crear/modificar**:
| Archivo | Acción | Propósito |
|---------|--------|-----------|
| `server/src/services/search.ts` | **Crear** | Motor de búsqueda con MongoDB $text |
| `server/src/routes/searchRoutes.ts` | **Crear** | Endpoint de búsqueda |
| `client/src/components/SearchPalette.tsx` | **Crear** | Paleta de búsqueda tipo Spotlight |
| `client/src/components/SearchResult.tsx` | **Crear** | Resultado individual con contexto |
| `client/src/App.tsx` | **Modificar** | Atajo de teclado global |

**Tiempo estimado**: ⏱️ 4-6 horas

---

## 🏆 MVP Legendario (Top 3 Prioridades)

Si tuviera que elegir solo 3 features para implementar **ahora mismo**, serían estos por su relación impacto/esfuerzo:

### 🥇 Prioridad 1: Threads (Hilos)
**Impacto**: 🔥🔥🔥🔥🔥 | **Esfuerzo**: ⏱️ 5-7 horas
> Los threads son el feature que más distingue un chat "básico" de uno "profesional". Slack demostró que los threads son esenciales para conversaciones organizadas sin saturar el canal principal.

### 🥇 Prioridad 2: Comandos Slash (/gif, /poll, /remind)
**Impacto**: 🔥🔥🔥🔥 | **Esfuerzo**: ⏱️ 6-8 horas
> Los comandos hacen que el chat se sienta vivo. `/gif` da personalidad, `/poll` da utilidad para equipos, y `/remind` convierte al chat en un asistente personal.

### 🥇 Prioridad 3: Docker Compose
**Impacto**: 🔥🔥🔥🔥 | **Esfuerzo**: ⏱️ 2-3 horas
> Sin Docker, adoptar FlowChat requiere instalar MongoDB manualmente. Con `docker compose up`, cualquiera puede tener FlowChat corriendo en 1 minuto. Esto multiplica la adopción.

### Orden de implementación

```
Semana 1: Docker Compose (base para todo)
             │
Semana 2: Threads (arquitectura de hilos)
             │
Semana 3: Comandos Slash (engagement)
             │
Semana 4: Reacciones + Emojis (diversión)
             │
Semana 5: Perfiles de usuario (identidad)
             │
Semana 6: Búsqueda full-text (utilidad)
             │
Semana 7: IA Assistant (wow factor)
             │
Semana 8: Offline-first (profesionalismo)
```

---

## 📐 Especificaciones Técnicas Detalladas

### Feature 1: Threads

**Modelo de datos**:
```typescript
interface IThread {
  _id: ObjectId;
  parentMessage: ObjectId;   // Mensaje raíz del thread
  channel: ObjectId;         // Canal al que pertenece
  replyCount: number;        // Contador de respuestas (cache)
  lastReplyAt: Date;         // Última actividad
  createdAt: Date;
}

interface IReply {
  _id: ObjectId;
  thread: ObjectId;          // Referencia al thread
  sender: ObjectId;          // Quién responde
  content: string;           // Contenido de la respuesta
  createdAt: Date;
}
```

**Endpoints API**:
| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/api/threads` | Crear thread desde un mensaje |
| `GET` | `/api/threads/:id/replies` | Obtener respuestas (paginadas) |
| `POST` | `/api/threads/:id/replies` | Agregar respuesta |
| `DELETE` | `/api/threads/:id/replies/:replyId` | Eliminar respuesta |

**Eventos Socket**:
| Evento | Dirección | Payload |
|--------|-----------|---------|
| `thread:created` | Cliente → Servidor → Broadcast | `{ messageId, threadId }` |
| `thread:reply` | Cliente → Servidor → Broadcast | `{ threadId, reply }` |
| `thread:open` | Cliente → Servidor | `{ threadId }` |

**Componentes React**:
```
ThreadPanel.tsx
├── ThreadHeader.tsx (mensaje original + cerrar)
├── ReplyList.tsx (lista de respuestas)
│   └── ReplyItem.tsx (cada respuesta individual)
└── ReplyInput.tsx (input para nueva respuesta)
```

---

### Feature 2: Comandos Slash

**Parser de comandos**:
```typescript
interface ParsedCommand {
  command: string;      // "gif", "poll", "remind", etc.
  args: string[];       // Argumentos del comando
  raw: string;          // Texto original
}

function parseCommand(input: string): ParsedCommand | null {
  if (!input.startsWith('/')) return null;
  const parts = input.slice(1).split(' ');
  return {
    command: parts[0].toLowerCase(),
    args: parts.slice(1),
    raw: input,
  };
}
```

**Router de comandos**:
```typescript
const commandRegistry = new Map<string, CommandHandler>();

commandRegistry.set('gif', async (args, context) => {
  const query = args.join(' ');
  const gifs = await giphyApi.search(query);
  return { type: 'embed', content: gifs[0].url };
});

commandRegistry.set('poll', async (args, context) => {
  const [question, ...options] = args.join(' ').split('|');
  const poll = await Poll.create({ question, options: options.map(o => o.trim()) });
  return { type: 'poll', pollId: poll._id };
});
```

**Autocompletado en el frontend**:
```typescript
// En MessageInput.tsx
const [suggestions, setSuggestions] = useState<CommandSuggestion[]>([]);

const handleInput = (value: string) => {
  if (value.startsWith('/')) {
    const partial = value.slice(1).split(' ')[0];
    const matches = COMMANDS.filter(c => c.startsWith(partial));
    setSuggestions(matches.map(c => ({ command: c, description: COMMAND_DESCRIPTIONS[c] })));
  } else {
    setSuggestions([]);
  }
};
```

---

### Feature 3: Docker Compose

**Estructura de Docker**:
```
flowchat/
├── docker-compose.yml          # Orquestación
├── Dockerfile.backend          # Backend: node:20-alpine
├── Dockerfile.frontend         # Frontend: nginx:alpine
├── nginx.conf                  # Configuración de nginx
├── .env.docker                 # Variables para Docker
└── scripts/
    ├── init-db.sh              # Inicializar BD con índices
    └── backup.sh               # Backup automático a S3
```

**Dockerfile.backend**:
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY server/package*.json ./
RUN npm ci
COPY server/ ./
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
EXPOSE 3002
CMD ["node", "dist/server.js"]
```

**Dockerfile.frontend**:
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

---

## 📦 Arquitectura de Archivos Propuesta

Después de implementar todas las fases, la estructura del proyecto sería:

```
flowchat/
├── server/                       # Backend
│   ├── src/
│   │   ├── config/db.ts
│   │   ├── middleware/
│   │   │   ├── auth.ts
│   │   │   └── moderation.ts     # [F2] Moderación IA
│   │   ├── models/
│   │   │   ├── User.ts
│   │   │   ├── Channel.ts
│   │   │   ├── Message.ts
│   │   │   ├── Document.ts       # [F1] Documentos Y.js
│   │   │   ├── Thread.ts         # [F3] Hilos
│   │   │   ├── Poll.ts           # [F3] Encuestas
│   │   │   ├── Bot.ts            # [F3] Bots registrados
│   │   │   ├── Webhook.ts        # [F3] Webhooks
│   │   │   ├── Reaction.ts       # [F4] Reacciones
│   │   │   └── ModerationLog.ts  # [F2] Logs de moderación
│   │   ├── controllers/
│   │   │   ├── authController.ts
│   │   │   ├── channelController.ts
│   │   │   ├── messageController.ts
│   │   │   ├── threadController.ts    # [F3]
│   │   │   ├── profileController.ts   # [F4]
│   │   │   └── botController.ts       # [F3]
│   │   ├── routes/
│   │   │   ├── authRoutes.ts
│   │   │   ├── channelRoutes.ts
│   │   │   ├── messageRoutes.ts
│   │   │   ├── threadRoutes.ts        # [F3]
│   │   │   ├── profileRoutes.ts       # [F4]
│   │   │   ├── botRoutes.ts           # [F3]
│   │   │   ├── searchRoutes.ts        # [F6]
│   │   │   └── analyticsRoutes.ts     # [F6]
│   │   ├── socket/
│   │   │   ├── index.ts
│   │   │   ├── yjs.ts                 # [F1] CRDTs
│   │   │   ├── voiceSignaling.ts      # [F1] WebRTC
│   │   │   └── aiHandler.ts           # [F2] IA
│   │   ├── services/
│   │   │   ├── aiAssistant.ts         # [F2] Asistente IA
│   │   │   ├── embeddings.ts          # [F2] Embeddings
│   │   │   ├── llm.ts                 # [F2] Cliente LLM
│   │   │   ├── moderation.ts          # [F2] Moderación
│   │   │   ├── translation.ts         # [F2] Traducción
│   │   │   ├── webhookDispatcher.ts   # [F3] Webhooks
│   │   │   ├── commandParser.ts       # [F3] Comandos slash
│   │   │   ├── search.ts             # [F6] Búsqueda
│   │   │   └── analytics.ts          # [F6] Analytics
│   │   ├── commands/                  # [F3] Comandos slash
│   │   │   ├── gif.ts
│   │   │   ├── poll.ts
│   │   │   └── remind.ts
│   │   ├── bots/                      # [F3] Bots nativos
│   │   │   ├── github.ts
│   │   │   ├── jira.ts
│   │   │   ├── sentry.ts
│   │   │   └── rss.ts
│   │   └── server.ts
│   ├── .env
│   ├── package.json
│   └── tsconfig.json
│
├── client/                       # Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── ChatView.tsx
│   │   │   ├── MessageBubble.tsx
│   │   │   ├── MessageInput.tsx
│   │   │   ├── ProtectedRoute.tsx
│   │   │   ├── ThreadPanel.tsx        # [F3] Panel de hilos
│   │   │   ├── ThreadPreview.tsx      # [F3] Preview de hilos
│   │   │   ├── PollView.tsx           # [F3] Encuestas
│   │   │   ├── GifPicker.tsx          # [F3] Selector de GIFs
│   │   │   ├── CodeBlock.tsx          # [F3] Bloques de código
│   │   │   ├── EmojiPicker.tsx        # [F4] Selector de emojis
│   │   │   ├── ReactionBar.tsx        # [F4] Reacciones
│   │   │   ├── MegaEmoji.tsx          # [F4] Emoji gigante
│   │   │   ├── ProfileCard.tsx        # [F4] Card de perfil
│   │   │   ├── StatusPicker.tsx       # [F4] Estado personalizado
│   │   │   ├── VoiceChannel.tsx       # [F1] Voz
│   │   │   ├── ScreenShare.tsx        # [F1] Compartir pantalla
│   │   │   ├── AIAssistant.tsx        # [F2] Asistente IA
│   │   │   ├── ModeratedMessage.tsx   # [F2] Mensaje moderado
│   │   │   ├── TranslationBadge.tsx   # [F2] Badge de traducción
│   │   │   ├── ThemePreview.tsx       # [F4] Preview de temas
│   │   │   ├── SearchPalette.tsx      # [F6] Búsqueda Cmd+K
│   │   │   ├── SearchResult.tsx       # [F6] Resultado de búsqueda
│   │   │   └── charts/               # [F6] Gráficos
│   │   │       ├── LineChart.tsx
│   │   │       ├── BarChart.tsx
│   │   │       ├── Heatmap.tsx
│   │   │       └── WordCloud.tsx
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── Chat.tsx
│   │   │   ├── Profile.tsx            # [F4] Perfil de usuario
│   │   │   ├── ThemeEditor.tsx        # [F4] Editor de temas
│   │   │   ├── BotSettings.tsx        # [F3] Configuración de bots
│   │   │   └── Analytics.tsx          # [F6] Dashboard
│   │   ├── hooks/
│   │   │   ├── useCollaborativeEdit.ts # [F1] Edición colaborativa
│   │   │   ├── useWebRTC.ts           # [F1] WebRTC
│   │   │   ├── useMediaDevices.ts     # [F1] Dispositivos multimedia
│   │   │   └── useOffline.ts          # [F5] Estado offline
│   │   ├── context/
│   │   │   ├── AuthContext.tsx
│   │   │   ├── ChatContext.tsx
│   │   │   ├── ThemeContext.tsx        # [F4] Temas
│   │   │   └── SettingsContext.tsx     # [F2] Preferencias
│   │   ├── services/
│   │   │   ├── api.ts
│   │   │   ├── socket.ts
│   │   │   ├── db.ts                  # [F5] IndexedDB
│   │   │   └── syncEngine.ts          # [F5] Sincronización
│   │   ├── types/
│   │   │   └── index.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── public/
│   │   └── sw.js                      # [F5] Service Worker
│   ├── package.json
│   ├── vite.config.ts
│   └── index.html
│
├── cli/                          # [F5] CLI en terminal
│   ├── index.ts
│   ├── commands/
│   │   ├── auth.ts
│   │   ├── channels.ts
│   │   └── messages.ts
│   ├── ui/
│   │   ├── layout.ts
│   │   ├── chatView.ts
│   │   └── input.ts
│   └── package.json
│
├── docker-compose.yml            # [F5] Docker
├── Dockerfile.backend            # [F5]
├── Dockerfile.frontend           # [F5]
├── nginx.conf                    # [F5]
├── scripts/
│   ├── init-db.sh                # [F5]
│   └── backup.sh                 # [F5]
├── ROADMAP.md                    # ← Este archivo
└── README.md
```

---

## 🎯 Resumen de Tiempos Estimados

| Fase | Features | Tiempo Total |
|------|----------|-------------|
| ⚡ F1: Tiempo Real | CRDTs, Voz, Screenshare | 13-18h |
| 🧠 F2: IA | Asistente, Moderación, Traducción | 15-23h |
| 🤖 F3: Automatización | Bots, Comandos, Threads | 21-29h |
| 🎨 F4: UX | Temas, Perfiles, Reacciones | 11-17h |
| 🏗️ F5: Arquitectura | Offline, CLI, Docker | 16-23h |
| 📊 F6: Analytics | Dashboard, Búsqueda | 10-14h |
| **Total** | **17 features** | **86-124h** |

---

> **🏁 Listo para empezar en el próximo chat.** Solo di: *"FlowChat, implementa [nombre de la feature]"* y lo construimos juntos.

---

<div align="center">
  <p>Hecho con ❤️ para llevar FlowChat al siguiente nivel 🚀</p>
  <p>
    <a href="#-índice-del-roadmap">Volver al inicio</a>
  </p>
</div>
