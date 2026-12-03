import type { CharacterConfig, GameMode } from '../game/types';
import { FighterPortrait } from './FighterPortrait';
import { RotateCcw, Play, Home } from 'lucide-react';

interface PauseModalProps {
  p1Config: CharacterConfig;
  p2Config: CharacterConfig;
  mode: GameMode;
  onResume: () => void;
  onRestart: () => void;
  onExitMenu: () => void;
}

export function PauseModal({
  p1Config,
  p2Config,
  mode,
  onResume,
  onRestart,
  onExitMenu,
}: PauseModalProps) {
  return (
    <div className="absolute inset-0 z-30 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-2xl max-h-full overflow-y-auto bg-[#151a23] border border-white/15 rounded-xl p-4 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
          <h2 className="font-display text-3xl font-extrabold text-white uppercase tracking-wide">
            Match Paused
          </h2>
          <span className="text-xs text-slate-400 font-mono">ESC / Pause</span>
        </div>

        {/* Move List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 text-xs">
          <div className="bg-[#10141c] border border-white/10 rounded-lg p-3.5">
            <div className="font-display text-lg font-bold text-amber-400 uppercase mb-2">
              P1 · {p1Config.name}
            </div>
            <ul className="space-y-1.5 text-slate-300">
              <li className="flex justify-between">
                <span>Gerak & Guard (Tahan Mundur)</span>
                <span className="font-mono text-white">A / D</span>
              </li>
              <li className="flex justify-between">
                <span>Lompat / Jongkok</span>
                <span className="font-mono text-white">W / S</span>
              </li>
              <li className="flex justify-between">
                <span>{p1Config.moveNames.punch} (High)</span>
                <span className="font-mono text-white">F / □ X</span>
              </li>
              <li className="flex justify-between">
                <span>{p1Config.moveNames.heavy} (Mid)</span>
                <span className="font-mono text-white">G / △ Y</span>
              </li>
              <li className="flex justify-between">
                <span>{p1Config.moveNames.kick} / Low</span>
                <span className="font-mono text-white">H / ✕ A</span>
              </li>
              <li className="flex justify-between">
                <span>Mengamuk! (Power ≥50% · Darah+)</span>
                <span className="font-mono text-red-400">T / L1</span>
              </li>
              <li className="flex justify-between">
                <span>{p1Config.moveNames.rage} (100% Rage)</span>
                <span className="font-mono text-amber-400">R / ○ B</span>
              </li>
            </ul>
          </div>

          <div className="bg-[#10141c] border border-white/10 rounded-lg p-3.5">
            <div className="font-display text-lg font-bold text-sky-400 uppercase mb-2">
              {mode === 'VS_CPU' ? 'CPU' : 'P2'} · {p2Config.name}
            </div>
            <ul className="space-y-1.5 text-slate-300">
              <li className="flex justify-between">
                <span>Gerak & Guard (Tahan Mundur)</span>
                <span className="font-mono text-white">← / →</span>
              </li>
              <li className="flex justify-between">
                <span>Lompat / Jongkok</span>
                <span className="font-mono text-white">↑ / ↓</span>
              </li>
              <li className="flex justify-between">
                <span>{p2Config.moveNames.punch} (High)</span>
                <span className="font-mono text-white">J / □ X</span>
              </li>
              <li className="flex justify-between">
                <span>{p2Config.moveNames.heavy} (Mid)</span>
                <span className="font-mono text-white">K / △ Y</span>
              </li>
              <li className="flex justify-between">
                <span>{p2Config.moveNames.kick} / Low</span>
                <span className="font-mono text-white">L / ✕ A</span>
              </li>
              <li className="flex justify-between">
                <span>Mengamuk! (Power ≥50% · Darah+)</span>
                <span className="font-mono text-red-400">O / L1</span>
              </li>
              <li className="flex justify-between">
                <span>{p2Config.moveNames.rage} (100% Rage)</span>
                <span className="font-mono text-sky-400">U / ○ B</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onExitMenu}
            className="px-4 py-2.5 rounded-lg border border-white/15 bg-slate-900 hover:bg-slate-800 text-slate-200 text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="px-4 py-2.5 rounded-lg border border-white/15 bg-slate-900 hover:bg-slate-800 text-slate-200 text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart Match</span>
          </button>
          <button
            type="button"
            onClick={onResume}
            className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  winnerPlayer: 1 | 2;
  winnerConfig: CharacterConfig;
  mode: GameMode;
  p1Rounds: number;
  p2Rounds: number;
  onPlayAgain: () => void;
  onExitMenu: () => void;
}

export function GameOverModal({
  winnerPlayer,
  winnerConfig,
  mode,
  p1Rounds,
  p2Rounds,
  onPlayAgain,
  onExitMenu,
}: GameOverModalProps) {
  const winnerLabel =
    winnerPlayer === 1
      ? 'Player 1 Menang'
      : mode === 'VS_CPU'
      ? 'CPU Menang'
      : 'Player 2 Menang';

  return (
    <div className="absolute inset-0 z-30 bg-slate-950/82 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-md max-h-full overflow-y-auto bg-[#151a23] border border-white/15 rounded-xl p-4 sm:p-6 text-center shadow-2xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-400 mb-2">
          {winnerLabel} · Skor {p1Rounds} - {p2Rounds}
        </p>

        <div className="w-24 h-24 mx-auto rounded-xl overflow-hidden border-2 border-amber-400 bg-slate-900 mb-4">
          <FighterPortrait
            character={winnerConfig}
            className="w-full h-full"
          />
        </div>

        <h2 className="font-display text-4xl font-extrabold text-white uppercase tracking-wide leading-none">
          {winnerConfig.name} Wins
        </h2>
        <p className="text-sm text-slate-400 mt-2 mb-6">
          {winnerConfig.tagline}
        </p>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onExitMenu}
            className="px-4 py-2.5 rounded-lg border border-white/15 bg-slate-900 hover:bg-slate-800 text-slate-200 text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Home className="w-4 h-4" />
            <span>Pilih Karakter</span>
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again</span>
          </button>
        </div>
      </div>
    </div>
  );
}
