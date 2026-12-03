import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { CHARACTERS } from './src/game/characters';
import { createFighter, stepFighters } from './src/game/engine';
import type {
  CharacterId,
  FighterState,
  FloatingCallout,
  GameState,
  HitSpark,
  OnlineFighterSnapshot,
  OnlineMatchSnapshot,
  PlayerInputState,
  SoundEventName,
  StageId,
} from './src/game/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ROUND_TIME_SECONDS = 99;

interface RoomClient {
  ws: WebSocket;
  slot: 1 | 2;
}

interface RoomState {
  code: string;
  host: RoomClient | null;
  guest: RoomClient | null;
  p1Char: CharacterId;
  p2Char: CharacterId;
  stage: StageId;
  gameState: GameState;
  p1: FighterState;
  p2: FighterState;
  sparks: HitSpark[];
  callouts: FloatingCallout[];
  nextId: number;
  roundNumber: number;
  timerFrames: number;
  introFrames: number;
  roundEndFrames: number;
  hitstopFrames: number;
  shakeFrames: number;
  rageFreezeFlash: number;
  bannerText: string | null;
  bannerSubtext: string | null;
  matchWinner: 1 | 2 | null;
  p1Hold: { left: boolean; right: boolean; up: boolean; down: boolean };
  p2Hold: { left: boolean; right: boolean; up: boolean; down: boolean };
  p1TapQueue: { punch: boolean; heavy: boolean; kick: boolean; rage: boolean; berserk: boolean };
  p2TapQueue: { punch: boolean; heavy: boolean; kick: boolean; rage: boolean; berserk: boolean };
  pendingSounds: SoundEventName[];
  berserkBannerTimer: number;
  loopTimer: NodeJS.Timeout | null;
}

const rooms = new Map<string, RoomState>();
const clientToRoom = new WeakMap<WebSocket, { code: string; slot: 1 | 2 }>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  if (rooms.has(code)) return generateRoomCode();
  return code;
}

function emptyHold() {
  return { left: false, right: false, up: false, down: false };
}

function emptyTap() {
  return { punch: false, heavy: false, kick: false, rage: false, berserk: false };
}

function toFighterSnapshot(f: FighterState): OnlineFighterSnapshot {
  return {
    playerIndex: f.playerIndex,
    charId: f.config.id,
    isMirrorAlt: f.isMirrorAlt,
    x: Math.round(f.x * 10) / 10,
    y: Math.round(f.y * 10) / 10,
    facing: f.facing,
    hp: f.hp,
    maxHp: f.maxHp,
    rage: f.rage,
    berserkFrames: f.berserkFrames,
    hasUsedBerserk: f.hasUsedBerserk,
    action: f.action,
    actionFrame: f.actionFrame,
    comboCount: f.comboCount,
    roundsWon: f.roundsWon,
    grounded: f.grounded,
    crouching: f.crouching,
  };
}

function broadcastRoom(room: RoomState, payload: unknown) {
  const raw = JSON.stringify(payload);
  for (const client of [room.host, room.guest]) {
    if (client && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(raw);
    }
  }
}

function sendLobbyUpdate(room: RoomState) {
  broadcastRoom(room, {
    type: 'room_lobby',
    lobby: {
      roomCode: room.code,
      p1Connected: Boolean(room.host),
      p2Connected: Boolean(room.guest),
      p1Char: room.p1Char,
      p2Char: room.p2Char,
      stage: room.stage,
    },
  });
}

function initRoomRound(
  room: RoomState,
  roundNum: number,
  p1Wins: number,
  p2Wins: number
) {
  const c1 = CHARACTERS[room.p1Char];
  const c2 = CHARACTERS[room.p2Char];
  room.p1 = createFighter(1, c1, false, p1Wins);
  room.p2 = createFighter(2, c2, room.p1Char === room.p2Char, p2Wins);
  room.sparks = [];
  room.callouts = [];
  room.roundNumber = roundNum;
  room.timerFrames = ROUND_TIME_SECONDS * 60;
  room.introFrames = 78;
  room.roundEndFrames = 0;
  room.hitstopFrames = 0;
  room.shakeFrames = 0;
  room.rageFreezeFlash = 0;
  room.bannerText = `ROUND ${roundNum}`;
  room.bannerSubtext = 'GET READY';
  room.matchWinner = null;
  room.gameState = 'VERSUS_INTRO';
  room.p1TapQueue = emptyTap();
  room.p2TapQueue = emptyTap();
  room.pendingSounds.push('round_start');
}

