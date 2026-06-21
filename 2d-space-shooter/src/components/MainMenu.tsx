import { Trophy, Wrench, Volume2, VolumeX, Play, Coins, Sparkles, HelpCircle } from 'lucide-react';

interface MainMenuProps {
  credits: number;
  highestScore: number;
  onStartGame: () => void;
  onOpenUpgrades: () => void;
  onOpenHighScores: () => void;
  isMuted: boolean;
  onMuteToggle: () => void;
}

export default function MainMenu({
  credits,
  highestScore,
  onStartGame,
  onOpenUpgrades,
  onOpenHighScores,
  isMuted,
  onMuteToggle,
}: MainMenuProps) {
  return (
    <div
      id="main-lobby-panel"
      className="flex flex-col items-center justify-between w-full h-full bg-zinc-950 text-zinc-100 p-6 md:p-8 select-none overflow-y-auto"
    >
      {/* Top Bar inside the lobby */}
      <div id="lobby-topbar" className="flex justify-between items-center w-full max-w-xl">
        <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800/80 rounded-full px-4 py-1.5 shadow-md">
          <Coins className="w-4 h-4 text-amber-400 fill-amber-400/20" />
          <span className="text-xs font-bold font-mono text-zinc-300">
            {credits.toLocaleString()} <span className="text-amber-500">CR</span>
          </span>
        </div>

        <button
          onClick={onMuteToggle}
          className="p-2.5 rounded-full bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-zinc-500" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
        </button>
      </div>

      {/* Main title centering */}
      <div id="lobby-brand" className="flex flex-col items-center text-center my-auto max-w-sm px-4">
        {/* Animated Spaceship Glyph */}
        <div className="relative mb-5 flex items-center justify-center p-5 bg-gradient-to-b from-cyan-500/10 to-transparent border border-cyan-500/20 rounded-2xl shadow-[0_0_20px_rgba(34,211,238,0.15)] animate-bounce">
          <Play className="w-10 h-10 text-cyan-400 fill-cyan-400/10 rotate-270" />
          <Sparkles className="w-5 h-5 text-emerald-400 absolute -top-1 -right-1" />
        </div>

        <h1 className="text-4xl md:text-5xl font-black font-sans tracking-tighter leading-none bg-clip-text text-transparent bg-gradient-to-b from-zinc-100 to-zinc-400">
          NEON SKIRMISH
        </h1>
        <p className="text-xs text-gradient bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 via-emerald-400 to-teal-400 font-mono tracking-widest font-black uppercase mt-1 mb-3">
          2D Vector Space Arcade
        </p>
        <p className="text-xs text-zinc-500 max-w-[280px] leading-relaxed font-sans mt-1">
          Fly through retro sector gridlines. Evade magenta energy fire, sweep up golden alloys, and upgrade your hull!
        </p>

        {/* Highest Score callout */}
        {highestScore > 0 && (
          <div className="mt-4 flex items-center gap-1.5 bg-zinc-950 px-3 py-1 rounded-full border border-zinc-850">
            <Trophy className="w-3.5 h-3.5 text-amber-500" />
            <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wider">
              PERSONAL RECORD: <span className="text-amber-300">{highestScore.toLocaleString()}</span>
            </span>
          </div>
        )}
      </div>

      {/* Core action buttons panel */}
      <div id="lobby-actions" className="flex flex-col gap-3 w-full max-w-xs md:max-w-sm mb-4">
        <button
          onClick={onStartGame}
          className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white rounded-xl text-xs font-bold font-mono tracking-widest uppercase transition-all shadow-md active:scale-98 cursor-pointer hover:shadow-[0_0_20px_rgba(6,182,212,0.35)] flex items-center justify-center gap-1.5"
        >
          <Play className="w-4 h-4 fill-white" />
          LAUNCH MISSION
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onOpenUpgrades}
            className="py-3 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-100 rounded-xl text-xs font-bold font-mono tracking-wide uppercase transition-all shadow-md active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Wrench className="w-3.5 h-3.5 text-amber-400" />
            HANGAR
          </button>
          
          <button
            onClick={onOpenHighScores}
            className="py-3 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-100 rounded-xl text-xs font-bold font-mono tracking-wide uppercase transition-all shadow-md active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Trophy className="w-3.5 h-3.5 text-cyan-400" />
            LEADERBOARD
          </button>
        </div>
      </div>

      {/* Retro manual instruction card */}
      <div id="lobby-controls-help" className="flex flex-col bg-zinc-900/40 border border-zinc-900 py-3.5 px-5 rounded-2xl max-w-xs md:max-w-sm w-full text-center">
        <span className="text-[9px] text-zinc-500 font-mono tracking-widest flex items-center justify-center gap-1 uppercase mb-1.5">
          <HelpCircle className="w-3 h-3 text-cyan-500" />
          FLIGHT MANUAL
        </span>
        <div className="flex justify-around items-center">
          <div className="flex flex-col">
            <span className="text-[11px] font-bold text-zinc-300 font-mono text-center">KEYBOARD</span>
            <span className="text-[9px] text-zinc-500 font-mono text-center">W, A, S, D / Arrows</span>
          </div>
          <div className="w-px h-6 bg-zinc-850" />
          <div className="flex flex-col">
            <span className="text-[11px] font-bold text-zinc-300 font-mono text-center">MOUSE / TOUCH</span>
            <span className="text-[9px] text-zinc-500 font-mono text-center">Drag / Move Pointer</span>
          </div>
        </div>
      </div>
    </div>
  );
}
