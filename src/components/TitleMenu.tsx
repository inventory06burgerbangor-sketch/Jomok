import type { GamepadConnectionInfo } from '../game/gamepad';
import type {
  CharacterId,
  CpuDifficulty,
  GameMode,
  StageId,
} from '../game/types';
import { CHARACTER_LIST, CHARACTERS, STAGES } from '../game/characters';
import { FighterPortrait } from './FighterPortrait';
import { JoystickGuide } from './JoystickGuide';
import { OnlineRoomPanel, type OnlineLobbyState } from './OnlineRoomPanel';
import { Swords, Users, Cpu, QrCode, Play } from 'lucide-react';

interface TitleMenuProps {
  playerName: string;
  mode: GameMode;
  onModeChange: (mode: GameMode) => void;
  cpuDifficulty: CpuDifficulty;
  onCpuDifficultyChange: (diff: CpuDifficulty) => void;
  p1Char: CharacterId;
  p2Char: CharacterId;
  onSelectP1: (id: CharacterId) => void;
  onSelectP2: (id: CharacterId) => void;
  stage: StageId;
  onSelectStage: (id: StageId) => void;
  gamepadInfo: GamepadConnectionInfo;
  onStartGame: () => void;
  // Online multiplayer props
  onlineLobby: OnlineLobbyState | null;
  onlineSlot: 1 | 2 | null;
  onlineError: string | null;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onOnlineSelectChar: (charId: CharacterId) => void;
  onOnlineSelectStage: (stageId: StageId) => void;
  onStartOnlineMatch: () => void;
  onLeaveRoom: () => void;
}