function buildSnapshot(room: RoomState): OnlineMatchSnapshot {
  const sounds = room.pendingSounds.splice(0, room.pendingSounds.length);
  return {
    roomCode: room.code,
    gameState: room.gameState,
    stage: room.stage,
    p1Char: room.p1Char,
    p2Char: room.p2Char,
    p1: toFighterSnapshot(room.p1),
    p2: toFighterSnapshot(room.p2),
    sparks: room.sparks,
    callouts: room.callouts,
    timerSeconds: Math.max(0, Math.ceil(room.timerFrames / 60)),
    roundNumber: room.roundNumber,
    bannerText: room.bannerText,
    bannerSubtext: room.bannerSubtext,
    rageFreezeFlash: room.rageFreezeFlash,
    shakeFrames: room.shakeFrames,
    matchWinner: room.matchWinner,
    sounds,
  };
}

function stopRoomLoop(room: RoomState) {
  if (room.loopTimer) {
    clearInterval(room.loopTimer);
    room.loopTimer = null;
  }
}

function startRoomLoop(room: RoomState) {
  stopRoomLoop(room);
  let tickCount = 0;
  const nextIdRef = { current: room.nextId };

  room.loopTimer = setInterval(() => {
    tickCount += 1;

    room.sparks = room.sparks
      .map((s) => ({ ...s, age: s.age + 1 }))
      .filter((s) => s.age < s.maxAge);
    room.callouts = room.callouts
      .map((c) => ({ ...c, age: c.age + 1 }))
      .filter((c) => c.age < c.maxAge);

    if (room.shakeFrames > 0) room.shakeFrames = Math.max(0, room.shakeFrames - 0.65);
    if (room.rageFreezeFlash > 0)
      room.rageFreezeFlash = Math.max(0, room.rageFreezeFlash - 0.045);

    if (room.gameState === 'VERSUS_INTRO') {
      room.introFrames -= 1;
      if (room.introFrames === 26) {
        room.bannerText = 'FIGHT!';
        room.bannerSubtext = null;
      }
      if (room.introFrames <= 0) {
        room.bannerText = null;
        room.bannerSubtext = null;
        room.gameState = 'PLAYING';
      }
    } else if (room.gameState === 'ROUND_END') {
      room.roundEndFrames -= 1;
      if (room.roundEndFrames <= 0) {
        if (room.p1.roundsWon >= 2 || room.p2.roundsWon >= 2) {
          room.matchWinner = room.p1.roundsWon >= 2 ? 1 : 2;
          room.bannerText = null;
          room.bannerSubtext = null;
          room.gameState = 'GAME_OVER';
          room.pendingSounds.push('victory');
          stopRoomLoop(room);
          broadcastRoom(room, {
            type: 'match_state',
            snapshot: buildSnapshot(room),
          });
          return;
        } else {
          initRoomRound(
            room,
            room.roundNumber + 1,
            room.p1.roundsWon,
            room.p2.roundsWon
          );
        }
      }
    } else if (room.gameState === 'PLAYING') {
      if (room.berserkBannerTimer > 0) {
        room.berserkBannerTimer -= 1;
        if (room.berserkBannerTimer === 0) {
          room.bannerText = null;
          room.bannerSubtext = null;
        }
      }
      if (room.hitstopFrames > 0) {
        room.hitstopFrames -= 1;
      } else {
        room.timerFrames = Math.max(0, room.timerFrames - 1);

        const p1Input: PlayerInputState = {
          ...room.p1Hold,
          punchPressed: room.p1TapQueue.punch,
          heavyPressed: room.p1TapQueue.heavy,
          kickPressed: room.p1TapQueue.kick,
          ragePressed: room.p1TapQueue.rage,
          berserkPressed: room.p1TapQueue.berserk,
        };
        const p2Input: PlayerInputState = {
          ...room.p2Hold,
          punchPressed: room.p2TapQueue.punch,
          heavyPressed: room.p2TapQueue.heavy,
          kickPressed: room.p2TapQueue.kick,
          ragePressed: room.p2TapQueue.rage,
          berserkPressed: room.p2TapQueue.berserk,
        };

        room.p1TapQueue = emptyTap();
        room.p2TapQueue = emptyTap();

        const res = stepFighters(
          room.p1,
          room.p2,
          p1Input,
          p2Input,
          room.sparks,
          room.callouts,
          nextIdRef
        );

        room.nextId = nextIdRef.current;
        if (res.hitstopFrames > 0) room.hitstopFrames = res.hitstopFrames;
        if (res.shakeFrames > 0) room.shakeFrames = res.shakeFrames;
        if (res.rageFreezeFlash > 0) room.rageFreezeFlash = 1;
        if (res.sounds.length > 0) room.pendingSounds.push(...res.sounds);
        if (res.berserkBannerText) {
          room.bannerText = res.berserkBannerText;
          room.bannerSubtext = res.berserkSubtext;
          room.berserkBannerTimer = 55;
        }

        if (res.koTriggered && res.winnerPlayerIndex) {
          const winner = res.winnerPlayerIndex === 1 ? room.p1 : room.p2;
          winner.roundsWon += 1;
          const isPerfect = winner.hp === winner.maxHp;
          room.bannerText = isPerfect ? 'PERFECT!' : 'K.O.!';
          room.bannerSubtext = `${winner.config.name.toUpperCase()} TAKES ROUND ${room.roundNumber}`;
          room.pendingSounds.push('ko');
          room.roundEndFrames = 110;
          room.gameState = 'ROUND_END';
        } else if (room.timerFrames === 0) {
          const winIdx: 1 | 2 = room.p1.hp >= room.p2.hp ? 1 : 2;
          const winner = winIdx === 1 ? room.p1 : room.p2;
          winner.roundsWon += 1;
          winner.action = 'VICTORY';
          room.bannerText = 'TIME OVER';
          room.bannerSubtext = `${winner.config.name.toUpperCase()} WINS BY HP`;
          room.pendingSounds.push('ko');
          room.roundEndFrames = 110;
          room.gameState = 'ROUND_END';
        }
      }
    }

    // Broadcast authoritative state at 30Hz (every 2 ticks) or immediately on sound/banner transitions
    if (
      tickCount % 2 === 0 ||
      room.pendingSounds.length > 0 ||
      room.gameState !== 'PLAYING'
    ) {
      broadcastRoom(room, {
        type: 'match_state',
        snapshot: buildSnapshot(room),
      });
    }
  }, 1000 / 60);
}

