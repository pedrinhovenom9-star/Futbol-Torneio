"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { startTournament } from "@/lib/tournament";
import {
  Trophy, Plus, Trash2, Play, Users,
  CheckCircle, Clock, ChevronRight, AlertCircle,
} from "lucide-react";

type Tournament = {
  id: string;
  name: string;
  status: string;
  team_count: number;
  created_at: string;
};

const STATUS = {
  setup:    { label: "Configurando", color: "text-yellow-400 bg-yellow-400/10 border-yellow-400/20" },
  ongoing:  { label: "Em andamento", color: "text-green-400 bg-green-400/10 border-green-400/20" },
  finished: { label: "Finalizado",   color: "text-gray-400 bg-gray-400/10 border-gray-400/20" },
};

export default function AdminDashboard() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);

  const fetchTournaments = async () => {
    const { data } = await supabase
      .from("tournaments")
      .select("*")
      .order("created_at", { ascending: false });
    setTournaments(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchTournaments(); }, []);

  const handleCreate = async () => {
    if (!newName.trim()) { setError("Digite o nome do torneio"); return; }
    setCreating(true); setError("");
    const { data, error: err } = await supabase
      .from("tournaments")
      .insert({ name: newName.trim(), status: "setup", team_count: 0 })
      .select().single();
    if (err) { setError(err.message); setCreating(false); return; }
    setNewName(""); setShowForm(false);
    await fetchTournaments();
    setCreating(false);
  };

  const handleStart = async (id: string) => {
    setStartingId(id);
    try { await startTournament(id); await fetchTournaments(); }
    catch (e: any) { alert(e.message); }
    setStartingId(null);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza? Isso apagará o torneio e todos os dados.")) return;
    setDeletingId(id);
    await supabase.from("tournaments").delete().eq("id", id);
    await fetchTournaments();
    setDeletingId(null);
  };

  const stats = {
    total: tournaments.length,
    ongoing: tournaments.filter((t) => t.status === "ongoing").length,
    finished: tournaments.filter((t) => t.status === "finished").length,
    setup: tournaments.filter((t) => t.status === "setup").length,
  };

  return (
    <div className="animate-fade-in space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-4xl text-gold tracking-wider">DASHBOARD</h1>
          <p className="text-green-300/40 text-sm mt-1">Gerencie todos os torneios</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn-gold px-5 py-3 rounded-xl font-display tracking-widest uppercase flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Novo Torneio
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total", value: stats.total, icon: Trophy, color: "text-gold" },
          { label: "Em andamento", value: stats.ongoing, icon: Play, color: "text-green-400" },
          { label: "Configurando", value: stats.setup, icon: Clock, color: "text-yellow-400" },
          { label: "Finalizados", value: stats.finished, icon: CheckCircle, color: "text-gray-400" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white/5 border border-white/10 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Icon className={`w-4 h-4 ${color}`} />
              <span className="text-xs text-green-300/40 uppercase tracking-widest">{label}</span>
            </div>
            <span className={`font-display text-4xl ${color}`}>{value}</span>
          </div>
        ))}
      </div>

      {/* Create form */}
      {showForm && (
        <div className="bg-white/5 border border-gold/20 rounded-2xl p-6 animate-slide-up">
          <h2 className="font-display text-xl text-gold tracking-widest mb-4">CRIAR TORNEIO</h2>
          <div className="flex gap-3">
            <input
              type="text"
              value={newName}
              onChange={(e) => { setNewName(e.target.value); setError(""); }}
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              placeholder="Nome do torneio"
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-gold/50 transition-colors placeholder:text-green-300/20"
            />
            <button
              onClick={handleCreate}
              disabled={creating}
              className="btn-gold px-6 py-3 rounded-xl font-bold"
            >
              {creating ? "Criando..." : "Criar"}
            </button>
            <button
              onClick={() => { setShowForm(false); setError(""); }}
              className="px-4 py-3 rounded-xl border border-white/10 text-green-300/40 hover:text-white hover:border-white/30 transition-colors"
            >
              Cancelar
            </button>
          </div>
          {error && (
            <div className="flex items-center gap-2 mt-3 text-red-400 text-sm">
              <AlertCircle className="w-4 h-4" /> {error}
            </div>
          )}
        </div>
      )}

      {/* Tournaments table */}
      <div>
        <h2 className="font-display text-xl text-gold/70 tracking-widest mb-4">TORNEIOS</h2>

        {loading && (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-20 rounded-xl bg-white/5 animate-pulse" />
            ))}
          </div>
        )}

        {!loading && tournaments.length === 0 && (
          <div className="text-center py-16 text-green-300/20 border border-white/5 rounded-2xl">
            <Trophy className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>Nenhum torneio criado</p>
          </div>
        )}

        <div className="space-y-3">
          {tournaments.map((t) => {
            const st = STATUS[t.status as keyof typeof STATUS] || STATUS.setup;
            return (
              <div
                key={t.id}
                className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-xl border border-white/10 bg-white/5 hover:border-white/20 transition-all"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-gold/10 flex items-center justify-center flex-shrink-0">
                    <Trophy className="w-5 h-5 text-gold" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{t.name}</h3>
                    <div className="flex items-center gap-3 mt-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${st.color}`}>
                        {st.label}
                      </span>
                      {t.team_count > 0 && (
                        <span className="text-xs text-green-300/30 flex items-center gap-1">
                          <Users className="w-3 h-3" /> {t.team_count} times
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* Manage teams + scores */}
                  <Link href={`/admin/tournament/${t.id}`}>
                    <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10 hover:border-gold/30 hover:text-gold text-sm text-white/70 transition-all">
                      <Users className="w-3.5 h-3.5" />
                      Gerenciar
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </Link>

                  {/* Start tournament */}
                  {t.status === "setup" && (
                    <button
                      onClick={() => handleStart(t.id)}
                      disabled={startingId === t.id}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-400/10 border border-green-400/20 hover:bg-green-400/20 text-green-400 text-sm transition-all"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {startingId === t.id ? "Iniciando..." : "Iniciar"}
                    </button>
                  )}

                  {/* View bracket */}
                  <Link href={`/tournament/${t.id}`}>
                    <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gold/10 border border-gold/20 hover:bg-gold/20 text-gold text-sm transition-all">
                      <Trophy className="w-3.5 h-3.5" />
                      Ver Chaveamento
                    </button>
                  </Link>

                  {/* Delete */}
                  <button
                    onClick={() => handleDelete(t.id)}
                    disabled={deletingId === t.id}
                    className="p-2 rounded-lg text-red-400/40 hover:text-red-400 hover:bg-red-400/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
