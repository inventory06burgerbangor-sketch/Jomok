import { useRef } from 'react';

interface MobileJoystickOverlayProps {
  rotated90: boolean;
  rage: number;
  isBerserk: boolean;
  berserkUsed: boolean;
  onDirectionChange: (dir: {
    left: boolean;
    right: boolean;
    up: boolean;
    down: boolean;
  }) => void;
  onPunch: () => void;
  onHeavy: () => void;
  onKick: () => void;
  onRage: () => void;
  onBerserk: () => void;
}

export function MobileJoystickOverlay({
  rotated90,
  rage,
  isBerserk,
  berserkUsed,
  onDirectionChange,
  onPunch,
  onHeavy,
  onKick,
  onRage,
  onBerserk,
}: MobileJoystickOverlayProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const lastDirRef = useRef({ left: false, right: false, up: false, down: false });

  const maxRadius = 34;

  const updateStickFromEvent = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let lx = rotated90 ? clientY - cy : clientX - cx;
    let ly = rotated90 ? -(clientX - cx) : clientY - cy;

    const dist = Math.hypot(lx, ly);
    if (dist > maxRadius) {
      const scale = maxRadius / dist;
      lx *= scale;
      ly *= scale;
    }

    // Update DOM transform directly without triggering React re-renders
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${lx}px, ${ly}px, 0)`;
    }

    const deadzone = 12;
    const nextDir = {
      left: lx < -deadzone,
      right: lx > deadzone,
      up: ly < -deadzone,
      down: ly > deadzone,
    };

    const prev = lastDirRef.current;
    if (
      prev.left !== nextDir.left ||
      prev.right !== nextDir.right ||
      prev.up !== nextDir.up ||
      prev.down !== nextDir.down
    ) {
      lastDirRef.current = nextDir;
      onDirectionChange(nextDir);
    }
  };

  const resetStick = () => {
    activePointerId.current = null;
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
    lastDirRef.current = { left: false, right: false, up: false, down: false };
    onDirectionChange({ left: false, right: false, up: false, down: false });
  };

  const canBerserk = rage >= 50 && !berserkUsed && !isBerserk;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 sm:px-7 pb-3 sm:pb-5 select-none">
      {/* Bottom-Left: Zero-Lag Analog Arcade Joystick (No backdrop-blur) */}
      <div className="pointer-events-auto flex flex-col items-center gap-1">
        <div
          ref={baseRef}
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            activePointerId.current = e.pointerId;
            updateStickFromEvent(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (activePointerId.current !== e.pointerId) return;
            updateStickFromEvent(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (activePointerId.current === e.pointerId) {
              resetStick();
            }
          }}
          onPointerCancel={resetStick}
          className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-slate-950/75 border-2 border-white/25 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
          aria-label="Joystick Gerak"
        >
          <span className="absolute top-1.5 text-[10px] font-bold text-white/50">▲</span>
          <span className="absolute bottom-1.5 text-[10px] font-bold text-white/50">▼</span>
          <span className="absolute left-2 text-[10px] font-bold text-white/50">◀</span>
          <span className="absolute right-2 text-[10px] font-bold text-white/50">▶</span>

          <div
            ref={knobRef}
            style={{ transform: 'translate3d(0px, 0px, 0)' }}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-amber-500 border-2 border-amber-200 flex items-center justify-center will-change-transform"
          >
            <div className="w-4 h-4 rounded-full bg-amber-200/80" />
          </div>
        </div>
        <span className="text-[10px] font-semibold tracking-wide text-white/80 bg-slate-950/75 px-2 py-0.5 rounded">
          MOVE / GUARD
        </span>
      </div>

      {/* Bottom-Right: Mengamuk Option + 4-Button Diamond Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-2 touch-none">
        {/* Mengamuk Button (appears active when power >= 50%) */}
        {(canBerserk || isBerserk) && (
          <button
            type="button"
            disabled={!canBerserk}
            onPointerDown={(e) => {
              e.preventDefault();
              if (canBerserk) onBerserk();
            }}
            className={`px-3.5 py-1.5 rounded-full border-2 font-display font-extrabold text-xs sm:text-sm tracking-wider uppercase transition-colors ${
              isBerserk
                ? 'bg-red-600/90 border-amber-300 text-white'
                : 'bg-red-600 hover:bg-red-500 border-amber-300 text-white active:scale-95 cursor-pointer'
            }`}
          >
            {isBerserk ? 'MENGAMUK AKTIF!' : 'MENGAMUK! (DARAH+)'}
          </button>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onPunch();
            }}
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-slate-900/85 active:bg-amber-400 active:text-slate-950 border-2 border-amber-400/85 text-white font-display font-extrabold text-sm tracking-wide flex flex-col items-center justify-center cursor-pointer"
          >
            <span>PUNCH</span>
            <span className="text-[9px] font-mono opacity-75">JAB</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onHeavy();
            }}
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-slate-900/85 active:bg-orange-400 active:text-slate-950 border-2 border-orange-400/85 text-white font-display font-extrabold text-sm tracking-wide flex flex-col items-center justify-center cursor-pointer"
          >
            <span>HEAVY</span>
            <span className="text-[9px] font-mono opacity-75">MID</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onKick();
            }}
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-slate-900/85 active:bg-sky-400 active:text-slate-950 border-2 border-sky-400/85 text-white font-display font-extrabold text-sm tracking-wide flex flex-col items-center justify-center cursor-pointer"
          >
            <span>KICK</span>
            <span className="text-[9px] font-mono opacity-75">LOW/MID</span>
          </button>

          <button
            type="button"
            disabled={rage < 100}
            onPointerDown={(e) => {
              e.preventDefault();
              if (rage >= 100) onRage();
            }}
            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 font-display font-extrabold text-sm tracking-wide flex flex-col items-center justify-center transition-colors ${
              rage >= 100
                ? 'bg-amber-500 border-amber-200 text-slate-950 active:scale-95 cursor-pointer'
                : 'bg-slate-950/75 border-white/20 text-slate-400 cursor-not-allowed'
            }`}
          >
            <span>RAGE</span>
            <span className="text-[9px] font-mono">
              {rage >= 100 ? 'READY' : `${Math.floor(rage)}%`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
