import React from 'react';
import { Play } from 'lucide-react';
import { VideoItem } from '../types';

interface VideoThumbnailProps {
  video: VideoItem;
  compact?: boolean;
}

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export const VideoThumbnail: React.FC<VideoThumbnailProps> = ({ video, compact = false }) => {
  const seed = hashId(video.id);
  const hue = video.accentHue;
  const hue2 = (hue + 28 + (seed % 32)) % 360;
  const shiftX = (seed % 40) - 20;
  const shiftY = ((seed >> 4) % 30) - 15;
  const rot = (seed % 45) - 22;

  const gradId = `grad-${video.id}`;
  const glowId = `glow-${video.id}`;

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-900 select-none group-hover:shadow-sm transition-shadow duration-200">
      <svg
        viewBox="0 0 320 180"
        className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        role="img"
        aria-label={`${video.title} thumbnail artwork`}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={`hsl(${hue}, 38%, 16%)`} />
            <stop offset="55%" stopColor={`hsl(${hue}, 44%, 22%)`} />
            <stop offset="100%" stopColor={`hsl(${hue2}, 48%, 14%)`} />
          </linearGradient>
          <radialGradient id={glowId} cx="70%" cy="30%" r="65%">
            <stop offset="0%" stopColor={`hsl(${hue2}, 78%, 62%)`} stopOpacity="0.34" />
            <stop offset="100%" stopColor={`hsl(${hue}, 40%, 14%)`} stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="320" height="180" fill={`url(#${gradId})`} />
        <rect width="320" height="180" fill={`url(#${glowId})`} />

        {/* Subtle architectural grid lines */}
        <g stroke={`hsl(${hue}, 60%, 75%)`} strokeOpacity="0.08" strokeWidth="0.75">
          <line x1="0" y1="45" x2="320" y2="45" />
          <line x1="0" y1="90" x2="320" y2="90" />
          <line x1="0" y1="135" x2="320" y2="135" />
          <line x1="80" y1="0" x2="80" y2="180" />
          <line x1="160" y1="0" x2="160" y2="180" />
          <line x1="240" y1="0" x2="240" y2="180" />
        </g>

        {/* Motif-specific vector artwork */}
        {video.motif === 'orbit' && (
          <g transform={`translate(${165 + shiftX}, ${90 + shiftY}) rotate(${rot})`}>
            <ellipse
              cx="0"
              cy="0"
              rx="105"
              ry="38"
              fill="none"
              stroke={`hsl(${hue2}, 85%, 72%)`}
              strokeOpacity="0.45"
              strokeWidth="1.25"
            />
            <ellipse
              cx="0"
              cy="0"
              rx="70"
              ry="24"
              transform="rotate(35)"
              fill="none"
              stroke={`hsl(${hue}, 80%, 78%)`}
              strokeOpacity="0.6"
              strokeWidth="1"
            />
            <circle cx="0" cy="0" r="20" fill={`hsl(${hue2}, 75%, 62%)`} fillOpacity="0.88" />
            <circle cx="76" cy="-24" r="5" fill="#f8fafc" fillOpacity="0.92" />
            <circle cx="-58" cy="18" r="3.5" fill={`hsl(${hue}, 90%, 82%)`} />
          </g>
        )}

        {video.motif === 'circuit' && (
          <g transform={`translate(${shiftX * 0.6}, ${shiftY * 0.6})`}>
            <path
              d="M36 42 H104 L126 64 H206 L232 42 H286 M42 132 H112 L138 106 H218 L244 132 H288 M72 90 H252"
              fill="none"
              stroke={`hsl(${hue2}, 82%, 68%)`}
              strokeOpacity="0.52"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <rect
              x="128"
              y="60"
              width="64"
              height="60"
              rx="8"
              fill={`hsl(${hue}, 50%, 16%)`}
              stroke={`hsl(${hue2}, 80%, 72%)`}
              strokeWidth="1.5"
            />
            <rect
              x="144"
              y="76"
              width="32"
              height="28"
              rx="4"
              fill={`hsl(${hue2}, 82%, 64%)`}
              fillOpacity="0.72"
            />
            <circle cx="104" cy="42" r="4" fill="#f8fafc" fillOpacity="0.85" />
            <circle cx="232" cy="42" r="4" fill="#f8fafc" fillOpacity="0.85" />
            <circle cx="138" cy="106" r="4" fill={`hsl(${hue}, 90%, 78%)`} />
          </g>
        )}

        {video.motif === 'grid' && (
          <g transform={`translate(${90 + shiftX * 0.5}, ${32 + shiftY * 0.4})`}>
            {[0, 1, 2, 3].map((row) =>
              [0, 1, 2, 3, 4].map((col) => {
                const active = (seed + row * 3 + col * 5) % 4 === 0;
                const accent = (seed + row + col) % 7 === 0;
                return (
                  <rect
                    key={`${row}-${col}`}
                    x={col * 30}
                    y={row * 28}
                    width="22"
                    height="20"
                    rx="3"
                    fill={
                      accent
                        ? `hsl(${hue2}, 82%, 66%)`
                        : active
                          ? `hsl(${hue}, 65%, 58%)`
                          : `hsl(${hue}, 40%, 30%)`
                    }
                    fillOpacity={accent ? 0.9 : active ? 0.52 : 0.25}
                  />
                );
              })
            )}
          </g>
        )}

        {video.motif === 'waves' && (
          <g transform={`translate(0, ${shiftY * 0.6})`}>
            {[0, 1, 2, 3, 4].map((idx) => {
              const yBase = 48 + idx * 20;
              const amp = 14 + ((seed + idx * 7) % 16);
              return (
                <path
                  key={idx}
                  d={`M 0 ${yBase} Q 80 ${yBase - amp} 160 ${yBase} T 320 ${yBase}`}
                  fill="none"
                  stroke={idx === 2 ? `hsl(${hue2}, 88%, 74%)` : `hsl(${hue}, 70%, 66%)`}
                  strokeOpacity={idx === 2 ? 0.88 : 0.35 + idx * 0.06}
                  strokeWidth={idx === 2 ? 2.4 : 1.3}
                />
              );
            })}
          </g>
        )}

        {video.motif === 'botanical' && (
          <g transform={`translate(${162 + shiftX * 0.7}, ${94 + shiftY * 0.5})`}>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) => (
              <ellipse
                key={angle}
                cx="0"
                cy="-36"
                rx="14"
                ry="34"
                transform={`rotate(${angle + (seed % 20)})`}
                fill={`hsl(${i % 2 === 0 ? hue : hue2}, 70%, 60%)`}
                fillOpacity={i % 2 === 0 ? 0.38 : 0.24}
                stroke={`hsl(${hue2}, 78%, 74%)`}
                strokeOpacity="0.45"
                strokeWidth="0.9"
              />
            ))}
            <circle cx="0" cy="0" r="10" fill={`hsl(${hue2}, 85%, 76%)`} fillOpacity="0.9" />
          </g>
        )}

        {video.motif === 'culinary' && (
          <g transform={`translate(${160 + shiftX * 0.5}, ${90 + shiftY * 0.4})`}>
            <circle
              cx="0"
              cy="0"
              r="58"
              fill="none"
              stroke={`hsl(${hue2}, 78%, 72%)`}
              strokeOpacity="0.42"
              strokeWidth="1.5"
            />
            <circle
              cx="0"
              cy="0"
              r="42"
              fill={`hsl(${hue}, 55%, 24%)`}
              stroke={`hsl(${hue}, 70%, 65%)`}
              strokeOpacity="0.55"
              strokeWidth="1"
            />
            <circle cx="-12" cy="-8" r="12" fill={`hsl(${hue2}, 82%, 62%)`} fillOpacity="0.82" />
            <circle cx="14" cy="10" r="16" fill={`hsl(${hue}, 75%, 54%)`} fillOpacity="0.65" />
            <path
              d="M -26 20 Q 0 -10 28 -18"
              fill="none"
              stroke="#fef3c7"
              strokeOpacity="0.72"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        )}

        {video.motif === 'arch' && (
          <g transform={`translate(${shiftX * 0.5}, ${shiftY * 0.4})`}>
            <path
              d="M 55 162 L 55 96 A 50 50 0 0 1 155 96 L 155 162"
              fill={`hsl(${hue}, 58%, 48%)`}
              fillOpacity="0.28"
              stroke={`hsl(${hue2}, 80%, 74%)`}
              strokeOpacity="0.72"
              strokeWidth="1.6"
            />
            <path
              d="M 115 162 L 115 84 A 55 55 0 0 1 225 84 L 225 162"
              fill={`hsl(${hue2}, 65%, 55%)`}
              fillOpacity="0.24"
              stroke="#f8fafc"
              strokeOpacity="0.55"
              strokeWidth="1.4"
            />
            <rect
              x="210"
              y="46"
              width="52"
              height="116"
              fill={`hsl(${hue}, 50%, 60%)`}
              fillOpacity="0.18"
              stroke={`hsl(${hue}, 72%, 75%)`}
              strokeOpacity="0.45"
              strokeWidth="1.1"
            />
          </g>
        )}

        {video.motif === 'cinema' && (
          <g>
            <rect
              x="44"
              y="32"
              width="232"
              height="116"
              rx="6"
              fill="none"
              stroke={`hsl(${hue2}, 75%, 72%)`}
              strokeOpacity="0.5"
              strokeWidth="1.4"
            />
            <polygon
              points={`44,148 160,${52 + shiftY * 0.5} 276,148`}
              fill={`hsl(${hue2}, 78%, 64%)`}
              fillOpacity="0.26"
            />
            <circle
              cx={160 + shiftX * 0.6}
              cy={82 + shiftY * 0.4}
              r="24"
              fill={`hsl(${hue2}, 85%, 72%)`}
              fillOpacity="0.76"
            />
            <line
              x1="44"
              y1="54"
              x2="276"
              y2="54"
              stroke="#f8fafc"
              strokeOpacity="0.16"
              strokeDasharray="4 4"
            />
            <line
              x1="44"
              y1="126"
              x2="276"
              y2="126"
              stroke="#f8fafc"
              strokeOpacity="0.16"
              strokeDasharray="4 4"
            />
          </g>
        )}

        {/* Scrim along bottom for duration contrast */}
        <linearGradient id={`scrim-${video.id}`} x1="0%" y1="60%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0f172a" stopOpacity="0" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.72" />
        </linearGradient>
        <rect width="320" height="180" fill={`url(#scrim-${video.id})`} />
      </svg>

      {/* Center play icon on hover */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-950/75 text-white backdrop-blur-xs">
          <Play className="h-4 w-4 fill-current translate-x-0.5" />
        </div>
      </div>

      {/* Duration stamp */}
      <span
        className={`absolute bottom-2 right-2 rounded bg-slate-950/85 px-1.5 py-0.5 font-mono font-medium text-white tabular-nums ${
          compact ? 'text-[10px]' : 'text-[11px]'
        }`}
      >
        {video.duration}
      </span>
    </div>
  );
};
