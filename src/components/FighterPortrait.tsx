import { useEffect, useState } from 'react';
import type { CharacterConfig } from '../game/types';

interface FighterPortraitProps {
  character: CharacterConfig;
  className?: string;
}

const croppedBustCache: Record<string, string> = {};

export function FighterPortrait({
  character,
  className = 'w-14 h-14',
}: FighterPortraitProps) {
  const cacheKey = `${character.id}:${character.portraitUrl}`;
  const [croppedUrl, setCroppedUrl] = useState<string | null>(
    croppedBustCache[cacheKey] ?? null
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (croppedBustCache[cacheKey]) {
      setCroppedUrl(croppedBustCache[cacheKey]);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      try {
        const sx = Math.round(img.naturalWidth * character.crop.bustSx);
        const sy = Math.round(img.naturalHeight * character.crop.bustSy);
        const sw = Math.round(img.naturalWidth * character.crop.bustSw);
        const sh = Math.round(img.naturalHeight * character.crop.bustSh);

        const canvas = document.createElement('canvas');
        canvas.width = 420;
        canvas.height = 420;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 420, 420);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
          croppedBustCache[cacheKey] = dataUrl;
          setCroppedUrl(dataUrl);
        }
      } catch {
        setFailed(true);
      }
    };
    img.onerror = () => {
      if (!cancelled) setFailed(true);
    };
    img.src = character.portraitUrl;

    return () => {
      cancelled = true;
    };
  }, [cacheKey, character]);

  if (failed) {
    return (
      <div
        className={`${className} flex items-center justify-center bg-slate-800 text-slate-200 font-display font-bold text-lg select-none`}
      >
        {character.name
          .split(' ')
          .map((w) => w[0])
          .join('')}
      </div>
    );
  }

  if (!croppedUrl) {
    return <div className={`${className} bg-slate-900`} />;
  }

  return (
    <img
      src={croppedUrl}
      alt={`Potret ${character.name}`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover object-top select-none`}
    />
  );
}
