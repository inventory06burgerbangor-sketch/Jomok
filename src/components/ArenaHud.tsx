import type { CharacterConfig, GameMode, HudSnapshot } from '../game/types';
import { FighterPortrait } from './FighterPortrait';

interface ArenaHudProps {
  p1Config: CharacterConfig;
  p2Config: CharacterConfig;
  mode: GameMode;
  hud: HudSnapshot;
}

export function ArenaHud({ p1Config, p2Config, mode, hud }: ArenaHudProps) {
  const p1Pct = Math.max(0, Math.min(100, (hud.p1Hp / hud.p1MaxHp) * 100));
  const p2Pct = Math.max(0, Math.min(100, (hud.p2Hp / hud.p2MaxHp) * 100));

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 px-3 sm:px-5 pt-2.5 sm:pt-3">
      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2 sm:gap-4">
        {/* Player 1 HUD */}
        <div className="flex items-start gap-2 sm:gap-2.5">
          <div
            className={`w-10 h-10 sm:w-14 sm:h-14 rounded-lg overflow-hidden border-2 bg-slate-900 shrink-0 ${
              hud.p1Berserk ? 'border-red-500' : 'border-amber-400'
            }`}
          >
            <FighterPortrait character={p1Config} className="w-full h-full" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-2 mb-1">
              <span className="font-display text-sm sm:text-xl font-bold text-white uppercase tracking-wide truncate">
                P1 · {p1Config.name}
              </span>
              <span className="font-mono text-[10px] sm:text-xs font-bold text-slate-200 tabular-nums shrink-0">
                {hud.p1Berserk ? 'ARMOR+ · ' : ''}HP {hud.p1Hp}/{hud.p1MaxHp}
              </span>
            </div>
            <div
              className={`h-3.5 sm:h-5 bg-slate-950/90 border rounded-sm overflow-hidden flex justify-end ${
                hud.p1Berserk ? 'border-red-400' : 'border-white/20'
              }`}
            >
              <div
                className={`h-full transition-[width] duration-150 ${
                  hud.p1Berserk
                    ? 'bg-red-500'
                    : p1Pct > 30
                    ? 'bg-amber-400'
                    : 'bg-red-500'
                }`}
                style={{ width: `${p1Pct}%` }}
              />
            </div>
            <div className="flex items-center justify-between gap-2 mt-1">
              <div className="flex items-center gap-1.5">
                {[0, 1].map((idx) => (
                  <span
                    key={idx}
                    className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border ${
                      hud.p1Rounds > idx
                        ? 'bg-amber-400 border-amber-200'
                        : 'bg-slate-900/80 border-white/30'
                    }`}
                  />
                ))}
                {hud.p1Combo >= 2 && (
                  <span className="ml-1 font-display text-xs sm:text-base font-extrabold italic text-amber-300">
                    {hud.p1Combo} HITS!
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[9px] sm:text-[10px] font-bold text-slate-200 tabular-nums">
                  {hud.p1Berserk
                    ? 'MENGAMUK AKTIF'
                    : hud.p1Rage >= 100
                    ? 'RAGE [R] · AMUK [T]'
                    : hud.p1Rage >= 50 && !hud.p1BerserkUsed
                    ? `AMUK SIAP [T] · ${Math.floor(hud.p1Rage)}%`
                    : `PWR ${Math.floor(hud.p1Rage)}%`}
                </span>
                <div className="w-12 sm:w-20 h-1.5 bg-slate-900 border border-white/15 rounded-sm overflow-hidden">
                  <div
                    className={`h-full ${
                      hud.p1Rage >= 50 && !hud.p1BerserkUsed
                        ? 'bg-red-500'
                        : hud.p1Rage >= 100
                        ? 'bg-amber-400'
                        : 'bg-amber-600/80'
                    }`}
                    style={{ width: `${hud.p1Rage}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Center Timer & Round */}
        <div className="flex flex-col items-center px-2 sm:px-3 py-1 bg-slate-950/90 border border-white/15 rounded-lg min-w-[60px] sm:min-w-[68px]">
          <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Round {hud.roundNumber}
          </span>
          <span className="font-display text-2xl sm:text-4xl font-extrabold text-white tabular-nums leading-none mt-0.5">
            {String(hud.timerSeconds).padStart(2, '0')}
          </span>
        </div>

        {/* Player 2 HUD */}
        <div className="flex items-start gap-2 sm:gap-2.5 flex-row-reverse">
          <div
            className={`w-10 h-10 sm:w-14 sm:h-14 rounded-lg overflow-hidden border-2 bg-slate-900 shrink-0 ${
              hud.p2Berserk ? 'border-red-500' : 'border-sky-400'
            }`}
          >
            <FighterPortrait character={p2Config} className="w-full h-full" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-2 mb-1 flex-row-reverse">
              <span className="font-display text-sm sm:text-xl font-bold text-white uppercase tracking-wide truncate">
                {mode === 'VS_CPU' ? 'CPU' : mode === 'ONLINE_ROOM' ? 'P2 ONLINE' : 'P2'} · {p2Config.name}
              </span>
              <span className="font-mono text-[10px] sm:text-xs font-bold text-slate-200 tabular-nums shrink-0">
                {hud.p2Berserk ? 'ARMOR+ · ' : ''}HP {hud.p2Hp}/{hud.p2MaxHp}
              </span>
            </div>
            <div
              className={`h-3.5 sm:h-5 bg-slate-950/90 border rounded-sm overflow-hidden flex justify-start ${
                hud.p2Berserk ? 'border-red-400' : 'border-white/20'
              }`}
            >
              <div
                className={`h-full transition-[width] duration-150 ${
                  hud.p2Berserk
                    ? 'bg-red-500'
                    : p2Pct > 30
                    ? 'bg-sky-400'
                    : 'bg-red-500'
                }`}
                style={{ width: `${p2Pct}%` }}
              />
            </div>
            <div className="flex items-center justify-between gap-2 mt-1 flex-row-reverse">
              <div className="flex items-center gap-1.5 flex-row-reverse">
                {[0, 1].map((idx) => (
                  <span
                    key={idx}
                    className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border ${
                      hud.p2Rounds > idx
                        ? 'bg-sky-400 border-sky-200'
                        : 'bg-slate-900/80 border-white/30'
                    }`}
                  />
                ))}
                {hud.p2Combo >= 2 && (
                  <span className="mr-1 font-display text-xs sm:text-base font-extrabold italic text-sky-300">
                    {hud.p2Combo} HITS!
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 flex-row-reverse">
                <span className="font-mono text-[9px] sm:text-[10px] font-bold text-slate-200 tabular-nums">
                  {hud.p2Berserk
                    ? 'MENGAMUK AKTIF'
                    : hud.p2Rage >= 100
                    ? mode === 'VS_CPU'
                      ? 'RAGE FULL'
                      : 'RAGE [U] · AMUK [O]'
                    : hud.p2Rage >= 50 && !hud.p2BerserkUsed && mode !== 'VS_CPU'
                    ? `AMUK SIAP [O] · ${Math.floor(hud.p2Rage)}%`
                    : `PWR ${Math.floor(hud.p2Rage)}%`}
                </span>
                <div className="w-12 sm:w-20 h-1.5 bg-slate-900 border border-white/15 rounded-sm overflow-hidden flex justify-end">
                  <div
                    className={`h-full ${
                      hud.p2Rage >= 50 && !hud.p2BerserkUsed
                        ? 'bg-red-500'
                        : hud.p2Rage >= 100
                        ? 'bg-sky-400'
                        : 'bg-sky-600/80'
                    }`}
                    style={{ width: `${hud.p2Rage}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
