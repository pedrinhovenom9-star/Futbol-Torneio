"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { startTournament } from "@/lib/tournament";
import {
  Trophy,
  ArrowLeft,
  Plus,
  Trash2,
  Play,
  Shield,
  CheckCircle,
} from "lucide-react";

const TEAM_EMOJIS = ["⚽", "🦁", "🐯", "🦅", "🐺", "🦊", "🐻", "🦈", "🐉", "🦂", "🦁", "🦜", "🐆", "🦓", "🐊", "🦬"];

const VALID_SIZES = [8, 16, 32];

type Team = { name: string; emoji: string };

export default function NewTournamentPage() {
  const router = useRouter();
  const [step, setStep] = useState<"info" | "teams">("info");
  const [tournamentName, setTournamentName] = useState("");
  const [tournamentId, setTournamentId] = useState<string | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [newTeamName, setNewTeamName] = useState("");
  const [selectedEmoji, setSelectedEmoji] = useState("⚽");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCreateTournament = async () => {
    if (!tournamentName.trim()) {
      setError("Digite o nome do torneio");
      return;
    }
    setLoading(true);
    try {
      const { data, error: err } = await supabase
        .from("tournaments")
        .insert({ name: tournamentName.trim(), status: "setup", team_count: 0 })
        .select()
        .single();
      if (err) throw err;
      setTournamentId(data.id);
      setStep("teams");
    } catch (e: any) {
      setError(e.message || "Erro ao criar torneio");
    } finally {
      setLoading(false);
    }
  };

  const handleAddTeam = async () => {
    if (!newTeamName.trim()) {
      setError("Digite o nome do time");
      return;
    }
    if (teams.find((t) => t.name.toLowerCase() === newTeamName.toLowerCase())) {
      setError("Já existe um time com esse nome");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await supabase.from("teams").insert({
        tournament_id: tournamentId,
        name: newTeamName.trim(),
        emoji: selectedEmoji,
      });
      setTeams([...teams, { name: newTeamName.trim(), emoji: selectedEmoji }]);
      setNewTeamName("");
      setSelectedEmoji(TEAM_EMOJIS[Math.floor(Math.random() * TEAM_EMOJIS.length)]);
    } catch (e: any) {
      setError(e.message || "Erro ao adicionar time");
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveTeam = async (index: number) => {
    const team = teams[index];
    const { data } = await supabase
      .from("teams")
      .select("id")
      .eq("tournament_id", tournamentId)
      .eq("name", team.name)
      .single();
    if (data) await supabase.from("teams").delete().eq("id", data.id);
    setTeams(teams.filter((_, i) => i !== index));
  };

  const isValidSize = VALID_SIZES.includes(teams.length);

  const handleStartTournament = async () => {
    if (!isValidSize) {
      setError(`O torneio precisa ter ${VALID_SIZES.join(", ")} times`);
      return;
    }
    setLoading(true);
    try {
      await startTournament(tournamentId!);
      router.push(`/tournament/${tournamentId}`);
    } catch (e: any) {
      setError(e.message || "Erro ao iniciar torneio");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen px-4 py-12 max-w-2xl mx-auto">
      <Link href="/" className="inline-flex items-center gap-2 text-green-300/50 hover:text-gold transition-colors mb-10">
        <ArrowLeft className="w-4 h-4" />
        Voltar
      </Link>

      <div className="mb-10">
        <h1 className="font-display text-5xl text-gold tracking-wider mb-2">
          NOVO TORNEIO
        </h1>
        <p className="text-green-300/50">
          {step === "info" ? "Configure seu torneio" : `Adicione os times — precisam ser 8, 16 ou 32`}
        </p>
      </div>

      {/* Step: Tournament Info */}
      {step === "info" && (
        <div className="animate-fade-in space-y-6">
          <div>
            <label className="block text-sm font-medium text-green-300/70 mb-2 uppercase tracking-widest">
              Nome do Torneio
            </label>
            <input
              type="text"
              value={tournamentName}
              onChange={(e) => { setTournamentName(e.target.value); setError(""); }}
              onKeyDown={(e) => e.key === "Enter" && handleCreateTournament()}
              placeholder="Ex: Copa do Bairro 2025"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-4 text-white text-lg focus:outline-none focus:border-gold/50 transition-colors placeholder:text-green-300/20"
            />
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            onClick={handleCreateTournament}
            disabled={loading}
            className="btn-gold w-full py-4 rounded-xl font-display text-xl tracking-widest uppercase"
          >
            {loading ? "Criando..." : "Continuar →"}
          </button>
        </div>
      )}

      {/* Step: Add Teams */}
      {step === "teams" && (
        <div className="animate-fade-in space-y-6">
          {/* Add team form */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-5">
            <label className="block text-sm font-medium text-green-300/70 mb-3 uppercase tracking-widest">
              Adicionar Time
            </label>
            <div className="flex gap-3 mb-3">
              <input
                type="text"
                value={newTeamName}
                onChange={(e) => { setNewTeamName(e.target.value); setError(""); }}
                onKeyDown={(e) => e.key === "Enter" && handleAddTeam()}
                placeholder="Nome do time"
                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-gold/50 transition-colors placeholder:text-green-300/20"
              />
              <button
                onClick={handleAddTeam}
                disabled={loading || teams.length >= 32}
                className="btn-gold px-5 py-3 rounded-lg font-bold flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {TEAM_EMOJIS.map((e) => (
                <button
                  key={e}
                  onClick={() => setSelectedEmoji(e)}
                  className={`text-xl w-10 h-10 rounded-lg transition-all ${
                    selectedEmoji === e
                      ? "bg-gold/20 border border-gold/50 scale-110"
                      : "bg-white/5 border border-white/10 hover:bg-white/10"
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          {/* Teams list */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-green-300/70 text-sm uppercase tracking-widest font-medium">
                Times cadastrados
              </h3>
              <span className={`text-sm font-bold ${isValidSize ? "text-green-400" : "text-gold"}`}>
                {teams.length} / {VALID_SIZES.find((s) => s >= teams.length) || 32}
              </span>
            </div>

            {teams.length === 0 && (
              <div className="text-center py-10 text-green-300/20">
                <Shield className="w-8 h-8 mx-auto mb-2" />
                <p>Nenhum time adicionado</p>
              </div>
            )}

            <div className="space-y-2">
              {teams.map((team, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between bg-white/5 border border-white/10 rounded-lg px-4 py-3 animate-slide-up"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{team.emoji}</span>
                    <span className="text-white font-medium">{team.name}</span>
                  </div>
                  <button
                    onClick={() => handleRemoveTeam(i)}
                    className="text-red-400/50 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Validation hints */}
          <div className="flex gap-3 flex-wrap">
            {VALID_SIZES.map((s) => (
              <div
                key={s}
                className={`flex items-center gap-2 text-sm px-3 py-1.5 rounded-full border transition-all ${
                  teams.length === s
                    ? "border-green-400/50 bg-green-400/10 text-green-400"
                    : "border-white/10 text-green-300/30"
                }`}
              >
                {teams.length === s && <CheckCircle className="w-3.5 h-3.5" />}
                {s} times
              </div>
            ))}
          </div>

          <button
            onClick={handleStartTournament}
            disabled={!isValidSize || loading}
            className={`w-full py-4 rounded-xl font-display text-xl tracking-widest uppercase flex items-center justify-center gap-3 transition-all ${
              isValidSize
                ? "btn-gold"
                : "bg-white/5 border border-white/10 text-green-300/30 cursor-not-allowed"
            }`}
          >
            <Play className="w-5 h-5" />
            {loading ? "Sorteando..." : "Iniciar Torneio e Sortear Chaveamento"}
          </button>
        </div>
      )}
    </main>
  );
}
