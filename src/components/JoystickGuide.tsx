import type { GamepadConnectionInfo } from '../game/gamepad';
import type { GameMode } from '../game/types';

interface JoystickGuideProps {
  mode: GameMode;
  gamepadInfo: GamepadConnectionInfo;
  compact?: boolean;
}

export function JoystickGuide({
  mode,
  gamepadInfo,
  compact = false,
}: JoystickGuideProps) {
  return (
    <div className="bg-[#151a23] border border-white/10 rounded-xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-white/10">
        <div>
          <h3 className="font-display text-xl font-bold text-white uppercase tracking-wide leading-none">
            Keterangan Joystick &amp; Kontrol
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Mendukung Keyboard PvP dan Joystick / Gamepad USB (Plug &amp; Play). Tahan arah mundur dari lawan untuk Guard.
          </p>
        </div>
        <div className="text-xs text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            Joystick P1:{' '}
            <strong className={gamepadInfo.p1Connected ? 'text-emerald-400' : 'text-slate-400'}>
              {gamepadInfo.p1Connected ? 'Terhubung' : 'Keyboard WASD'}
            </strong>
          </span>
          {mode === 'PVP_LOCAL' && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                Joystick P2:{' '}
                <strong className={gamepadInfo.p2Connected ? 'text-emerald-400' : 'text-slate-400'}>
                  {gamepadInfo.p2Connected ? 'Terhubung' : 'Keyboard Panah'}
                </strong>
              </span>
            </>
          )}
        </div>
      </div>

      <div
        className={`grid grid-cols-1 ${
          compact ? 'lg:grid-cols-3' : 'md:grid-cols-3'
        } gap-4 text-xs`}
      >
        {/* Joystick / D-Pad Direction Diagram */}
        <div className="flex items-center gap-3.5 bg-[#10141c] border border-white/10 rounded-lg p-3">
          <svg
            viewBox="0 0 88 88"
            className="w-16 h-16 shrink-0"
            aria-label="Diagram arah joystick"
          >
            <circle cx="44" cy="44" r="38" fill="#18202c" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
            {/* Up */}
            <path d="M44 12 L52 24 L36 24 Z" fill="#e2e8f0" />
            {/* Down */}
            <path d="M44 76 L52 64 L36 64 Z" fill="#e2e8f0" />
            {/* Left */}
            <path d="M12 44 L24 36 L24 52 Z" fill="#F59E0B" />
            {/* Right */}
            <path d="M76 44 L64 36 L64 52 Z" fill="#38BDF8" />
            {/* Stick Knob */}
            <circle cx="44" cy="44" r="11" fill="#F59E0B" stroke="#0f172a" strokeWidth="2" />
          </svg>
          <div className="space-y-1 text-slate-300">
            <div className="font-semibold text-white">Arah Stick / D-Pad</div>
            <div>
              <span className="text-slate-400">Kiri / Kanan:</span> Jalan &amp;{' '}
              <strong className="text-sky-300">Guard</strong> (tahan mundur)
            </div>
            <div>
              <span className="text-slate-400">Atas:</span> Lompat ·{' '}
              <span className="text-slate-400">Bawah:</span> Jongkok (elak High)
            </div>
          </div>
        </div>

        {/* Player 1 & Gamepad Button Legend */}
        <div className="bg-[#10141c] border border-white/10 rounded-lg p-3 flex flex-col justify-center gap-1.5">
          <div className="font-semibold text-amber-400">
            Player 1 (Keyboard WASD / Joystick 1)
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-slate-300">
            <div>
              <span className="font-mono text-white">F</span> /{' '}
              <span className="font-mono text-amber-300">□ X</span> : Punch
            </div>
            <div>
              <span className="font-mono text-white">G</span> /{' '}
              <span className="font-mono text-amber-300">△ Y</span> : Heavy
            </div>
            <div>
              <span className="font-mono text-white">H</span> /{' '}
              <span className="font-mono text-amber-300">✕ A</span> : Kick
            </div>
            <div>
              <span className="font-mono text-white">R</span> /{' '}
              <span className="font-mono text-amber-300">○ B</span> : Rage Art
            </div>
            <div className="col-span-2">
              <span className="font-mono text-white">T</span> /{' '}
              <span className="font-mono text-red-400">L1 LB</span> :{' '}
              <strong className="text-red-300">Mengamuk!</strong> (Power ≥50%, Darah +30 &amp; Armor)
            </div>
          </div>
          <div className="text-[11px] text-slate-400">
            Trik: Tekan <span className="font-mono text-slate-200">Bawah + Kick</span> untuk Sapu Bawah (Low).
          </div>
        </div>

        {/* Player 2 & Gamepad Button Legend */}
        <div className="bg-[#10141c] border border-white/10 rounded-lg p-3 flex flex-col justify-center gap-1.5">
          <div className="font-semibold text-sky-400">
            {mode === 'VS_CPU'
              ? 'Lawan CPU · Tips Bertarung'
              : mode === 'ONLINE_ROOM'
              ? 'Mode Online · Kontrol Perangkat Masing-Masing'
              : 'Player 2 (Tombol Panah / Joystick 2)'}
          </div>
          {mode === 'VS_CPU' ? (
            <div className="space-y-1 text-slate-300">
              <div>
                Saat Power <strong className="text-red-400">≥ 50%</strong>, tekan{' '}
                <span className="font-mono text-white">T</span> / <span className="font-mono text-red-400">L1</span> untuk{' '}
                <strong className="text-white">MENGAMUK ("SAYA AKAN LAWAN !")</strong> — darah bertambah &amp; pertahanan lebih kuat!
              </div>
              <div>
                Saat meter <strong className="text-amber-300">RAGE 100%</strong>, tekan{' '}
                <span className="font-mono text-white">R</span> /{' '}
                <span className="font-mono text-amber-300">○ B</span> untuk jurus pamungkas.
              </div>
            </div>
          ) : mode === 'ONLINE_ROOM' ? (
            <div className="space-y-1 text-slate-300">
              <div>
                Di perangkat masing-masing, pakai <span className="font-mono text-white">WASD + F/G/H/T/R</span>, Joystick USB, atau tombol <strong className="text-amber-300">Joystick Layar</strong> di HP.
              </div>
              <div className="text-[11px] text-slate-400">
                Host menjadi Player 1 · Tamu (Scan Barcode/Kode) menjadi Player 2.
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-slate-300">
                <div>
                  <span className="font-mono text-white">J</span> /{' '}
                  <span className="font-mono text-sky-300">□ X</span> : Punch
                </div>
                <div>
                  <span className="font-mono text-white">K</span> /{' '}
                  <span className="font-mono text-sky-300">△ Y</span> : Heavy
                </div>
                <div>
                  <span className="font-mono text-white">L</span> /{' '}
                  <span className="font-mono text-sky-300">✕ A</span> : Kick
                </div>
                <div>
                  <span className="font-mono text-white">U</span> /{' '}
                  <span className="font-mono text-sky-300">○ B</span> : Rage Art
                </div>
                <div className="col-span-2">
                  <span className="font-mono text-white">O</span> /{' '}
                  <span className="font-mono text-red-400">L1 LB</span> :{' '}
                  <strong className="text-red-300">Mengamuk!</strong> (Power ≥50%, Darah +30)
                </div>
              </div>
              <div className="text-[11px] text-slate-400">
                Numpad <span className="font-mono text-slate-200">1 2 3 4</span> juga aktif untuk P2.
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
