"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { getTournamentData, playMatch } from "@/lib/tournament";
import Bracket from "@/components/Bracket";
import {
  Trophy,
  ArrowLeft,
  RefreshCw,
  Play,
  Star,
} from "lucide-react";

type Tournament = {
  id: string;
  name: string;
  status: string;
  team_count: number;
};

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

export default function TournamentPage() {
  const params = useParams();
  const id = params.id as string;

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loadingMatch, setLoadingMatch] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [champion, setChampion] = useState<Team | null>(null);

  const fetchData = useCallback(async () => {
    const { tournament, teams, matches } = await getTournamentData(id);
    setTournament(tournament);
    setTeams(teams || []);
    setMatches(matches || []);

    if (tournament?.status === "finished" && matches) {
      const maxRound = Math.max(...matches.map((m: Match) => m.round));
      const finalMatch = matches.find(
        (m: Match) => m.round === maxRound && m.status === "played"
      );
      if (finalMatch?.winner_id) {
        const champ = (teams || []).find((t: Team) => t.id === finalMatch.winner_id);
        setChampion(champ || null);
      }
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handlePlayMatch = async (matchId: string) => {
    setLoadingMatch(matchId);
    try {
      await playMatch(matchId);
      await fetchData();
    } catch (e: any) {
      alert(e.message || "Erro ao simular partida");
    } finally {
      setLoadingMatch(null);
    }
  };

  const handlePlayAll = async () => {
    const pending = matches.filter(
      (m) => m.status === "pending" && m.team_a_id && m.team_b_id
    );
    for (const match of pending) {
      setLoadingMatch(match.id);
      await playMatch(match.id);
    }
    await fetchData();
    setLoadingMatch(null);
  };

  const pendingCount = matches.filter(
    (m) => m.status === "pending" && m.team_a_id && m.team_b_id
  ).length;

  if (!tournament) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gold animate-pulse font-display text-2xl tracking-widest">
          Carregando...
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen px-4 py-10">
      <div className="max-w-screen-xl mx-auto">
        {/* Nav */}
        <div className="flex items-center justify-between mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-green-300/50 hover:text-gold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Torneios
          </Link>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="text-green-300/40 hover:text-gold transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center gap-4 mb-2">
            <Trophy className="w-8 h-8 text-gold" />
            <h1 className="font-display text-5xl md:text-6xl text-gold tracking-wider">
              {tournament.name.toUpperCase()}
            </h1>
          </div>
          <div className="flex items-center gap-4 ml-12">
            <span className="text-green-300/50 text-sm">
              {tournament.team_count} times •{" "}
              {matches.filter((m) => m.status === "played").length} jogos realizados
            </span>
            {tournament.status === "ongoing" && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-green-400/10 text-green-400 border border-green-400/20">
                Em andamento
              </span>
            )}
            {tournament.status === "finished" && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-gold/10 text-gold border border-gold/20">
                Finalizado
              </span>
            )}
          </div>
        </div>

        {/* Champion banner */}
        {champion && (
          <div className="mb-10 p-6 rounded-2xl border border-gold/40 bg-gold/5 flex items-center gap-5 animate-fade-in">
            <div className="w-16 h-16 rounded-full bg-gold/20 border-2 border-gold/50 flex items-center justify-center text-3xl">
              {champion.emoji}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Star className="w-4 h-4 text-gold" />
                <span className="text-gold/70 text-sm uppercase tracking-widest font-medium">
                  Campeão
                </span>
              </div>
              <h2 className="font-display text-4xl text-gold tracking-wider">
                {champion.name.toUpperCase()}
              </h2>
            </div>
            <div className="ml-auto text-5xl">🏆</div>
          </div>
        )}

        {/* Action buttons */}
        {tournament.status === "ongoing" && pendingCount > 0 && (
          <div className="mb-6 flex gap-3">
            <button
              onClick={handlePlayAll}
              disabled={!!loadingMatch}
              className="btn-gold px-6 py-3 rounded-xl font-display tracking-widest uppercase flex items-center gap-2"
            >
              <Play className="w-4 h-4" />
              Simular Rodada ({pendingCount} jogos)
            </button>
          </div>
        )}

        {/* Bracket */}
        {matches.length > 0 ? (
          <div className="bg-white/3 border border-white/10 rounded-2xl p-6">
            <Bracket
              matches={matches}
              teams={teams}
              onPlayMatch={handlePlayMatch}
              loading={loadingMatch}
            />
          </div>
        ) : (
          <div className="text-center py-20 text-green-300/20">
            <Trophy className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p>Torneio em configuração...</p>
          </div>
        )}
      </div>
    </main>
  );
}
