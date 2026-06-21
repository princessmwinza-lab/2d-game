import { Coins, ChevronLeft, Shield, Zap, Flame, MoveUp, CheckCircle, Crosshair } from 'lucide-react';
import { PermanentUpgrade } from '../types';

interface UpgradesViewProps {
  upgrades: PermanentUpgrade[];
  credits: number;
  onPurchaseUpgrade: (id: string) => void;
  onBack: () => void;
}

export default function UpgradesView({
  upgrades,
  credits,
  onPurchaseUpgrade,
  onBack,
}: UpgradesViewProps) {
  // Helper to map upgrade icons
  const getUpgradeIcon = (id: string) => {
    switch (id) {
      case 'health':
        return <Shield className="w-5 h-5 text-rose-400" />;
      case 'firerate':
        return <Flame className="w-5 h-5 text-amber-400" />;
      case 'damage':
        return <Crosshair className="w-5 h-5 text-teal-400" />;
      case 'magnet':
        return <MoveUp className="w-5 h-5 text-cyan-400" />;
      default:
        return <Zap className="w-5 h-5 text-blue-400" />;
    }
  };

  // Helper to get color theme of upgrade card
  const getThemeColor = (id: string) => {
    switch (id) {
      case 'health':
        return 'border-rose-500/10 hover:border-rose-500/40 focus:ring-rose-500/30';
      case 'firerate':
        return 'border-amber-500/10 hover:border-amber-500/40 focus:ring-amber-500/30';
      case 'damage':
        return 'border-teal-500/10 hover:border-teal-500/40 focus:ring-teal-500/30';
      case 'magnet':
        return 'border-cyan-500/10 hover:border-cyan-500/40 focus:ring-cyan-500/30';
      default:
        return 'border-blue-500/10 hover:border-blue-500/40 focus:ring-blue-500/30';
    }
  };

  return (
    <div
      id="upgrades-container"
      className="flex flex-col w-full h-full bg-zinc-950 text-zinc-100 p-6 md:p-8 overflow-y-auto"
    >
      {/* Top action row */}
      <div id="upgrades-header" className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-800 pb-6 mb-8">
        <div className="flex flex-col">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-zinc-400 hover:text-white text-xs font-mono font-semibold tracking-wider transition-colors mb-2 cursor-pointer w-fit"
          >
            <ChevronLeft className="w-4 h-4" />
            RETURN TO COMMAND
          </button>
          <h1 className="text-2xl md:text-3xl font-black font-sans tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-zinc-100 to-zinc-400">
            HANGAR DECK UPGRADES
          </h1>
          <p className="text-xs text-zinc-500 font-mono mt-1">
            UPGRADE HULL STATS TO ENHANCE COMBAT CAPABILITIES
          </p>
        </div>

        {/* Floating bank account credits */}
        <div id="upgrades-credit-badge" className="flex items-center gap-2 bg-gradient-to-r from-amber-500/10 to-transparent border border-amber-500/30 px-5 py-2.5 rounded-xl">
          <Coins className="w-5 h-5 text-amber-400 fill-amber-400/25 animate-pulse" />
          <div className="flex flex-col leading-none">
            <span className="text-[10px] text-zinc-400 font-mono tracking-wider">AVAILABLE RESERVE</span>
            <span className="text-lg md:text-xl font-bold font-mono text-amber-300">
              {credits.toLocaleString()} <span className="text-xs font-medium text-amber-400">CR</span>
            </span>
          </div>
        </div>
      </div>

      {/* Upgrades List Grid */}
      <div id="upgrades-grid" className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl mx-auto w-full flex-grow">
        {upgrades.map((upgrade) => {
          const isMax = upgrade.level >= upgrade.maxLevel;
          const canAfford = credits >= upgrade.cost;

          return (
            <div
              key={upgrade.id}
              id={`upgrade-card-${upgrade.id}`}
              className={`flex flex-col justify-between bg-zinc-900 border ${getThemeColor(upgrade.id)} rounded-2xl p-5 md:p-6 transition-all duration-300 shadow-xl`}
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex gap-3.5 items-start">
                  <div className="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800 flex items-center justify-center shrink-0">
                    {getUpgradeIcon(upgrade.id)}
                  </div>
                  <div>
                    <h3 className="text-base md:text-lg font-bold text-white tracking-tight leading-snug">
                      {upgrade.name}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1 pr-2 leading-relaxed font-sans">
                      {upgrade.description}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end shrink-0">
                  <span className="text-[10px] text-zinc-500 font-mono tracking-wider">LEVEL</span>
                  <span className="text-lg md:text-xl font-black font-mono text-zinc-300">
                    {upgrade.level} <span className="text-xs text-zinc-600 font-normal">/ {upgrade.maxLevel}</span>
                  </span>
                </div>
              </div>

              {/* Progress Level Indicators */}
              <div id="upgrade-tiers" className="mb-6">
                <div className="flex gap-1.5 h-2 w-full">
                  {Array.from({ length: upgrade.maxLevel }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-full flex-grow rounded-sm transition-all duration-300 ${
                        i < upgrade.level
                          ? upgrade.id === 'health'
                            ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.4)]'
                            : upgrade.id === 'firerate'
                            ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.4)]'
                            : upgrade.id === 'damage'
                            ? 'bg-teal-400 shadow-[0_0_8px_rgba(45,212,191,0.4)]'
                            : 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.4)]'
                          : 'bg-zinc-850 border border-zinc-800'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Action purchase option */}
              <div className="flex items-center justify-between gap-4 pt-3 border-t border-zinc-850 mt-auto">
                <div className="flex flex-col">
                  {!isMax ? (
                    <>
                      <span className="text-[10px] text-zinc-500 font-mono">INSTALL COST</span>
                      <span className="text-base font-bold font-mono text-amber-300">
                        {upgrade.cost} <span className="text-xs font-normal text-amber-500">CR</span>
                      </span>
                    </>
                  ) : (
                    <span className="text-xs font-bold text-gradient bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-teal-400 font-mono flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                      FULLY OPTIMIZED
                    </span>
                  )}
                </div>

                <button
                  disabled={isMax || !canAfford}
                  onClick={() => onPurchaseUpgrade(upgrade.id)}
                  className={`px-5 py-2 rounded-xl text-xs font-bold font-mono tracking-wider transition-all cursor-pointer ${
                    isMax
                      ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-transparent'
                      : canAfford
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-zinc-950 shadow-md active:scale-95 hover:shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                      : 'bg-zinc-850 text-zinc-500 border border-zinc-800 hover:border-zinc-700 cursor-not-allowed'
                  }`}
                >
                  {isMax ? 'COMPLETED' : canAfford ? 'UPGRADE CORE' : 'LACK CREDITS'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer warning */}
      <div className="text-center mt-10 max-w-md mx-auto">
        <p className="text-[10px] text-zinc-500 font-mono leading-relaxed uppercase tracking-wider">
          SYSTEM NOTICE: ALL STATISTICAL BUFFS ARE INSTANTLY PERSISTED TO THE SHIP'S ONBOARD DISK FOR FUTURE ENGAGEMENTS.
        </p>
      </div>
    </div>
  );
}