export function TitleMenu({
  playerName,
  mode,
  onModeChange,
  cpuDifficulty,
  onCpuDifficultyChange,
  p1Char,
  p2Char,
  onSelectP1,
  onSelectP2,
  stage,
  onSelectStage,
  gamepadInfo,
  onStartGame,
  onlineLobby,
  onlineSlot,
  onlineError,
  onCreateRoom,
  onJoinRoom,
  onOnlineSelectChar,
  onOnlineSelectStage,
  onStartOnlineMatch,
  onLeaveRoom,
}: TitleMenuProps) {
  const p1 = CHARACTERS[p1Char];
  const p2 = CHARACTERS[p2Char];

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-5">
      {/* Hero Title + Mode Switch */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs font-medium tracking-wider uppercase text-amber-400 mb-1">
            Menu Utama · Halo {playerName} · Best of 3 Rounds
          </p>
          <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-white uppercase leading-none">
            Jomok Advanture
          </h1>
          <p className="text-sm text-slate-400 mt-1.5 max-w-xl">
            Pilih mode PvP 2 Player, Arcade vs CPU, atau Multiplayer Online lewat Barcode Undangan dan Kode Room.
          </p>
        </div>

        {/* Mode Segmented Control */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex flex-wrap items-center p-1 bg-[#161b24] border border-white/10 rounded-lg gap-1">
            <button
              type="button"
              onClick={() => onModeChange('PVP_LOCAL')}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'PVP_LOCAL'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>PvP 1 Layar</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange('VS_CPU')}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'VS_CPU'
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Cpu className="w-4 h-4" />
              <span>Vs CPU</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange('ONLINE_ROOM')}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'ONLINE_ROOM'
                  ? 'bg-emerald-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <QrCode className="w-4 h-4" />
              <span>Room &amp; Barcode</span>
            </button>
          </div>

          {mode === 'VS_CPU' && (
            <div className="flex items-center p-1 bg-[#161b24] border border-white/10 rounded-lg">
              {(['EASY', 'NORMAL', 'HARD'] as CpuDifficulty[]).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => onCpuDifficultyChange(diff)}
                  className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    cpuDifficulty === diff
                      ? 'bg-slate-200 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {diff === 'EASY' ? 'Santai' : diff === 'NORMAL' ? 'Normal' : 'Suhu'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mode Content: Online Room / Barcode OR Local/CPU Fighter Matchup */}
      {mode === 'ONLINE_ROOM' ? (
        <OnlineRoomPanel
          lobby={onlineLobby}
          playerSlot={onlineSlot}
          errorMsg={onlineError}
          p1Char={p1Char}
          stage={stage}
          onCreateRoom={onCreateRoom}
          onJoinRoom={onJoinRoom}
          onSelectChar={onOnlineSelectChar}
          onSelectStage={onOnlineSelectStage}
          onStartOnlineMatch={onStartOnlineMatch}
          onLeaveRoom={onLeaveRoom}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Player 1 Selection */}
          <div className="lg:col-span-5 bg-[#151a23] border border-white/10 rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-2xl font-bold text-amber-400 uppercase tracking-wide">
                Player 1
              </h2>
              <span className="text-[11px] text-slate-400 font-mono">
                WASD · F/G/H · T (Mengamuk) · R
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {CHARACTER_LIST.map((char) => {
                const selected = p1Char === char.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => onSelectP1(char.id)}
                    className={`text-left rounded-lg overflow-hidden border transition-all cursor-pointer ${
                      selected
                        ? 'border-amber-400 bg-amber-500/10 ring-1 ring-amber-400/50'
                        : 'border-white/10 bg-[#10141c] hover:border-white/25'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-slate-900">
                      <FighterPortrait character={char} className="w-full h-full" />
                    </div>
                    <div className="p-2">
                      <div className="font-display text-base sm:text-lg font-bold text-white leading-tight truncate">
                        {char.name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {char.archetype}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-white/10 text-sm text-slate-300">
              <div className="font-semibold text-white">{p1.name}</div>
              <p className="text-xs text-slate-400 mt-0.5">{p1.tagline}</p>
              <div className="mt-2.5 text-xs text-slate-400 flex flex-wrap gap-x-2 gap-y-1">
                <span>Jab: {p1.moveNames.punch}</span>
                <span aria-hidden="true">·</span>
                <span>Heavy: {p1.moveNames.heavy}</span>
                <span aria-hidden="true">·</span>
                <span>Rage: {p1.moveNames.rage}</span>
              </div>
            </div>
          </div>

          {/* Center VS & Stage + Start */}
          <div className="lg:col-span-2 flex flex-col justify-between gap-4 py-2">
            <div className="flex flex-col items-center justify-center text-center py-3">
              <div className="w-12 h-12 rounded-full bg-[#1a212e] border border-white/15 flex items-center justify-center text-amber-400 mb-2">
                <Swords className="w-6 h-6" />
              </div>
              <div className="font-display text-5xl font-extrabold italic text-white tracking-wider">
                VS
              </div>
              <div className="text-xs text-slate-400 mt-1">
                {p1.name} vs {p2.name}
              </div>
            </div>

            {/* Stage Selector */}
            <div className="flex flex-col gap-2">
              <div className="text-xs font-medium text-slate-400 text-center">
                Pilih Arena
              </div>
              {STAGES.map((st) => {
                const active = stage === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onSelectStage(st.id)}
                    className={`px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-500/10 text-white'
                        : 'border-white/10 bg-[#151a23] text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="text-xs font-semibold leading-tight">
                      {st.name}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {st.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onStartGame}
              className="w-full py-3.5 px-5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-2xl font-extrabold uppercase tracking-wide flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Start Fight</span>
            </button>
          </div>

          {/* Player 2 / CPU Selection */}
          <div className="lg:col-span-5 bg-[#151a23] border border-white/10 rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-2xl font-bold text-sky-400 uppercase tracking-wide">
                {mode === 'PVP_LOCAL' ? 'Player 2' : 'CPU Opponent'}
              </h2>
              <span className="text-[11px] text-slate-400 font-mono">
                {mode === 'PVP_LOCAL' ? 'Panah · J/K/L · O (Mengamuk) · U' : `AI · ${cpuDifficulty}`}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {CHARACTER_LIST.map((char) => {
                const selected = p2Char === char.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => onSelectP2(char.id)}
                    className={`text-left rounded-lg overflow-hidden border transition-all cursor-pointer ${
                      selected
                        ? 'border-sky-400 bg-sky-500/10 ring-1 ring-sky-400/50'
                        : 'border-white/10 bg-[#10141c] hover:border-white/25'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-slate-900">
                      <FighterPortrait character={char} className="w-full h-full" />
                    </div>
                    <div className="p-2">
                      <div className="font-display text-base sm:text-lg font-bold text-white leading-tight truncate">
                        {char.name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {char.archetype}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-white/10 text-sm text-slate-300">
              <div className="font-semibold text-white">
                {p2.name}
                {p1Char === p2Char ? ' (Kostum Alt)' : ''}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{p2.tagline}</p>
              <div className="mt-2.5 text-xs text-slate-400 flex flex-wrap gap-x-2 gap-y-1">
                <span>Jab: {p2.moveNames.punch}</span>
                <span aria-hidden="true">·</span>
                <span>Heavy: {p2.moveNames.heavy}</span>
                <span aria-hidden="true">·</span>
                <span>Rage: {p2.moveNames.rage}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clear Joystick & Controls Guide */}
      <JoystickGuide mode={mode} gamepadInfo={gamepadInfo} />
    </div>
  );
}
