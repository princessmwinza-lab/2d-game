import { Heart, Shield, Zap, Coins, Pause, Play, Volume2, VolumeX, Sparkles } from 'lucide-react';

interface HUDProps {
  health: number;
  maxHealth: number;
  shield: number;
  score: number;
  credits: number;
  multiplier: number;
  comboStreak: number;
  weaponType: string;
  weaponCooldown: number;
  isPaused: boolean;
  onPauseToggle: () => void;
  isMuted: boolean;
  onMuteToggle: () => void;
}

export default function HUD({
  health,
  maxHealth,
  shield,
  score,
  credits,
  multiplier,
  comboStreak,
  weaponType,
  weaponCooldown,
  isPaused,
  onPauseToggle,
  isMuted,
  onMuteToggle,
}: HUDProps) {
  // Safe percentage builders
  const healthPercent = Math.max(0, Math.min(100, (health / maxHealth) * 100));
  const shieldPercent = Math.max(0, Math.min(100, (shield / 180) * 100)); // Assuming 180 frames max shield
  const weaponPercent = Math.max(0, Math.min(100, (weaponCooldown / 300) * 100)); // Assuming 300 frames weapon buff

  return (
    <div id="game-hud-container" className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 md:p-6 select-none font-sans z-10">
      {/* Top HUD bar */}
      <div id="hud-top-bar" className="flex justify-between items-start w-full">
        {/* Left side: HP, Shield & Weapon Status */}
        <div id="hud-vitals" className="flex flex-col gap-2.5 max-w-[260px] md:max-w-xs pointer-events-auto">
          {/* Hull Integrity (Health) */}
          <div id="hud-health-module" className="flex flex-col gap-1">
            <div className="flex justify-between items-center text-[11px] font-mono text-zinc-400 tracking-wider">
              <span className="flex items-center gap-1">
                <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 animate-pulse" />
                HULL INTEGRITY
              </span>
              <span className="font-bold text-rose-400 font-mono">{health} / {maxHealth}</span>
            </div>
            <div className="w-48 md:w-56 h-3 bg-zinc-950/80 rounded-full border border-zinc-700/50 p-0.5 overflow-hidden">
              <div
                id="hud-health-fill"
                className="h-full bg-gradient-to-r from-red-600 to-rose-400 rounded-full transition-all duration-300 shadow-[0_0_8px_rgba(244,63,94,0.6)]"
                style={{ width: `${healthPercent}%` }}
              />
            </div>
          </div>

          {/* Shield Status */}
          <div id="hud-shield-module" className="flex flex-col gap-1">
            <div className="flex justify-between items-center text-[11px] font-mono text-zinc-400 tracking-wider">
              <span className="flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-cyan-400 fill-cyan-400/35" />
                DEFLECTOR SHIELDS
              </span>
              <span className="font-bold text-cyan-400 font-mono">{shield > 0 ? 'ACTIVE' : 'OFFLINE'}</span>
            </div>
            <div className="w-48 md:w-56 h-3 bg-zinc-950/80 rounded-full border border-zinc-700/50 p-0.5 overflow-hidden">
              <div
                id="hud-shield-fill"
                className="h-full bg-gradient-to-r from-cyan-600 to-teal-400 rounded-full transition-all duration-300 shadow-[0_0_8px_rgba(34,211,238,0.6)]"
                style={{ width: shield > 0 ? `${shieldPercent}%` : '0%' }}
              />
            </div>
          </div>

          {/* active temporary weapon status */}
          {weaponType !== 'SINGLE' && weaponCooldown > 0 && (
            <div id="hud-weapon-module" className="flex flex-col gap-1 mt-1 animate-bounce">
              <div className="flex justify-between items-center text-[10px] font-mono text-amber-400 font-bold tracking-widest">
                <span className="flex items-center gap-1">
                  <Zap className="w-3 h-3 text-amber-400 fill-amber-400/40" />
                  {weaponType} CODES ENGAGED
                </span>
                <span>{Math.ceil(weaponCooldown / 60)}s</span>
              </div>
              <div className="w-48 md:w-56 h-1.5 bg-zinc-950/85 rounded-full border border-amber-600/30 overflow-hidden">
                <div
                  id="hud-weapon-fill"
                  className="h-full bg-amber-400 rounded-full shadow-[0_0_6px_rgba(251,191,36,0.6)]"
                  style={{ width: `${weaponPercent}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Right side: Score, Multiplier, Settings */}
        <div id="hud-achievements" className="flex flex-col items-end gap-1.5 text-right pointer-events-auto">
          {/* Main Score readout */}
          <div className="flex flex-col">
            <span className="text-[10px] text-zinc-400 font-mono tracking-widest">CURRENT SCORE</span>
            <span className="text-2xl md:text-3xl font-mono font-black tracking-tight text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.25)]">
              {score.toLocaleString()}
            </span>
          </div>

          {/* Credits tally */}
          <div className="flex items-center gap-1.5 bg-zinc-950/60 px-3 py-1 rounded-full border border-zinc-800/80 shadow-md">
            <Coins className="w-3.5 h-3.5 text-amber-400 fill-amber-400/20" />
            <span className="text-xs md:text-sm font-bold font-mono text-zinc-200">
              {credits} <span className="text-amber-400">CR</span>
            </span>
          </div>

          {/* Audio controls & Pause */}
          <div className="flex items-center gap-2 mt-2">
            <button
              id="hud-btn-mute"
              onClick={onMuteToggle}
              className="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-800/80 text-zinc-300 transition-colors pointer-events-auto cursor-pointer"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-zinc-500" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
            </button>
            <button
              id="hud-btn-pause"
              onClick={onPauseToggle}
              className="px-3.5 py-2 rounded-lg bg-zinc-900/80 border border-zinc-800 hover:border-cyan-600/50 hover:bg-zinc-800/80 text-zinc-100 transition-all font-mono text-xs flex items-center gap-1.5 pointer-events-auto cursor-pointer"
            >
              {isPaused ? <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400/20" /> : <Pause className="w-3.5 h-3.5 text-amber-400" />}
              <span>{isPaused ? 'RESUME' : 'PAUSE'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom HUD: Dynamic Combo alert */}
      <div id="hud-bottom-bar" className="flex justify-center items-end w-full">
        {comboStreak >= 3 && (
          <div
            id="hud-combo-alert"
            className="flex flex-col items-center bg-zinc-950/70 py-2 px-5 rounded-xl border border-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.15)] animate-bounce"
          >
            <span className="text-[10px] text-zinc-400 font-mono tracking-widest flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-cyan-400" />
              STREAK COMBO
            </span>
            <span className="text-xl md:text-2xl font-black font-mono text-gradient bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-indigo-400 tracking-wider">
              {multiplier}x MULTIPLIER
            </span>
            <span className="text-[9px] text-zinc-500 font-mono mt-0.5">({comboStreak} kills without damage)</span>
          </div>
        )}
      </div>
    </div>
  );
}
