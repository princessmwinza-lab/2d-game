import { Trophy, ChevronLeft, Trash2, Calendar, Target, Shield } from 'lucide-react';
import { ScoreRecord } from '../types';

interface HighScoresViewProps {
  highScores: ScoreRecord[];
  onBack: () => void;
  onClearScores: () => void;
}

export default function HighScoresView({
  highScores,
  onBack,
  onClearScores,
}: HighScoresViewProps) {
  // Sort scores to be absolutely sure they are ranked correctly
  const rankedScores = [...highScores].sort((a, b) => b.score - a.score).slice(0, 10);

  return (
    <div
      id="highscores-container"
      className="flex flex-col w-full h-full bg-zinc-950 text-zinc-100 p-6 md:p-8 overflow-y-auto"
    >
      <div id="highscores-header" className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-800 pb-6 mb-8 max-w-4xl mx-auto w-full">
        <div className="flex flex-col">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-zinc-400 hover:text-white text-xs font-mono font-semibold tracking-wider transition-colors mb-2 cursor-pointer w-fit"
          >
            <ChevronLeft className="w-4 h-4" />
            RETURN TO SECTOR
          </button>
          <h1 className="text-2xl md:text-3xl font-black font-sans tracking-tight flex items-center gap-2">
            <Trophy className="w-7 h-7 text-amber-400" />
            SECTOR LEADERBOARD
          </h1>
          <p className="text-xs text-zinc-500 font-mono mt-1">
            RECORDED ACE PILOTS CONQUERING THE DARK VOID
          </p>
        </div>

        {rankedScores.length > 0 && (
          <button
            onClick={() => {
              if (confirm('Are you absolutely sure you want to scrub all flight logs? This cannot be undone.')) {
                onClearScores();
              }
            }}
            className="flex items-center gap-1.5 bg-zinc-900/60 border border-red-900/40 hover:border-red-600/50 text-xs font-mono px-3.5 py-2 text-red-400 rounded-lg hover:bg-zinc-800/80 hover:text-red-300 transition-all cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            RESET LOGS
          </button>
        )}
      </div>

      <div className="max-w-4xl mx-auto w-full flex-grow flex flex-col justify-start">
        {rankedScores.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 border border-dashed border-zinc-805 rounded-2xl bg-zinc-900/20 my-auto">
            <Trophy className="w-12 h-12 text-zinc-700 mb-3" />
            <h3 className="text-sm font-semibold text-zinc-400 font-mono">NO FLIGHT LOGS FOUND</h3>
            <p className="text-xs text-zinc-500 text-center max-w-xs mt-1">
              Complete your first skirmish, destroy alien scouts, and submit your core statistics to seal your legacy!
            </p>
          </div>
        ) : (
          <div className="bg-zinc-900 border border-zinc-800/80 rounded-2xl overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-sans">
                <thead>
                  <tr className="border-b border-zinc-850 bg-zinc-950/50 text-zinc-500 text-[10px] font-mono tracking-widest uppercase">
                    <th className="py-4 px-5 text-center w-16">RANK</th>
                    <th className="py-4 px-4">CALLSIGN</th>
                    <th className="py-4 px-4 text-center">ELITE KILLS</th>
                    <th className="py-4 px-4 text-center">PEAK COMBO</th>
                    <th className="py-4 px-4 text-right pr-6 md:pr-10">SCORE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850/55">
                  {rankedScores.map((score, index) => {
                    const isTop1 = index === 0;
                    const isTop2 = index === 1;
                    const isTop3 = index === 2;

                    return (
                      <tr
                        key={index}
                        className={`hover:bg-zinc-850/30 transition-colors ${
                          isTop1 ? 'bg-gradient-to-r from-amber-500/5 to-transparent' : ''
                        }`}
                      >
                        {/* Rank Badge */}
                        <td className="py-4 px-5 text-center">
                          <div className="flex items-center justify-center">
                            {isTop1 ? (
                              <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs font-bold font-mono flex items-center justify-center shadow-[0_0_8px_rgba(245,158,11,0.2)]">
                                1ST
                              </div>
                            ) : isTop2 ? (
                              <div className="w-7 h-7 rounded-lg bg-zinc-350/10 text-zinc-300 border border-zinc-300/30 text-xs font-bold font-mono flex items-center justify-center">
                                2ND
                              </div>
                            ) : isTop3 ? (
                              <div className="w-7 h-7 rounded-lg bg-amber-700/10 text-amber-600 border border-amber-700/30 text-xs font-bold font-mono flex items-center justify-center">
                                3RD
                              </div>
                            ) : (
                              <span className="font-mono text-zinc-400 text-xs font-semibold">
                                {index + 1}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Callsign name */}
                        <td className="py-4 px-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-sm tracking-tight text-white font-mono flex items-center gap-1.5">
                              {score.name}
                              {isTop1 && (
                                <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                              )}
                            </span>
                            <span className="text-[10px] text-zinc-500 font-mono mt-0.5 flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-zinc-650" />
                              {score.date}
                            </span>
                          </div>
                        </td>

                        {/* elites killed */}
                        <td className="py-4 px-4 text-center">
                          <span className="text-xs font-semibold font-mono text-zinc-300 inline-flex items-center gap-1">
                            <Target className="w-3 h-3 text-emerald-500" />
                            {score.bossesKilled}
                          </span>
                        </td>

                        {/* multiplier speed */}
                        <td className="py-4 px-4 text-center">
                          <span className="text-xs font-bold font-mono text-zinc-300">
                            {score.maxMultiplier}x
                          </span>
                        </td>

                        {/* Absolute score */}
                        <td className="py-4 px-4 text-right pr-6 md:pr-10">
                          <span className={`font-mono text-sm md:text-base font-black tracking-tight ${
                            isTop1 ? 'text-amber-400 text-glow-amber' : 'text-zinc-200'
                          }`}>
                            {score.score.toLocaleString()}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
