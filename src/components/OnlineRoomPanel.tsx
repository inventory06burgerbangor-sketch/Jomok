import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Check, QrCode, LogIn, Play, ArrowRight } from 'lucide-react';
import type { CharacterId, StageId } from '../game/types';
import { CHARACTER_LIST, CHARACTERS, STAGES } from '../game/characters';
import { FighterPortrait } from './FighterPortrait';

export interface OnlineLobbyState {
  roomCode: string;
  p1Connected: boolean;
  p2Connected: boolean;
  p1Char: CharacterId;
  p2Char: CharacterId;
  stage: StageId;
}

interface OnlineRoomPanelProps {
  lobby: OnlineLobbyState | null;
  playerSlot: 1 | 2 | null;
  errorMsg: string | null;
  p1Char: CharacterId;
  stage: StageId;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onSelectChar: (charId: CharacterId) => void;
  onSelectStage: (stageId: StageId) => void;
  onStartOnlineMatch: () => void;
  onLeaveRoom: () => void;
}

export function OnlineRoomPanel({
  lobby,
  playerSlot,
  errorMsg,
  p1Char,
  stage,
  onCreateRoom,
  onJoinRoom,
  onSelectChar,
  onSelectStage,
  onStartOnlineMatch,
  onLeaveRoom,
}: OnlineRoomPanelProps) {
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  const inviteUrl =
    lobby && typeof window !== 'undefined'
      ? `${window.location.origin}/?room=${lobby.roomCode}`
      : '';

  useEffect(() => {
    if (!inviteUrl) {
      setQrDataUrl(null);
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(inviteUrl, {
      width: 220,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [inviteUrl]);

  const handleCopy = (text: string, type: 'code' | 'link') => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 1800);
  };

  if (!lobby) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Create Room (Host + QR Barcode) */}
        <div className="bg-[#151a23] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-amber-400 mb-1">
              <QrCode className="w-5 h-5" />
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide">
                Buat Room Undangan
              </h2>
            </div>
            <p className="text-sm text-slate-400">
              Buat Kode Room dan Barcode QR otomatis. Temanmu tinggal scan barcode dari HP atau masukkan kodenya untuk langsung duel online.
            </p>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-lg bg-[#10141c] border border-white/10">
            <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 border border-amber-400/50">
              <FighterPortrait character={CHARACTERS[p1Char]} className="w-full h-full" />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-slate-400">Karakter &amp; Arena Host</div>
              <div className="text-sm font-semibold text-white truncate">
                {CHARACTERS[p1Char].name} · {STAGES.find((s) => s.id === stage)?.name}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onCreateRoom}
            className="w-full py-3 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-xl font-extrabold uppercase tracking-wide flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <QrCode className="w-5 h-5" />
            <span>Buat Room &amp; Barcode</span>
          </button>
        </div>

        {/* Join Room via Code */}
        <div className="bg-[#151a23] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sky-400 mb-1">
              <LogIn className="w-5 h-5" />
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide">
                Gabung Pakai Kode Room
              </h2>
            </div>
            <p className="text-sm text-slate-400">
              Punya Kode Room dari teman? Ketik 6 huruf/angka di bawah ini atau scan langsung QR Barcode undangan dari kamera HP.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (joinCodeInput.trim().length >= 4) {
                onJoinRoom(joinCodeInput.trim().toUpperCase());
              }
            }}
            className="flex flex-col gap-3"
          >
            <input
              type="text"
              maxLength={8}
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              placeholder="Contoh: JMK482"
              className="w-full px-4 py-3 rounded-lg bg-[#0d1016] border border-white/15 focus:border-sky-400 focus:outline-none font-mono text-xl font-bold tracking-widest text-white uppercase text-center"
            />
            <button
              type="submit"
              disabled={joinCodeInput.trim().length < 4}
              className="w-full py-3 px-4 rounded-lg bg-sky-400 hover:bg-sky-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display text-xl font-extrabold uppercase tracking-wide flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Gabung Room</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>

          {errorMsg && (
            <div className="text-xs font-medium text-red-400 bg-red-950/40 border border-red-500/30 rounded-lg px-3 py-2">
              {errorMsg}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Active Online Room Lobby (waiting / ready)
  const myChar = playerSlot === 1 ? lobby.p1Char : lobby.p2Char;
  const bothReady = lobby.p1Connected && lobby.p2Connected;

  return (
    <div className="bg-[#151a23] border border-white/10 rounded-xl p-5 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
            Room Online Aktif · Kamu sebagai Player {playerSlot}
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-1">
            <span className="font-mono text-3xl font-extrabold tracking-widest text-white">
              {lobby.roomCode}
            </span>
            <button
              type="button"
              onClick={() => handleCopy(lobby.roomCode, 'code')}
              className="px-3 py-1.5 rounded-lg bg-[#10141c] border border-white/15 hover:border-white/30 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedType === 'code' ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedType === 'code' ? 'Tersalin' : 'Salin Kode'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleCopy(inviteUrl, 'link')}
              className="px-3 py-1.5 rounded-lg bg-[#10141c] border border-white/15 hover:border-white/30 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedType === 'link' ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedType === 'link' ? 'Link Tersalin' : 'Salin Link Undangan'}</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onLeaveRoom}
          className="px-3.5 py-2 rounded-lg border border-white/15 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-300 cursor-pointer whitespace-nowrap shrink-0"
        >
          Keluar Room
        </button>
      </div>

      {errorMsg && (
        <div className="text-xs font-medium text-red-400 bg-red-950/40 border border-red-500/30 rounded-lg px-3 py-2">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* QR Barcode Card */}
        <div className="lg:col-span-4 bg-[#10141c] border border-white/10 rounded-xl p-4 flex flex-col items-center text-center gap-2.5">
          <div className="text-xs font-semibold text-slate-300">
            Scan Barcode Undangan (HP / Kamera)
          </div>
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`Barcode QR Room ${lobby.roomCode}`}
              className="w-44 h-44 rounded-lg bg-white p-1.5"
            />
          ) : (
            <div className="w-44 h-44 rounded-lg bg-slate-900 flex items-center justify-center text-xs text-slate-500">
              Membuat Barcode...
            </div>
          )}
          <div className="text-[11px] text-slate-400">
            Scan untuk otomatis masuk ke Room <strong className="text-white">{lobby.roomCode}</strong>
          </div>
        </div>

        {/* Player Slots & Character Pick */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* P1 Slot */}
            <div className="p-3.5 rounded-lg bg-[#10141c] border border-amber-400/40 flex items-center gap-3">
              <div className="w-14 h-14 rounded-lg overflow-hidden border border-amber-400 shrink-0">
                <FighterPortrait character={CHARACTERS[lobby.p1Char]} className="w-full h-full" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-amber-400">
                  Player 1 (Host) · {lobby.p1Connected ? 'Siap' : 'Menunggu'}
                </div>
                <div className="font-display text-xl font-bold text-white truncate">
                  {CHARACTERS[lobby.p1Char].name}
                </div>
              </div>
            </div>

            {/* P2 Slot */}
            <div
              className={`p-3.5 rounded-lg bg-[#10141c] border flex items-center gap-3 ${
                lobby.p2Connected ? 'border-sky-400/50' : 'border-white/10'
              }`}
            >
              {lobby.p2Connected ? (
                <>
                  <div className="w-14 h-14 rounded-lg overflow-hidden border border-sky-400 shrink-0">
                    <FighterPortrait character={CHARACTERS[lobby.p2Char]} className="w-full h-full" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-sky-400">
                      Player 2 (Tamu) · Siap
                    </div>
                    <div className="font-display text-xl font-bold text-white truncate">
                      {CHARACTERS[lobby.p2Char].name}
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-2 text-sm text-slate-400">
                  Menunggu Player 2 scan barcode atau masukkan kode{' '}
                  <strong className="font-mono text-white">{lobby.roomCode}</strong>...
                </div>
              )}
            </div>
          </div>

          {/* Choose Your Own Fighter */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400">Pilih Karaktermu:</span>
              {CHARACTER_LIST.map((char) => (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => onSelectChar(char.id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    myChar === char.id
                      ? 'border-amber-400 bg-amber-500/15 text-white'
                      : 'border-white/10 bg-[#10141c] text-slate-400 hover:text-white'
                  }`}
                >
                  {char.name}
                </button>
              ))}
            </div>

            {playerSlot === 1 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-400">Arena:</span>
                {STAGES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onSelectStage(st.id)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      lobby.stage === st.id
                        ? 'border-sky-400 bg-sky-500/15 text-white'
                        : 'border-white/10 bg-[#10141c] text-slate-400 hover:text-white'
                    }`}
                  >
                    {st.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onStartOnlineMatch}
            disabled={!bothReady}
            className="w-full py-3.5 px-5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display text-2xl font-extrabold uppercase tracking-wide flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>
              {bothReady ? 'Mulai Duel Online' : 'Menunggu Lawan Masuk...'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
