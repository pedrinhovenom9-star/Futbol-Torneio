"use client";

import { getRoundName } from "@/lib/tournament";

type Team = { id: string; name: string; emoji: string };
type Match = {
  id: string;
  round: number;
  position: number;
  team_a_id: string | null;
  team_b_id: string | null;
  score_a: number | null;
  score_b: number | null;
  winner_id: string | null;
  status: string;
  penalties_a?: number | null;
  penalties_b?: number | null;
};

interface BracketProps {
  matches: Match[];
  teams: Team[];
  onPlayMatch: (matchId: string) => void;
  loading: string | null;
}

function TeamSlot({
  team,
  score,
  isWinner,
  isPending,
  penalties,
}: {
  team?: Team;
  score: number | null;
  isWinner: boolean;
  isPending: boolean;
  penalties?: number | null;
}) {
  return (
    <div
      className={`flex items-center justify-between px-3 py-2 transition-all ${
        isWinner ? "bg-gold/10" : isPending ? "" : "opacity-40"
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-base flex-shrink-0">{team?.emoji || "❓"}</span>
        <span
          className={`text-sm font-medium truncate ${
            isWinner ? "text-gold" : "text-white/80"
          }`}
        >
          {team?.name || "A definir"}
        </span>
      </div>
      <div className="flex items-center gap-1 flex-shrink-0 ml-2">
        {penalties != null && (
          <span className="text-xs text-gold/50">({penalties})</span>
        )}
        <span
          className={`text-sm font-bold min-w-[20px] text-center ${
            isWinner ? "text-gold" : "text-white/50"
          }`}
        >
          {score ?? "-"}
        </span>
      </div>
    </div>
  );
}

function MatchCard({
  match,
  teams,
  onPlay,
  loading,
  totalRounds,
}: {
  match: Match;
  teams: Team[];
  onPlay: () => void;
  loading: boolean;
  totalRounds: number;
}) {
  const teamA = teams.find((t) => t.id === match.team_a_id);
  const teamB = teams.find((t) => t.id === match.team_b_id);
  const played = match.status === "played";
  const canPlay = !played && match.team_a_id && match.team_b_id;

  return (
    <div
      className={`w-56 rounded-xl border overflow-hidden transition-all ${
        played
          ? "border-gold/20 bg-pitch-mid"
          : canPlay
          ? "border-white/20 bg-white/5 hover:border-gold/30"
          : "border-white/10 bg-white/3 opacity-60"
      }`}
    >
      <div className="divide-y divide-white/10">
        <TeamSlot
          team={teamA}
          score={match.score_a}
          isWinner={played && match.winner_id === match.team_a_id}
          isPending={!played}
          penalties={match.penalties_a}
        />
        <TeamSlot
          team={teamB}
          score={match.score_b}
          isWinner={played && match.winner_id === match.team_b_id}
          isPending={!played}
          penalties={match.penalties_b}
        />
      </div>

      {canPlay && (
        <button
          onClick={onPlay}
          disabled={loading}
          className="w-full py-2 text-xs font-bold uppercase tracking-widest bg-gold/10 hover:bg-gold/20 text-gold transition-colors"
        >
          {loading ? "⚡ Simulando..." : "▶ Jogar"}
        </button>
      )}

      {played && (
        <div className="py-1 text-center text-xs text-gold/40 uppercase tracking-widest">
          Finalizado
        </div>
      )}
    </div>
  );
}

export default function Bracket({ matches, teams, onPlayMatch, loading }: BracketProps) {
  const maxRound = Math.max(...matches.map((m) => m.round));
  const totalRounds = maxRound + 1;

  const rounds = Array.from({ length: totalRounds }, (_, r) =>
    matches.filter((m) => m.round === r).sort((a, b) => a.position - b.position)
  );

  return (
    <div className="overflow-x-auto pb-6">
      <div className="flex gap-8 min-w-max px-2">
        {rounds.map((roundMatches, roundIndex) => (
          <div key={roundIndex} className="flex flex-col">
            <div className="text-center mb-4">
              <span className="font-display text-lg tracking-widest text-gold/70 uppercase">
                {getRoundName(roundIndex, maxRound)}
              </span>
            </div>
            <div className="flex flex-col justify-around flex-1 gap-4">
              {roundMatches.map((match) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  teams={teams}
                  onPlay={() => onPlayMatch(match.id)}
                  loading={loading === match.id}
                  totalRounds={totalRounds}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