async function bootstrap() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'create_room') {
        const p1Char: CharacterId =
          msg.p1Char === 'tux_putih' || msg.p1Char === 'keraton_jomok'
            ? msg.p1Char
            : 'tux_hitam';
        const stage: StageId =
          msg.stage === 'ballroom' || msg.stage === 'keraton'
            ? msg.stage
            : 'pelaminan';
        const code = generateRoomCode();
        const room: RoomState = {
          code,
          host: { ws, slot: 1 },
          guest: null,
          p1Char,
          p2Char: p1Char === 'tux_hitam' ? 'tux_putih' : 'tux_hitam',
          stage,
          gameState: 'TITLE_MENU',
          p1: createFighter(1, CHARACTERS[p1Char], false, 0),
          p2: createFighter(2, CHARACTERS.tux_putih, false, 0),
          sparks: [],
          callouts: [],
          nextId: 1,
          roundNumber: 1,
          timerFrames: ROUND_TIME_SECONDS * 60,
          introFrames: 0,
          roundEndFrames: 0,
          hitstopFrames: 0,
          shakeFrames: 0,
          rageFreezeFlash: 0,
          bannerText: null,
          bannerSubtext: null,
          matchWinner: null,
          p1Hold: emptyHold(),
          p2Hold: emptyHold(),
          p1TapQueue: emptyTap(),
          p2TapQueue: emptyTap(),
          pendingSounds: [],
          berserkBannerTimer: 0,
          loopTimer: null,
        };
        rooms.set(code, room);
        clientToRoom.set(ws, { code, slot: 1 });
        ws.send(
          JSON.stringify({
            type: 'room_joined',
            roomCode: code,
            playerSlot: 1,
          })
        );
        sendLobbyUpdate(room);
        return;
      }

      if (type === 'join_room') {
        const code = String(msg.roomCode || '')
          .trim()
          .toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          ws.send(
            JSON.stringify({
              type: 'room_error',
              message: `Room "${code}" tidak ditemukan atau sudah berakhir.`,
            })
          );
          return;
        }
        if (room.guest && room.guest.ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: 'room_error',
              message: `Room "${code}" sudah penuh (2/2 pemain).`,
            })
          );
          return;
        }

        const p2Char: CharacterId =
          msg.p2Char === 'tux_hitam' ||
          msg.p2Char === 'tux_putih' ||
          msg.p2Char === 'keraton_jomok'
            ? msg.p2Char
            : room.p2Char;
        room.p2Char = p2Char;
        room.guest = { ws, slot: 2 };
        clientToRoom.set(ws, { code, slot: 2 });

        ws.send(
          JSON.stringify({
            type: 'room_joined',
            roomCode: code,
            playerSlot: 2,
          })
        );
        sendLobbyUpdate(room);
        return;
      }

      const membership = clientToRoom.get(ws);
      if (!membership) return;
      const room = rooms.get(membership.code);
      if (!room) return;

      if (type === 'lobby_update') {
        if (
          msg.charId === 'tux_hitam' ||
          msg.charId === 'tux_putih' ||
          msg.charId === 'keraton_jomok'
        ) {
          if (membership.slot === 1) room.p1Char = msg.charId;
          else room.p2Char = msg.charId;
        }
        if (
          membership.slot === 1 &&
          (msg.stage === 'pelaminan' ||
            msg.stage === 'ballroom' ||
            msg.stage === 'keraton')
        ) {
          room.stage = msg.stage;
        }
        sendLobbyUpdate(room);
        return;
      }

      if (type === 'start_match') {
        if (!room.host || !room.guest) {
          ws.send(
            JSON.stringify({
              type: 'room_error',
              message: 'Tunggu lawan masuk lewat Kode Room atau Barcode terlebih dahulu.',
            })
          );
          return;
        }
        initRoomRound(room, 1, 0, 0);
        broadcastRoom(room, {
          type: 'match_state',
          snapshot: buildSnapshot(room),
        });
        startRoomLoop(room);
        return;
      }

      if (type === 'rematch') {
        if (!room.host || !room.guest) return;
        initRoomRound(room, 1, 0, 0);
        broadcastRoom(room, {
          type: 'match_state',
          snapshot: buildSnapshot(room),
        });
        startRoomLoop(room);
        return;
      }

      if (type === 'player_input' && msg.input && typeof msg.input === 'object') {
        const inp = msg.input as Partial<PlayerInputState>;
        const hold = membership.slot === 1 ? room.p1Hold : room.p2Hold;
        const tap = membership.slot === 1 ? room.p1TapQueue : room.p2TapQueue;

        hold.left = Boolean(inp.left);
        hold.right = Boolean(inp.right);
        hold.up = Boolean(inp.up);
        hold.down = Boolean(inp.down);
        if (inp.punchPressed) tap.punch = true;
        if (inp.heavyPressed) tap.heavy = true;
        if (inp.kickPressed) tap.kick = true;
        if (inp.ragePressed) tap.rage = true;
        if (inp.berserkPressed) tap.berserk = true;
        return;
      }

      if (type === 'leave_room') {
        cleanupClient(ws);
      }
    });

    ws.on('close', () => {
      cleanupClient(ws);
    });
  });

  function cleanupClient(ws: WebSocket) {
    const info = clientToRoom.get(ws);
    if (!info) return;
    clientToRoom.delete(ws);

    const room = rooms.get(info.code);
    if (!room) return;

    stopRoomLoop(room);

    if (info.slot === 1) {
      room.host = null;
      if (room.guest && room.guest.ws.readyState === WebSocket.OPEN) {
        room.guest.ws.send(
          JSON.stringify({
            type: 'opponent_left',
            message: 'Host keluar dari room.',
          })
        );
      }
      rooms.delete(info.code);
    } else {
      room.guest = null;
      room.gameState = 'TITLE_MENU';
      if (room.host && room.host.ws.readyState === WebSocket.OPEN) {
        room.host.ws.send(
          JSON.stringify({
            type: 'opponent_left',
            message: 'Player 2 keluar dari room.',
          })
        );
        sendLobbyUpdate(room);
      } else {
        rooms.delete(info.code);
      }
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Jomok Advanture server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
