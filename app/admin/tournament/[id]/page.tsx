"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { startTournament, playMatch } from "@/lib/tournament";
import {
  ArrowLeft, Plus, Trash2, Play, Save,
  Users, Trophy, Shield, CheckCircle,
  AlertCircle, RefreshCw, Swords, Star,
} from "lucide-react";

const EMOJIS = ["⚽","🦁","🐯","🦅","🐺","🦊","🐻","🦈","🐉","🦂","🦜","🐆","🦓","🐊","🦬","🔥"];
const VALID_SIZES = [8, 16, 32];

type Team = { id: string; name: string; emoji: string };
type Match = {
  id: string; round: number; position: number;
  team_a_id: string | null; team_b_id: string | null;
  score_a: number | null; score_b: number | null;
  penalties_a: number | null; penalties_b: number | null;
  winner_id: string | null; status: string;
};
type Tournament = { id: string; name: string; status: string; team_count: number };

// ── Score edit modal ──────────────────────────────────────────
function ScoreModal({
  match, teams, onSave, onClose,
}: {
  match: Match;
  teams: Team[];
  onSave: (matchId: string, sA: number, sB: number, penA?: number, penB?: number) => Promise<void>;
  onClose: () => void;
}) {
  const teamA = teams.find((t) => t.id === match.team_a_id);
  const teamB = teams.find((t) => t.id === match.team_b_id);
  const [sA, setSA] = useState(match.score_a ?? 0);
  const [sB, setSB] = useState(match.score_b ?? 0);
  const [penA, setPenA] = useState(match.penalties_a ?? 0);
  const [penB, setPenB] = useState(match.penalties_b ?? 0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const isDraw = sA === sB;
  const penValid = !isDraw || penA !== penB;

  const handleSave = async () => {
    if (isDraw && penA === penB) { setError("Em empate, os pênaltis não podem ser iguais"); return; }
    setSaving(true);
    await onSave(match.id, sA, sB, isDraw ? penA : undefined, isDraw ? penB : undefined);
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
      <div className="bg-[#0f2d0f] border border-gold/30 rounded-2xl p-6 w-full max-w-md animate-slide-up">
        <h3 className="font-display text-2xl text-gold tracking-wider mb-6">EDITAR PLACAR</h3>

        <div className="flex items-center gap-4 mb-6">
          {/* Team A */}
          <div className="flex-1 text-center">
            <div className="text-3xl mb-1">{teamA?.emoji}</div>
            <div className="text-sm font-medium text-white truncate">{teamA?.name}</div>
            <input
              type="number" min={0} max={20}
              value={sA}
              onChange={(e) => setSA(Number(e.target.value))}
              className="mt-3 w-20 mx-auto block bg-white/5 border border-white/20 rounded-xl text-center text-3xl font-bold text-white py-3 focus:outline-none focus:border-gold/50"
            />
          </div>

          <div className="text-gold/40 font-display text-2xl">X</div>

          {/* Team B */}
          <div className="flex-1 text-center">
            <div className="text-3xl mb-1">{teamB?.emoji}</div>
            <div className="text-sm font-medium text-white truncate">{teamB?.name}</div>
            <input
              type="number" min={0} max={20}
              value={sB}
              onChange={(e) => setSB(Number(e.target.value))}
              className="mt-3 w-20 mx-auto block bg-white/5 border border-white/20 rounded-xl text-center text-3xl font-bold text-white py-3 focus:outline-none focus:border-gold/50"
            />
          </div>
        </div>

        {/* Penalties (only if draw) */}
        {isDraw && (
          <div className="bg-gold/5 border border-gold/20 rounded-xl p-4 mb-4 animate-fade-in">
            <p className="text-gold text-xs uppercase tracking-widest mb-3 text-center">Pênaltis (Empate)</p>
            <div className="flex items-center justify-center gap-6">
              <input
                type="number" min={0} max={20}
                value={penA}
                onChange={(e) => setPenA(Number(e.target.value))}
                className="w-16 bg-white/5 border border-white/20 rounded-lg text-center text-xl font-bold text-gold py-2 focus:outline-none focus:border-gold/50"
              />
              <span className="text-gold/40 font-display">x</span>
              <input
                type="number" min={0} max={20}
                value={penB}
                onChange={(e) => setPenB(Number(e.target.value))}
                className="w-16 bg-white/5 border border-white/20 rounded-lg text-center text-xl font-bold text-gold py-2 focus:outline-none focus:border-gold/50"
              />
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 text-red-400 text-sm mb-4">
            <AlertCircle className="w-4 h-4" />{error}
          </div>
        )}

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl border border-white/10 text-green-300/40 hover:text-white transition-colors">
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saving || (isDraw && !penValid)}
            className="flex-1 btn-gold py-3 rounded-xl font-bold flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            {saving ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────
export default function AdminTournamentPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"teams" | "scores">("teams");

  // Team form
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamEmoji, setNewTeamEmoji] = useState("⚽");
  const [addingTeam, setAddingTeam] = useState(false);
  const [teamError, setTeamError] = useState("");

  // Score editing
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [simulatingId, setSimulatingId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const fetchAll = useCallback(async () => {
    const [{ data: t }, { data: tm }, { data: m }] = await Promise.all([
      supabase.from("tournaments").select("*").eq("id", id).single(),
      supabase.from("teams").select("*").eq("tournament_id", id).order("created_at"),
      supabase.from("matches").select("*").eq("tournament_id", id).order("round").order("position"),
    ]);
    setTournament(t);
    setTeams(tm || []);
    setMatches(m || []);
    setLoading(false);
  }, [id]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ── Add team ──
  const handleAddTeam = async () => {
    if (!newTeamName.trim()) { setTeamError("Digite o nome do time"); return; }
    if (teams.find((t) => t.name.toLowerCase() === newTeamName.toLowerCase())) {
      setTeamError("Já existe um time com esse nome"); return;
    }
    setAddingTeam(true); setTeamError("");
    await supabase.from("teams").insert({ tournament_id: id, name: newTeamName.trim(), emoji: newTeamEmoji });
    setNewTeamName(""); setNewTeamEmoji(EMOJIS[Math.floor(Math.random() * EMOJIS.length)]);
    await fetchAll(); setAddingTeam(false);
  };

  // ── Remove team ──
  const handleRemoveTeam = async (teamId: string) => {
    await supabase.from("teams").delete().eq("id", teamId);
    await fetchAll();
  };

  // ── Start tournament ──
  const handleStart = async () => {
    if (!VALID_SIZES.includes(teams.length)) {
      alert(`Precisa de ${VALID_SIZES.join(", ")} times para iniciar.`); return;
    }
    setStarting(true);
    try { await startTournament(id); await fetchAll(); setTab("scores"); }
    catch (e: any) { alert(e.message); }
    setStarting(false);
  };

  // ── Simulate match ──
  const handleSimulate = async (matchId: string) => {
    setSimulatingId(matchId);
    try { await playMatch(matchId); await fetchAll(); }
    catch (e: any) { alert(e.message); }
    setSimulatingId(null);
  };

  // ── Save manual score ──
  const handleSaveScore = async (matchId: string, sA: number, sB: number, penA?: number, penB?: number) => {
    const match = matches.find((m) => m.id === matchId)!;
    let winnerId: string;
    if (sA === sB) {
      if (penA === undefined || penB === undefined || penA === penB) throw new Error("Pênaltis inválidos");
      winnerId = penA > penB ? match.team_a_id! : match.team_b_id!;
    } else {
      winnerId = sA > sB ? match.team_a_id! : match.team_b_id!;
    }

    await supabase.from("matches").update({
      score_a: sA, score_b: sB,
      penalties_a: penA ?? null, penalties_b: penB ?? null,
      winner_id: winnerId, status: "played",
    }).eq("id", matchId);

    // Advance winner
    const nextRound = match.round + 1;
    const nextPos = Math.floor(match.position / 2);
    const isA = match.position % 2 === 0;
    const { data: next } = await supabase.from("matches").select("*")
      .eq("tournament_id", id).eq("round", nextRound).eq("position", nextPos).single();
    if (next) {
      await supabase.from("matches").update(isA ? { team_a_id: winnerId } : { team_b_id: winnerId }).eq("id", next.id);
    } else {
      await supabase.from("tournaments").update({ status: "finished" }).eq("id", id);
    }
    await fetchAll();
  };

  // ── Derived ──
  const isValidSize = VALID_SIZES.includes(teams.length);
  const maxRound = matches.length ? Math.max(...matches.map((m) => m.round)) : 0;
  const rounds = Array.from({ length: maxRound + 1 }, (_, r) =>
    matches.filter((m) => m.round === r).sort((a, b) => a.position - b.position)
  );
  const roundNames = ["Oitavas de Final","Quartas de Final","Semifinal","Final"];
  const getRoundName = (r: number) => roundNames[maxRound - r] || `Round ${r + 1}`;

  const champion = (() => {
    if (tournament?.status !== "finished") return null;
    const final = matches.find((m) => m.round === maxRound && m.status === "played");
    return final?.winner_id ? teams.find((t) => t.id === final.winner_id) : null;
  })();

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-gold animate-pulse font-display text-2xl tracking-widest">Carregando...</div>
    </div>
  );

  return (
    <div className="animate-fade-in space-y-6">
      {/* Score modal */}
      {editingMatch && (
        <ScoreModal match={editingMatch} teams={teams} onSave={handleSaveScore} onClose={() => setEditingMatch(null)} />
      )}

      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/admin/dashboard" className="text-green-300/40 hover:text-gold transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="font-display text-4xl text-gold tracking-wider">{tournament?.name.toUpperCase()}</h1>
          <div className="flex items-center gap-3 mt-1">
            <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${
              tournament?.status === "ongoing" ? "text-green-400 bg-green-400/10 border-green-400/20"
              : tournament?.status === "finished" ? "text-gray-400 bg-gray-400/10 border-gray-400/20"
              : "text-yellow-400 bg-yellow-400/10 border-yellow-400/20"
            }`}>
              {tournament?.status === "setup" ? "Configurando" : tournament?.status === "ongoing" ? "Em andamento" : "Finalizado"}
            </span>
            <span className="text-green-300/30 text-xs">{teams.length} times cadastrados</span>
          </div>
        </div>
      </div>

      {/* Champion */}
      {champion && (
        <div className="p-5 rounded-2xl border border-gold/40 bg-gold/5 flex items-center gap-4">
          <div className="text-4xl">{champion.emoji}</div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Star className="w-3.5 h-3.5 text-gold" />
              <span className="text-gold/60 text-xs uppercase tracking-widest">Campeão</span>
            </div>
            <p className="font-display text-3xl text-gold tracking-wider">{champion.name.toUpperCase()}</p>
          </div>
          <div className="ml-auto text-4xl">🏆</div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/10">
        {[
          { key: "teams", label: "Times", icon: Users },
          { key: "scores", label: "Placar / Partidas", icon: Swords },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key as "teams" | "scores")}
            className={`flex items-center gap-2 px-5 py-3 font-medium text-sm transition-all border-b-2 -mb-px ${
              tab === key
                ? "border-gold text-gold"
                : "border-transparent text-green-300/40 hover:text-white"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* ── TAB: TEAMS ── */}
      {tab === "teams" && (
        <div className="space-y-6 animate-fade-in">
          {tournament?.status === "setup" && (
            <>
              {/* Add team form */}
              <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
                <h3 className="font-display text-lg text-gold/70 tracking-widest mb-4">ADICIONAR TIME</h3>
                <div className="flex gap-3 mb-3">
                  <input
                    type="text"
                    value={newTeamName}
                    onChange={(e) => { setNewTeamName(e.target.value); setTeamError(""); }}
                    onKeyDown={(e) => e.key === "Enter" && handleAddTeam()}
                    placeholder="Nome do time"
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-gold/50 transition-colors placeholder:text-green-300/20"
                  />
                  <button
                    onClick={handleAddTeam}
                    disabled={addingTeam}
                    className="btn-gold px-5 py-3 rounded-xl font-bold flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Adicionar
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {EMOJIS.map((e) => (
                    <button
                      key={e}
                      onClick={() => setNewTeamEmoji(e)}
                      className={`text-xl w-10 h-10 rounded-lg transition-all ${
                        newTeamEmoji === e
                          ? "bg-gold/20 border border-gold/50 scale-110"
                          : "bg-white/5 border border-white/10 hover:bg-white/10"
                      }`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
                {teamError && (
                  <div className="flex items-center gap-2 text-red-400 text-sm mt-3">
                    <AlertCircle className="w-4 h-4" />{teamError}
                  </div>
                )}
              </div>

              {/* Start button */}
              <div className="flex items-center gap-4">
                <div className="flex gap-2 flex-wrap">
                  {VALID_SIZES.map((s) => (
                    <span
                      key={s}
                      className={`text-xs px-3 py-1.5 rounded-full border flex items-center gap-1.5 ${
                        teams.length === s
                          ? "border-green-400/50 bg-green-400/10 text-green-400"
                          : "border-white/10 text-green-300/30"
                      }`}
                    >
                      {teams.length === s && <CheckCircle className="w-3 h-3" />}
                      {s} times
                    </span>
                  ))}
                </div>
                <button
                  onClick={handleStart}
                  disabled={!isValidSize || starting}
                  className={`ml-auto flex items-center gap-2 px-6 py-3 rounded-xl font-display tracking-widest uppercase transition-all ${
                    isValidSize ? "btn-gold" : "bg-white/5 border border-white/10 text-green-300/20 cursor-not-allowed"
                  }`}
                >
                  <Play className="w-4 h-4" />
                  {starting ? "Iniciando..." : "Iniciar Torneio"}
                </button>
              </div>
            </>
          )}

          {/* Teams list */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-lg text-gold/70 tracking-widest">TIMES ({teams.length})</h3>
            </div>
            {teams.length === 0 && (
              <div className="text-center py-12 text-green-300/20 border border-white/5 rounded-2xl">
                <Shield className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p>Nenhum time cadastrado</p>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {teams.map((team, i) => (
                <div
                  key={team.id}
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/5 border border-white/10 animate-slide-up"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{team.emoji}</span>
                    <span className="font-medium text-white">{team.name}</span>
                  </div>
                  {tournament?.status === "setup" && (
                    <button
                      onClick={() => handleRemoveTeam(team.id)}
                      className="text-red-400/30 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB: SCORES ── */}
      {tab === "scores" && (
        <div className="space-y-8 animate-fade-in">
          {matches.length === 0 ? (
            <div className="text-center py-16 text-green-300/20 border border-white/5 rounded-2xl">
              <Swords className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>O torneio ainda não foi iniciado</p>
            </div>
          ) : (
            rounds.map((roundMatches, r) => (
              <div key={r}>
                <h3 className="font-display text-xl text-gold/70 tracking-widest mb-4 uppercase">
                  {getRoundName(r)}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {roundMatches.map((match) => {
                    const tA = teams.find((t) => t.id === match.team_a_id);
                    const tB = teams.find((t) => t.id === match.team_b_id);
                    const played = match.status === "played";
                    const canPlay = !played && match.team_a_id && match.team_b_id;

                    return (
                      <div
                        key={match.id}
                        className={`rounded-2xl border overflow-hidden transition-all ${
                          played ? "border-gold/20 bg-pitch-mid"
                          : canPlay ? "border-white/15 bg-white/5"
                          : "border-white/8 bg-white/3 opacity-60"
                        }`}
                      >
                        {/* Match body */}
                        <div className="p-4 space-y-3">
                          {/* Team A */}
                          <div className={`flex items-center justify-between ${played && match.winner_id === match.team_a_id ? "opacity-100" : played ? "opacity-40" : ""}`}>
                            <div className="flex items-center gap-2">
                              <span className="text-xl">{tA?.emoji || "❓"}</span>
                              <span className={`text-sm font-medium ${played && match.winner_id === match.team_a_id ? "text-gold" : "text-white/80"}`}>
                                {tA?.name || "A definir"}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              {match.penalties_a != null && (
                                <span className="text-xs text-gold/40">({match.penalties_a})</span>
                              )}
                              <span className={`font-bold text-lg min-w-[24px] text-center ${played && match.winner_id === match.team_a_id ? "text-gold" : "text-white/50"}`}>
                                {match.score_a ?? "-"}
                              </span>
                            </div>
                          </div>

                          <div className="border-t border-white/10" />

                          {/* Team B */}
                          <div className={`flex items-center justify-between ${played && match.winner_id === match.team_b_id ? "opacity-100" : played ? "opacity-40" : ""}`}>
                            <div className="flex items-center gap-2">
                              <span className="text-xl">{tB?.emoji || "❓"}</span>
                              <span className={`text-sm font-medium ${played && match.winner_id === match.team_b_id ? "text-gold" : "text-white/80"}`}>
                                {tB?.name || "A definir"}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              {match.penalties_b != null && (
                                <span className="text-xs text-gold/40">({match.penalties_b})</span>
                              )}
                              <span className={`font-bold text-lg min-w-[24px] text-center ${played && match.winner_id === match.team_b_id ? "text-gold" : "text-white/50"}`}>
                                {match.score_b ?? "-"}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        {canPlay && (
                          <div className="flex border-t border-white/10">
                            <button
                              onClick={() => setEditingMatch(match)}
                              className="flex-1 py-2.5 text-xs font-bold uppercase tracking-widest text-green-300/50 hover:text-white hover:bg-white/5 transition-colors flex items-center justify-center gap-1.5"
                            >
                              <Save className="w-3.5 h-3.5" />
                              Manual
                            </button>
                            <div className="w-px bg-white/10" />
                            <button
                              onClick={() => handleSimulate(match.id)}
                              disabled={simulatingId === match.id}
                              className="flex-1 py-2.5 text-xs font-bold uppercase tracking-widest bg-gold/10 hover:bg-gold/20 text-gold transition-colors flex items-center justify-center gap-1.5"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${simulatingId === match.id ? "animate-spin" : ""}`} />
                              {simulatingId === match.id ? "..." : "Simular"}
                            </button>
                          </div>
                        )}

                        {played && (
                          <div className="flex border-t border-white/10">
                            <button
                              onClick={() => setEditingMatch(match)}
                              className="flex-1 py-2 text-xs text-green-300/30 hover:text-gold hover:bg-gold/5 transition-colors flex items-center justify-center gap-1.5"
                            >
                              <Save className="w-3 h-3" />
                              Corrigir placar
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
