import { useState } from 'react';
import type { Player } from '../shared/types.ts';

interface PlayerAvatarProps {
  player: Pick<Player, 'name' | 'jerseyNumber' | 'photoUrl' | 'role'>;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  accentColor?: string;
}

const SIZE_CLASSES: Record<NonNullable<PlayerAvatarProps['size']>, string> = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-24 h-24 text-2xl',
};

export function PlayerAvatar({
  player,
  size = 'md',
  accentColor = '#10b981',
}: PlayerAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = player.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  if (player.photoUrl && !imgFailed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} relative shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#0d1726]`}
      >
        <img
          src={player.photoUrl}
          alt={player.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} relative shrink-0 flex flex-col items-center justify-center rounded-xl border border-white/10 font-display font-bold tracking-tight text-slate-100 select-none overflow-hidden`}
      style={{
        background: `linear-gradient(145deg, rgba(16,25,43,0.95) 0%, rgba(10,16,30,1) 60%, ${accentColor}33 100%)`,
      }}
      aria-label={player.name}
    >
      <span>{initials || 'CP'}</span>
      {size !== 'sm' && (
        <span className="font-mono text-[10px] font-medium text-emerald-400/90 tabular-nums leading-none mt-0.5">
          #{player.jerseyNumber}
        </span>
      )}
    </div>
  );
}
