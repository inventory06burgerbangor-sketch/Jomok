import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Pause,
  Gamepad2,
  ArrowLeft,
  Smartphone,
  LogIn,
} from 'lucide-react';
import {
  CHARACTERS,
  SHARED_WEDDING_ARTWORK,
} from './game/characters';
import { CpuController } from './game/cpu';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  createFighter,
  stepFighters,
} from './game/engine';
import { GamepadManager, type GamepadConnectionInfo } from './game/gamepad';
import { renderArena } from './game/renderer';
import { soundEngine } from './game/sound';
import type {
  CharacterId,
  CpuDifficulty,
  FighterState,
  FloatingCallout,
  GameMode,
  GameState,
  HitSpark,
  HudSnapshot,
  OnlineMatchSnapshot,
  PlayerInputState,
  StageId,
} from './game/types';
import { ArenaHud } from './components/ArenaHud';
import { JoystickGuide } from './components/JoystickGuide';
import { GameOverModal, PauseModal } from './components/MatchOverlays';
import { MobileJoystickOverlay } from './components/MobileJoystickOverlay';
import type { OnlineLobbyState } from './components/OnlineRoomPanel';
import { TitleMenu } from './components/TitleMenu';

const ROUND_TIME_SECONDS = 99;
const FRAME_MS = 1000 / 60;

function getRoomParamFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const room = params.get('room');
  return room ? room.trim().toUpperCase() : null;
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [playerName, setPlayerName] = useState('Petarung');
  const [autoRotateMobile, setAutoRotateMobile] = useState(true);
  const [viewportSize, setViewportSize] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>('PVP_LOCAL');
  const [cpuDifficulty, setCpuDifficulty] = useState<CpuDifficulty>('NORMAL');
  const [p1Char, setP1Char] = useState<CharacterId>('tux_hitam');
  const [p2Char, setP2Char] = useState<CharacterId>('tux_putih');
  const [stage, setStage] = useState<StageId>('pelaminan');
  const [muted, setMuted] = useState(false);
  const [showTouchPad, setShowTouchPad] = useState(false);
  const [matchWinner, setMatchWinner] = useState<1 | 2>(1);
  const [gamepadInfo, setGamepadInfo] = useState<GamepadConnectionInfo>({
    p1Connected: false,
    p2Connected: false,
    p1Label: null,
    p2Label: null,
  });

  const [pendingInviteRoom] = useState<string | null>(() => getRoomParamFromUrl());
  const [onlineLobby, setOnlineLobby] = useState<OnlineLobbyState | null>(null);
  const [onlineSlot, setOnlineSlot] = useState<1 | 2 | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    p1Hp: 100,
    p1MaxHp: 100,
    p1Rage: 0,
    p1Berserk: false,
    p1BerserkUsed: false,
    p1Rounds: 0,
    p1Combo: 0,
    p2Hp: 100,
    p2MaxHp: 100,
    p2Rage: 0,
    p2Berserk: false,
    p2BerserkUsed: false,
    p2Rounds: 0,
    p2Combo: 0,
    timerSeconds: ROUND_TIME_SECONDS,
    roundNumber: 1,
    bannerText: null,
    bannerSubtext: null,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const gameStateRef = useRef<GameState>('TITLE_MENU');
  const modeRef = useRef<GameMode>('PVP_LOCAL');
  const cpuDiffRef = useRef<CpuDifficulty>('NORMAL');
  const stageRef = useRef<StageId>('pelaminan');
  const onlineSlotRef = useRef<1 | 2 | null>(null);

  const p1Ref = useRef<FighterState>(
    createFighter(1, CHARACTERS.tux_hitam, false, 0)
  );
  const p2Ref = useRef<FighterState>(
    createFighter(2, CHARACTERS.tux_putih, false, 0)
  );
  const sparksRef = useRef<HitSpark[]>([]);
  const calloutsRef = useRef<FloatingCallout[]>([]);
  const nextIdRef = useRef<number>(1);
  const cpuRef = useRef<CpuController>(new CpuController());
  const gamepadRef = useRef<GamepadManager>(new GamepadManager());

  const roundRef = useRef<number>(1);
  const timerFramesRef = useRef<number>(ROUND_TIME_SECONDS * 60);
  const introFramesRef = useRef<number>(0);
  const roundEndFramesRef = useRef<number>(0);
  const hitstopRef = useRef<number>(0);
  const shakeRef = useRef<number>(0);
  const rageFlashRef = useRef<number>(0);
  const berserkBannerFramesRef = useRef<number>(0);
  const bannerRef = useRef<{ text: string | null; sub: string | null }>({
    text: null,
    sub: null,
  });
  const lastHudRef = useRef<HudSnapshot>({
    p1Hp: 100,
    p1MaxHp: 100,
    p1Rage: 0,
    p1Berserk: false,
    p1BerserkUsed: false,
    p1Rounds: 0,
    p1Combo: 0,
    p2Hp: 100,
    p2MaxHp: 100,
    p2Rage: 0,
    p2Berserk: false,
    p2BerserkUsed: false,
    p2Rounds: 0,
    p2Combo: 0,
    timerSeconds: ROUND_TIME_SECONDS,
    roundNumber: 1,
    bannerText: null,
    bannerSubtext: null,
  });

  const keysDownRef = useRef<Set<string>>(new Set());
  const attackQueueRef = useRef({
    p1Punch: false,
    p1Heavy: false,
    p1Kick: false,
    p1Rage: false,
    p1Berserk: false,
    p2Punch: false,
    p2Heavy: false,
    p2Kick: false,
    p2Rage: false,
    p2Berserk: false,
  });

  const virtualHoldRef = useRef({
    p1Left: false,
    p1Right: false,
    p1Up: false,
    p1Down: false,
  });

  useEffect(() => {
    const onResize = () => {
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  const isCoarsePointer =
    typeof window !== 'undefined' &&
    window.matchMedia('(pointer: coarse)').matches;

  const isMobileDevice =
    Math.min(viewportSize.w, viewportSize.h) < 620 ||
    (isCoarsePointer && viewportSize.w < 1024);

  const isMobilePortrait =
    loggedIn &&
    autoRotateMobile &&
    viewportSize.w < 820 &&
    viewportSize.h > viewportSize.w;

  const isMobileCombatFullscreen =
    isMobileDevice && gameState !== 'TITLE_MENU';

  const tryLockLandscape = useCallback(async () => {
    try {
      const isPhone =
        Math.min(window.innerWidth, window.innerHeight) < 620 ||
        window.matchMedia('(pointer: coarse)').matches;
      if (!isPhone) return;

      const docEl = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (!document.fullscreenElement) {
        if (docEl.requestFullscreen) {
          await docEl.requestFullscreen().catch(() => {});
        } else if (docEl.webkitRequestFullscreen) {
          await docEl.webkitRequestFullscreen().catch(() => {});
        }
      }
      const orient = screen.orientation as ScreenOrientation & {
        lock?: (o: string) => Promise<void>;
      };
      if (orient && typeof orient.lock === 'function') {
        await orient.lock('landscape').catch(() => {});
      }
    } catch {
      // CSS auto-horizontal wrapper handles browsers that block orientation lock
    }
  }, []);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  useEffect(() => {
    cpuDiffRef.current = cpuDifficulty;
  }, [cpuDifficulty]);
  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);
  useEffect(() => {
    onlineSlotRef.current = onlineSlot;
  }, [onlineSlot]);

  useEffect(() => {
    const refreshPads = () => {
      const info = gamepadRef.current.getConnectionInfo();
      setGamepadInfo((prev) => {
        if (
          prev.p1Connected === info.p1Connected &&
          prev.p2Connected === info.p2Connected
        ) {
          return prev;
        }
        return info;
      });
    };
    refreshPads();
    window.addEventListener('gamepadconnected', refreshPads);
    window.addEventListener('gamepaddisconnected', refreshPads);
    const interval = window.setInterval(refreshPads, 1500);
    return () => {
      window.removeEventListener('gamepadconnected', refreshPads);
      window.removeEventListener('gamepaddisconnected', refreshPads);
      window.clearInterval(interval);
    };
  }, []);

  const syncHudSnapshot = useCallback(() => {
    const p1 = p1Ref.current;
    const p2 = p2Ref.current;
    const next: HudSnapshot = {
      p1Hp: p1.hp,
      p1MaxHp: p1.maxHp,
      p1Rage: Math.floor(p1.rage),
      p1Berserk: p1.berserkFrames > 0,
      p1BerserkUsed: p1.hasUsedBerserk,
      p1Rounds: p1.roundsWon,
      p1Combo: p1.comboCount,
      p2Hp: p2.hp,
      p2MaxHp: p2.maxHp,
      p2Rage: Math.floor(p2.rage),
      p2Berserk: p2.berserkFrames > 0,
      p2BerserkUsed: p2.hasUsedBerserk,
      p2Rounds: p2.roundsWon,
      p2Combo: p2.comboCount,
      timerSeconds: Math.max(0, Math.ceil(timerFramesRef.current / 60)),
      roundNumber: roundRef.current,
      bannerText: bannerRef.current.text,
      bannerSubtext: bannerRef.current.sub,
    };

    const prev = lastHudRef.current;
    if (
      prev.p1Hp === next.p1Hp &&
      prev.p1MaxHp === next.p1MaxHp &&
      prev.p1Rage === next.p1Rage &&
      prev.p1Berserk === next.p1Berserk &&
      prev.p1BerserkUsed === next.p1BerserkUsed &&
      prev.p1Rounds === next.p1Rounds &&
      prev.p1Combo === next.p1Combo &&
      prev.p2Hp === next.p2Hp &&
      prev.p2MaxHp === next.p2MaxHp &&
      prev.p2Rage === next.p2Rage &&
      prev.p2Berserk === next.p2Berserk &&
      prev.p2BerserkUsed === next.p2BerserkUsed &&
      prev.p2Rounds === next.p2Rounds &&
      prev.p2Combo === next.p2Combo &&
      prev.timerSeconds === next.timerSeconds &&
      prev.roundNumber === next.roundNumber &&
      prev.bannerText === next.bannerText &&
      prev.bannerSubtext === next.bannerSubtext
    ) {
      return;
    }

    lastHudRef.current = next;
    setHud(next);
  }, []);

  const ensureSocket = useCallback(
    (onOpenSend: (ws: WebSocket) => void) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        onOpenSend(wsRef.current);
        return;
      }
      if (wsRef.current) {
        wsRef.current.close();
      }

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setOnlineError(null);
        onOpenSend(ws);
      };

      ws.onerror = () => {
        setOnlineError('Koneksi ke server multiplayer gagal. Coba lagi.');
      };

      ws.onclose = () => {
        wsRef.current = null;
      };

      ws.onmessage = (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data));
        } catch {
          return;
        }

        if (msg.type === 'room_joined') {
          setOnlineSlot((msg.playerSlot as 1 | 2) || 1);
          setOnlineError(null);
        } else if (msg.type === 'room_lobby') {
          const lobby = msg.lobby as OnlineLobbyState;
          setOnlineLobby(lobby);
          setP1Char(lobby.p1Char);
          setP2Char(lobby.p2Char);
          setStage(lobby.stage);
        } else if (msg.type === 'room_error') {
          setOnlineError(String(msg.message || 'Gagal memproses room.'));
        } else if (msg.type === 'opponent_left') {
          setOnlineError(String(msg.message || 'Lawan meninggalkan room.'));
          setGameState('TITLE_MENU');
          gameStateRef.current = 'TITLE_MENU';
          if (onlineSlotRef.current === 2) {
            setOnlineLobby(null);
            setOnlineSlot(null);
          }
        } else if (msg.type === 'match_state') {
          const snap = msg.snapshot as OnlineMatchSnapshot;
          setP1Char(snap.p1Char);
          setP2Char(snap.p2Char);
          setStage(snap.stage);
          stageRef.current = snap.stage;

          p1Ref.current = {
            ...p1Ref.current,
            playerIndex: 1,
            config: CHARACTERS[snap.p1.charId],
            isMirrorAlt: snap.p1.isMirrorAlt,
            x: snap.p1.x,
            y: snap.p1.y,
            facing: snap.p1.facing,
            hp: snap.p1.hp,
            maxHp: snap.p1.maxHp,
            rage: snap.p1.rage,
            berserkFrames: snap.p1.berserkFrames,
            hasUsedBerserk: snap.p1.hasUsedBerserk,
            action: snap.p1.action,
            actionFrame: snap.p1.actionFrame,
            comboCount: snap.p1.comboCount,
            roundsWon: snap.p1.roundsWon,
            grounded: snap.p1.grounded,
            crouching: snap.p1.crouching,
          };
          p2Ref.current = {
            ...p2Ref.current,
            playerIndex: 2,
            config: CHARACTERS[snap.p2.charId],
            isMirrorAlt: snap.p2.isMirrorAlt,
            x: snap.p2.x,
            y: snap.p2.y,
            facing: snap.p2.facing,
            hp: snap.p2.hp,
            maxHp: snap.p2.maxHp,
            rage: snap.p2.rage,
            berserkFrames: snap.p2.berserkFrames,
            hasUsedBerserk: snap.p2.hasUsedBerserk,
            action: snap.p2.action,
            actionFrame: snap.p2.actionFrame,
            comboCount: snap.p2.comboCount,
            roundsWon: snap.p2.roundsWon,
            grounded: snap.p2.grounded,
            crouching: snap.p2.crouching,
          };
          sparksRef.current = snap.sparks;
          calloutsRef.current = snap.callouts;
          roundRef.current = snap.roundNumber;
          timerFramesRef.current = snap.timerSeconds * 60;
          bannerRef.current = {
            text: snap.bannerText,
            sub: snap.bannerSubtext,
          };
          rageFlashRef.current = snap.rageFreezeFlash;
          if (snap.shakeFrames > 0) {
            shakeRef.current = snap.shakeFrames;
          }
          if (snap.matchWinner) {
            setMatchWinner(snap.matchWinner);
          }
          if (snap.sounds.length > 0) {
            soundEngine.playEvents(snap.sounds);
          }

          if (gameStateRef.current !== snap.gameState) {
            gameStateRef.current = snap.gameState;
            setGameState(snap.gameState);
          }
          syncHudSnapshot();
        }
      };
    },
    [syncHudSnapshot]
  );

  const handleCreateRoom = useCallback(() => {
    soundEngine.playMenuClick();
    setOnlineError(null);
    ensureSocket((ws) => {
      ws.send(
        JSON.stringify({
          type: 'create_room',
          p1Char,
          stage,
        })
      );
    });
  }, [ensureSocket, p1Char, stage]);

  const handleJoinRoom = useCallback(
    (code: string) => {
      soundEngine.playMenuClick();
      setOnlineError(null);
      ensureSocket((ws) => {
        ws.send(
          JSON.stringify({
            type: 'join_room',
            roomCode: code,
            p2Char,
          })
        );
      });
    },
    [ensureSocket, p2Char]
  );

  const handleLeaveRoom = useCallback(() => {
    soundEngine.playMenuClick();
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'leave_room' }));
      wsRef.current.close();
    }
    wsRef.current = null;
    setOnlineLobby(null);
    setOnlineSlot(null);
    setOnlineError(null);
  }, []);

  const handleOnlineSelectChar = (charId: CharacterId) => {
    soundEngine.playMenuClick();
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'lobby_update', charId }));
    }
  };

  const handleOnlineSelectStage = (stageId: StageId) => {
    soundEngine.playMenuClick();
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ type: 'lobby_update', stage: stageId })
      );
    }
  };

  const handleStartOnlineMatch = () => {
    soundEngine.playMenuClick();
    tryLockLandscape();
    if (isMobileDevice) {
      setShowTouchPad(true);
    }
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'start_match' }));
    }
  };

  const handleLogin = () => {
    soundEngine.playMenuClick();
    setLoggedIn(true);
    if (isMobileDevice) {
      setShowTouchPad(true);
    }
    tryLockLandscape();
    if (pendingInviteRoom) {
      setMode('ONLINE_ROOM');
      handleJoinRoom(pendingInviteRoom);
    }
  };

  const initRound = useCallback(
    (roundNum: number, p1Wins: number, p2Wins: number) => {
      const c1 = CHARACTERS[p1Char];
      const c2 = CHARACTERS[p2Char];
      p1Ref.current = createFighter(1, c1, false, p1Wins);
      p2Ref.current = createFighter(2, c2, p1Char === p2Char, p2Wins);
      sparksRef.current = [];
      calloutsRef.current = [];
      roundRef.current = roundNum;
      timerFramesRef.current = ROUND_TIME_SECONDS * 60;
      hitstopRef.current = 0;
      shakeRef.current = 0;
      rageFlashRef.current = 0;
      berserkBannerFramesRef.current = 0;
      introFramesRef.current = 78;
      bannerRef.current = {
        text: `ROUND ${roundNum}`,
        sub: 'GET READY',
      };
      gameStateRef.current = 'VERSUS_INTRO';
      setGameState('VERSUS_INTRO');
      soundEngine.playRoundStart();
      syncHudSnapshot();
    },
    [p1Char, p2Char, syncHudSnapshot]
  );

  const startNewMatch = useCallback(() => {
    soundEngine.playMenuClick();
    tryLockLandscape();
    if (isMobileDevice) {
      setShowTouchPad(true);
    }
    if (modeRef.current === 'ONLINE_ROOM') {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'rematch' }));
      }
      return;
    }
    initRound(1, 0, 0);
  }, [initRound, isMobileDevice, tryLockLandscape]);

  const toggleMute = () => {
    const next = !muted;
    soundEngine.muted = next;
    setMuted(next);
  };

  const togglePause = useCallback(() => {
    if (modeRef.current === 'ONLINE_ROOM') return;
    if (gameStateRef.current === 'PLAYING') {
      gameStateRef.current = 'PAUSED';
      setGameState('PAUSED');
      soundEngine.playMenuClick();
    } else if (gameStateRef.current === 'PAUSED') {
      gameStateRef.current = 'PLAYING';
      setGameState('PLAYING');
      soundEngine.playMenuClick();
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        if (loggedIn && gameStateRef.current !== 'TITLE_MENU') {
          e.preventDefault();
        }
      }

      if (code === 'Escape') {
        if (
          gameStateRef.current === 'PLAYING' ||
          gameStateRef.current === 'PAUSED'
        ) {
          togglePause();
        }
        return;
      }

      if (e.repeat) return;
      keysDownRef.current.add(code);

      if (gameStateRef.current !== 'PLAYING') return;

      if (code === 'KeyF') attackQueueRef.current.p1Punch = true;
      if (code === 'KeyG') attackQueueRef.current.p1Heavy = true;
      if (code === 'KeyH') attackQueueRef.current.p1Kick = true;
      if (code === 'KeyR') attackQueueRef.current.p1Rage = true;
      if (code === 'KeyT') attackQueueRef.current.p1Berserk = true;

      if (
        modeRef.current === 'PVP_LOCAL' ||
        modeRef.current === 'ONLINE_ROOM'
      ) {
        if (code === 'KeyJ' || code === 'Numpad1')
          attackQueueRef.current.p2Punch = true;
        if (code === 'KeyK' || code === 'Numpad2')
          attackQueueRef.current.p2Heavy = true;
        if (code === 'KeyL' || code === 'Numpad3')
          attackQueueRef.current.p2Kick = true;
        if (code === 'KeyU' || code === 'Numpad4')
          attackQueueRef.current.p2Rage = true;
        if (code === 'KeyO' || code === 'Numpad5')
          attackQueueRef.current.p2Berserk = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysDownRef.current.delete(e.code);
    };

    const handleBlur = () => {
      keysDownRef.current.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [loggedIn, togglePause]);

  // 60fps Fixed-Timestep Loop
  useEffect(() => {
    if (!loggedIn || gameState === 'TITLE_MENU') return;

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let hudTickCounter = 0;
    let lastSentHold = '';

    const tick = (now: number) => {
      const dt = Math.min(50, now - lastTime);
      lastTime = now;

      const pad1Poll = gamepadRef.current.pollPlayerInput(0);
      const pad2Poll = gamepadRef.current.pollPlayerInput(1);
      if (pad1Poll.pausePressed || pad2Poll.pausePressed) {
        togglePause();
      }

      if (modeRef.current === 'ONLINE_ROOM') {
        if (
          gameStateRef.current === 'PLAYING' &&
          wsRef.current &&
          wsRef.current.readyState === WebSocket.OPEN
        ) {
          const keys = keysDownRef.current;
          const q = attackQueueRef.current;
          const vh = virtualHoldRef.current;

          const input: PlayerInputState = {
            left:
              keys.has('KeyA') ||
              keys.has('ArrowLeft') ||
              vh.p1Left ||
              pad1Poll.input.left,
            right:
              keys.has('KeyD') ||
              keys.has('ArrowRight') ||
              vh.p1Right ||
              pad1Poll.input.right,
            up:
              keys.has('KeyW') ||
              keys.has('ArrowUp') ||
              vh.p1Up ||
              pad1Poll.input.up,
            down:
              keys.has('KeyS') ||
              keys.has('ArrowDown') ||
              vh.p1Down ||
              pad1Poll.input.down,
            punchPressed:
              q.p1Punch || q.p2Punch || pad1Poll.input.punchPressed,
            heavyPressed:
              q.p1Heavy || q.p2Heavy || pad1Poll.input.heavyPressed,
            kickPressed: q.p1Kick || q.p2Kick || pad1Poll.input.kickPressed,
            ragePressed: q.p1Rage || q.p2Rage || pad1Poll.input.ragePressed,
            berserkPressed:
              q.p1Berserk || q.p2Berserk || pad1Poll.input.berserkPressed,
          };

          q.p1Punch = false;
          q.p1Heavy = false;
          q.p1Kick = false;
          q.p1Rage = false;
          q.p1Berserk = false;
          q.p2Punch = false;
          q.p2Heavy = false;
          q.p2Kick = false;
          q.p2Rage = false;
          q.p2Berserk = false;

          const holdKey = `${input.left}${input.right}${input.up}${input.down}`;
          const hasTap =
            input.punchPressed ||
            input.heavyPressed ||
            input.kickPressed ||
            input.ragePressed ||
            input.berserkPressed;

          if (holdKey !== lastSentHold || hasTap) {
            lastSentHold = holdKey;
            wsRef.current.send(JSON.stringify({ type: 'player_input', input }));
          }
        }
        if (shakeRef.current > 0) {
          shakeRef.current = Math.max(0, shakeRef.current - 0.65);
        }
      } else {
        if (gameStateRef.current !== 'PAUSED') {
          accumulator += dt;
        }

        while (accumulator >= FRAME_MS) {
          accumulator -= FRAME_MS;
          stepOfflineFrame(pad1Poll.input, pad2Poll.input);
        }

        hudTickCounter += 1;
        if (hudTickCounter >= 3) {
          hudTickCounter = 0;
          syncHudSnapshot();
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d', { alpha: false });
        if (ctx) {
          const shakeMag = shakeRef.current;
          const sx = shakeMag > 0 ? (Math.random() * 2 - 1) * shakeMag : 0;
          const sy = shakeMag > 0 ? (Math.random() * 2 - 1) * shakeMag * 0.7 : 0;
          renderArena({
            ctx,
            stage: stageRef.current,
            p1: p1Ref.current,
            p2: p2Ref.current,
            sparks: sparksRef.current,
            callouts: calloutsRef.current,
            shakeX: sx,
            shakeY: sy,
            rageFreezeFlash: rageFlashRef.current,
            timeMs: now,
          });
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const stepOfflineFrame = (pad1: PlayerInputState, pad2: PlayerInputState) => {
      sparksRef.current = sparksRef.current
        .map((s) => ({ ...s, age: s.age + 1 }))
        .filter((s) => s.age < s.maxAge);
      calloutsRef.current = calloutsRef.current
        .map((c) => ({ ...c, age: c.age + 1 }))
        .filter((c) => c.age < c.maxAge);

      if (shakeRef.current > 0) {
        shakeRef.current = Math.max(0, shakeRef.current - 0.65);
      }
      if (rageFlashRef.current > 0) {
        rageFlashRef.current = Math.max(0, rageFlashRef.current - 0.045);
      }

      const state = gameStateRef.current;

      if (state === 'VERSUS_INTRO') {
        introFramesRef.current -= 1;
        if (introFramesRef.current === 26) {
          bannerRef.current = { text: 'FIGHT!', sub: null };
        }
        if (introFramesRef.current <= 0) {
          bannerRef.current = { text: null, sub: null };
          gameStateRef.current = 'PLAYING';
          setGameState('PLAYING');
          syncHudSnapshot();
        }
        return;
      }

      if (state === 'ROUND_END') {
        roundEndFramesRef.current -= 1;
        if (roundEndFramesRef.current <= 0) {
          const p1 = p1Ref.current;
          const p2 = p2Ref.current;
          if (p1.roundsWon >= 2 || p2.roundsWon >= 2) {
            const winIdx: 1 | 2 = p1.roundsWon >= 2 ? 1 : 2;
            setMatchWinner(winIdx);
            bannerRef.current = { text: null, sub: null };
            gameStateRef.current = 'GAME_OVER';
            setGameState('GAME_OVER');
            soundEngine.playVictory();
            syncHudSnapshot();
          } else {
            initRound(roundRef.current + 1, p1.roundsWon, p2.roundsWon);
          }
        }
        return;
      }

      if (state !== 'PLAYING') return;

      if (hitstopRef.current > 0) {
        hitstopRef.current -= 1;
        return;
      }

      if (berserkBannerFramesRef.current > 0) {
        berserkBannerFramesRef.current -= 1;
        if (
          berserkBannerFramesRef.current === 0 &&
          bannerRef.current.text === 'SAYA AKAN LAWAN !'
        ) {
          bannerRef.current = { text: null, sub: null };
        }
      }

      timerFramesRef.current = Math.max(0, timerFramesRef.current - 1);

      const keys = keysDownRef.current;
      const q = attackQueueRef.current;
      const vh = virtualHoldRef.current;

      const p1Input: PlayerInputState = {
        left: keys.has('KeyA') || vh.p1Left || pad1.left,
        right: keys.has('KeyD') || vh.p1Right || pad1.right,
        up: keys.has('KeyW') || vh.p1Up || pad1.up,
        down: keys.has('KeyS') || vh.p1Down || pad1.down,
        punchPressed: q.p1Punch || pad1.punchPressed,
        heavyPressed: q.p1Heavy || pad1.heavyPressed,
        kickPressed: q.p1Kick || pad1.kickPressed,
        ragePressed: q.p1Rage || pad1.ragePressed,
        berserkPressed: q.p1Berserk || pad1.berserkPressed,
      };

      let p2Input: PlayerInputState;
      if (modeRef.current === 'VS_CPU') {
        p2Input = cpuRef.current.computeInput(
          p2Ref.current,
          p1Ref.current,
          cpuDiffRef.current
        );
      } else {
        p2Input = {
          left: keys.has('ArrowLeft') || pad2.left,
          right: keys.has('ArrowRight') || pad2.right,
          up: keys.has('ArrowUp') || pad2.up,
          down: keys.has('ArrowDown') || pad2.down,
          punchPressed: q.p2Punch || pad2.punchPressed,
          heavyPressed: q.p2Heavy || pad2.heavyPressed,
          kickPressed: q.p2Kick || pad2.kickPressed,
          ragePressed: q.p2Rage || pad2.ragePressed,
          berserkPressed: q.p2Berserk || pad2.berserkPressed,
        };
      }

      q.p1Punch = false;
      q.p1Heavy = false;
      q.p1Kick = false;
      q.p1Rage = false;
      q.p1Berserk = false;
      q.p2Punch = false;
      q.p2Heavy = false;
      q.p2Kick = false;
      q.p2Rage = false;
      q.p2Berserk = false;

      const result = stepFighters(
        p1Ref.current,
        p2Ref.current,
        p1Input,
        p2Input,
        sparksRef.current,
        calloutsRef.current,
        nextIdRef
      );

      if (result.hitstopFrames > 0) hitstopRef.current = result.hitstopFrames;
      if (result.shakeFrames > 0) shakeRef.current = result.shakeFrames;
      if (result.rageFreezeFlash > 0) rageFlashRef.current = 1;
      if (result.sounds.length > 0) soundEngine.playEvents(result.sounds);
      if (result.berserkBannerText) {
        bannerRef.current = {
          text: result.berserkBannerText,
          sub: result.berserkSubtext ?? 'MENGAMUK AKTIF!',
        };
        berserkBannerFramesRef.current = 55;
        syncHudSnapshot();
      }

      if (result.koTriggered && result.winnerPlayerIndex) {
        const winIdx = result.winnerPlayerIndex;
        const winner = winIdx === 1 ? p1Ref.current : p2Ref.current;
        winner.roundsWon += 1;
        const isPerfect = winner.hp === winner.maxHp;
        bannerRef.current = {
          text: isPerfect ? 'PERFECT!' : 'K.O.!',
          sub: `${winner.config.name.toUpperCase()} TAKES ROUND ${roundRef.current}`,
        };
        soundEngine.playKO();
        roundEndFramesRef.current = 110;
        gameStateRef.current = 'ROUND_END';
        setGameState('ROUND_END');
        syncHudSnapshot();
      } else if (timerFramesRef.current === 0) {
        const p1 = p1Ref.current;
        const p2 = p2Ref.current;
        const winIdx: 1 | 2 = p1.hp >= p2.hp ? 1 : 2;
        const winner = winIdx === 1 ? p1 : p2;
        winner.roundsWon += 1;
        winner.action = 'VICTORY';
        bannerRef.current = {
          text: 'TIME OVER',
          sub: `${winner.config.name.toUpperCase()} WINS BY HP`,
        };
        soundEngine.playKO();
        roundEndFramesRef.current = 110;
        gameStateRef.current = 'ROUND_END';
        setGameState('ROUND_END');
        syncHudSnapshot();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [gameState, initRound, loggedIn, syncHudSnapshot, togglePause]);

  const p1Config = CHARACTERS[p1Char];
  const p2Config = CHARACTERS[p2Char];

  // --- Initial Login Screen ---
  if (!loggedIn) {
    return (
      <div className="min-h-screen bg-[#0d1016] text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-4xl bg-[#151a23] border border-white/10 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2 items-stretch shadow-2xl">
          <div className="bg-slate-900 min-h-[240px]">
            <img
              src={SHARED_WEDDING_ARTWORK}
              alt="Ilustrasi karakter Mas Tux Hitam dan Mas Tux Putih"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </div>

          <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-400 mb-1">
                Arena Duel PvP · Lokal &amp; Online
              </p>
              <h1 className="font-display text-5xl font-extrabold text-white uppercase leading-none">
                Jomok Advanture
              </h1>
              <p className="text-sm text-slate-400 mt-3">
                Masuk untuk bertarung melawan teman satu layar, CPU, atau lewat Barcode Undangan &amp; Kode Room. Di HP, layar otomatis horizontal full-screen lengkap dengan Joystick di layar.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleLogin();
              }}
              className="flex flex-col gap-4"
            >
              {pendingInviteRoom && (
                <div className="px-3.5 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-400/40 text-xs text-emerald-300 font-medium">
                  Undangan Room <strong className="font-mono text-white">{pendingInviteRoom}</strong> terdeteksi! Klik masuk untuk langsung gabung.
                </div>
              )}

              <div>
                <label
                  htmlFor="player-name"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Nama Petarung
                </label>
                <input
                  id="player-name"
                  type="text"
                  maxLength={20}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Masukkan namamu"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d1016] border border-white/15 focus:border-amber-400 focus:outline-none text-sm text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-2xl font-extrabold uppercase tracking-wide flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-5 h-5" />
                <span>
                  {pendingInviteRoom
                    ? `Masuk & Gabung ${pendingInviteRoom}`
                    : 'Masuk ke Arena'}
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Auto-rotate container 90deg clockwise on mobile portrait so phone is ALWAYS horizontal
  const wrapperClass = isMobilePortrait
    ? 'fixed top-0 left-[100dvw] w-[100dvh] h-[100dvw] rotate-90 origin-top-left overflow-y-auto bg-[#0d1016] text-slate-100 flex flex-col'
    : isMobileCombatFullscreen
    ? 'fixed inset-0 w-full h-[100dvh] overflow-hidden bg-[#0b0e14] text-slate-100 flex flex-col'
    : 'min-h-screen bg-[#0d1016] text-slate-100 flex flex-col';

  const myActiveRage =
    mode === 'ONLINE_ROOM'
      ? onlineSlot === 2
        ? hud.p2Rage
        : hud.p1Rage
      : hud.p1Rage;

  const myActiveBerserk =
    mode === 'ONLINE_ROOM'
      ? onlineSlot === 2
        ? hud.p2Berserk
        : hud.p1Berserk
      : hud.p1Berserk;

  const myActiveBerserkUsed =
    mode === 'ONLINE_ROOM'
      ? onlineSlot === 2
        ? hud.p2BerserkUsed
        : hud.p1BerserkUsed
      : hud.p1BerserkUsed;

  const showOverlayJoystick = isMobileDevice || showTouchPad;

  return (
    <div className={wrapperClass}>
      {/* Hide top header completely during Mobile Combat so battle is 100% Full-Screen */}
      {!isMobileCombatFullscreen && (
        <header className="border-b border-white/10 bg-[#10141c] shrink-0">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
            <span className="font-display text-2xl font-extrabold tracking-wide text-white uppercase whitespace-nowrap shrink-0">
              Jomok Advanture
            </span>

            <div className="hidden md:flex items-center gap-4 text-xs text-slate-400">
              <span>{playerName}</span>
              <span aria-hidden="true">·</span>
              <span>
                {mode === 'ONLINE_ROOM' && onlineLobby
                  ? `Room ${onlineLobby.roomCode} (P${onlineSlot})`
                  : `${p1Config.name} vs ${p2Config.name}`}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isMobileDevice && (
                <button
                  type="button"
                  onClick={() => setAutoRotateMobile((v) => !v)}
                  className="px-2.5 py-1.5 rounded-lg border border-white/15 bg-slate-900 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>{autoRotateMobile ? 'Auto-Horiz' : 'Portrait'}</span>
                </button>
              )}

              {gameState !== 'TITLE_MENU' && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowTouchPad((v) => !v)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      showTouchPad
                        ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                        : 'border-white/15 bg-slate-900 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                    <span>Joystick Layar</span>
                  </button>
                  {mode !== 'ONLINE_ROOM' && (
                    <button
                      type="button"
                      onClick={togglePause}
                      className="px-3 py-1.5 rounded-lg border border-white/15 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      <span>{gameState === 'PAUSED' ? 'Resume' : 'Pause'}</span>
                    </button>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="px-3 py-1.5 rounded-lg border border-white/15 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-red-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span>{muted ? 'Muted' : 'Sound'}</span>
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main
        className={`flex-1 flex flex-col ${
          isMobileCombatFullscreen ? 'h-full overflow-hidden' : 'justify-center'
        }`}
      >
        {gameState === 'TITLE_MENU' ? (
          <TitleMenu
            playerName={playerName || 'Petarung'}
            mode={mode}
            onModeChange={(m) => {
              soundEngine.playMenuClick();
              setMode(m);
            }}
            cpuDifficulty={cpuDifficulty}
            onCpuDifficultyChange={(d) => {
              soundEngine.playMenuClick();
              setCpuDifficulty(d);
            }}
            p1Char={p1Char}
            p2Char={p2Char}
            onSelectP1={(id) => {
              soundEngine.playMenuClick();
              setP1Char(id);
            }}
            onSelectP2={(id) => {
              soundEngine.playMenuClick();
              setP2Char(id);
            }}
            stage={stage}
            onSelectStage={(s) => {
              soundEngine.playMenuClick();
              setStage(s);
            }}
            gamepadInfo={gamepadInfo}
            onStartGame={startNewMatch}
            onlineLobby={onlineLobby}
            onlineSlot={onlineSlot}
            onlineError={onlineError}
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
            onOnlineSelectChar={handleOnlineSelectChar}
            onOnlineSelectStage={handleOnlineSelectStage}
            onStartOnlineMatch={handleStartOnlineMatch}
            onLeaveRoom={handleLeaveRoom}
          />
        ) : (
          <div
            className={
              isMobileCombatFullscreen
                ? 'relative w-full h-full flex-1 bg-[#0b0e14] overflow-hidden'
                : 'w-full max-w-6xl mx-auto px-3 sm:px-6 py-3 flex flex-col gap-3'
            }
          >
            {/* Arena Frame */}
            <div
              className={
                isMobileCombatFullscreen
                  ? 'relative w-full h-full bg-[#0b0e14] overflow-hidden'
                  : 'relative w-full aspect-[1024/540] bg-[#0b0e14] border border-white/15 rounded-xl overflow-hidden shadow-2xl'
              }
            >
              <canvas
                ref={canvasRef}
                width={ARENA_WIDTH}
                height={ARENA_HEIGHT}
                className={
                  isMobileCombatFullscreen
                    ? 'w-full h-full object-contain block'
                    : 'w-full h-full block'
                }
              />

              {/* Top Fighting HUD */}
              <ArenaHud
                p1Config={p1Config}
                p2Config={p2Config}
                mode={mode}
                hud={hud}
              />

              {/* Compact Floating Pause / Sound / Exit pills inside Fullscreen Mobile Arena */}
              {isMobileCombatFullscreen && (
                <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
                  {mode !== 'ONLINE_ROOM' ? (
                    <button
                      type="button"
                      onClick={togglePause}
                      className="px-2.5 py-1 rounded-md bg-slate-950/75 border border-white/20 text-[11px] font-semibold text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Pause className="w-3 h-3" />
                      <span>Menu</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        handleLeaveRoom();
                        setGameState('TITLE_MENU');
                      }}
                      className="px-2.5 py-1 rounded-md bg-slate-950/75 border border-white/20 text-[11px] font-semibold text-white flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-3 h-3" />
                      <span>Keluar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                    className="px-2 py-1 rounded-md bg-slate-950/75 border border-white/20 text-white cursor-pointer"
                  >
                    {muted ? (
                      <VolumeX className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                    )}
                  </button>
                </div>
              )}

              {/* Center Round / KO Callout Banner */}
              {hud.bannerText && (
                <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center text-center px-4">
                  <div className="bg-slate-950/75 border-y-2 border-amber-400 px-10 py-3">
                    <div className="font-display text-5xl sm:text-7xl font-extrabold italic tracking-wider text-white uppercase leading-none">
                      {hud.bannerText}
                    </div>
                    {hud.bannerSubtext && (
                      <div className="font-display text-lg sm:text-2xl font-bold tracking-widest text-amber-400 uppercase mt-1">
                        {hud.bannerSubtext}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Mobile / On-Screen Joystick Overlay directly inside Arena */}
              {showOverlayJoystick &&
                gameState !== 'PAUSED' &&
                gameState !== 'GAME_OVER' && (
                  <MobileJoystickOverlay
                    rotated90={isMobilePortrait}
                    rage={myActiveRage}
                    isBerserk={myActiveBerserk}
                    berserkUsed={myActiveBerserkUsed}
                    onDirectionChange={(dir) => {
                      virtualHoldRef.current.p1Left = dir.left;
                      virtualHoldRef.current.p1Right = dir.right;
                      virtualHoldRef.current.p1Up = dir.up;
                      virtualHoldRef.current.p1Down = dir.down;
                    }}
                    onPunch={() => (attackQueueRef.current.p1Punch = true)}
                    onHeavy={() => (attackQueueRef.current.p1Heavy = true)}
                    onKick={() => (attackQueueRef.current.p1Kick = true)}
                    onRage={() => (attackQueueRef.current.p1Rage = true)}
                    onBerserk={() => (attackQueueRef.current.p1Berserk = true)}
                  />
                )}

              {/* Pause Overlay */}
              {gameState === 'PAUSED' && (
                <PauseModal
                  p1Config={p1Config}
                  p2Config={p2Config}
                  mode={mode}
                  onResume={togglePause}
                  onRestart={startNewMatch}
                  onExitMenu={() => {
                    soundEngine.playMenuClick();
                    setGameState('TITLE_MENU');
                  }}
                />
              )}

              {/* Game Over Overlay */}
              {gameState === 'GAME_OVER' && (
                <GameOverModal
                  winnerPlayer={matchWinner}
                  winnerConfig={matchWinner === 1 ? p1Config : p2Config}
                  mode={mode}
                  p1Rounds={hud.p1Rounds}
                  p2Rounds={hud.p2Rounds}
                  onPlayAgain={startNewMatch}
                  onExitMenu={() => {
                    soundEngine.playMenuClick();
                    if (mode === 'ONLINE_ROOM') {
                      handleLeaveRoom();
                    }
                    setGameState('TITLE_MENU');
                  }}
                />
              )}
            </div>

            {/* Desktop ONLY: Joystick Guide & Back Action below Arena (hidden completely on Mobile!) */}
            {!isMobileCombatFullscreen && (
              <>
                <JoystickGuide mode={mode} gamepadInfo={gamepadInfo} compact />
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400 px-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playMenuClick();
                      if (mode === 'ONLINE_ROOM') handleLeaveRoom();
                      setGameState('TITLE_MENU');
                    }}
                    className="text-slate-300 hover:text-white font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Ganti Karakter &amp; Arena</span>
                  </button>
                  <span className="text-slate-500">
                    {mode === 'ONLINE_ROOM'
                      ? `Terhubung ke Room ${onlineLobby?.roomCode ?? ''} sebagai Player ${onlineSlot ?? 1}`
                      : 'Tekan ESC untuk Pause & Daftar Jurus'}
                  </span>
                </div>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
