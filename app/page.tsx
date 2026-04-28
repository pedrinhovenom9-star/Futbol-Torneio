"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Trophy, Plus, ChevronRight, Calendar } from "lucide-react";

type Tournament = {
  id: string;
  name: string;
  status: string;
  team_count: number;
  created_at: string;
};

const statusLabel: Record<string, { label: string; color: string }> = {
  setup: { label: "Configurando", color: "text-yellow-400 bg-yellow-400/10" },
  ongoing: { label: "Em andamento", color: "text-green-400 bg-green-400/10" },
  finished: { label: "Finalizado", color: "text-gray-400 bg-gray-400/10" },
};

export default function Home() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("tournaments")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setTournaments(data || []);
        setLoading(false);
      });
  }, []);

  return (
    <main className="min-h-screen px-4 py-12 max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center mb-16 animate-fade-in">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gold/10 border border-gold/30 mb-6">
          <Trophy className="w-10 h-10 text-gold" />
        </div>
        <h1 className="font-display text-7xl md:text-8xl text-gold tracking-wider mb-3">
          TORNEIO
        </h1>
        <p className="text-green-300/60 text-lg font-light tracking-widest uppercase">
          Sistema de Chaveamento
        </p>
      </div>

      {/* Create new button */}
      <div className="mb-10">
        <Link href="/tournament/new">
          <button className="btn-gold w-full py-4 px-8 rounded-xl text-lg font-display tracking-widest flex items-center justify-center gap-3 uppercase">
            <Plus className="w-5 h-5" />
            Criar Novo Torneio
          </button>
        </Link>
      </div>

      {/* Tournament list */}
      <div>
        <h2 className="font-display text-2xl text-gold/70 tracking-widest mb-4 uppercase">
          Torneios
        </h2>

        {loading && (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="h-20 rounded-xl bg-white/5 animate-pulse"
              />
            ))}
          </div>
        )}

        {!loading && tournaments.length === 0 && (
          <div className="text-center py-16 text-green-300/30">
            <Trophy className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg">Nenhum torneio criado ainda.</p>
            <p className="text-sm mt-1">Comece criando seu primeiro torneio!</p>
          </div>
        )}

        <div className="space-y-3">
          {tournaments.map((t, i) => {
            const st = statusLabel[t.status] || statusLabel.setup;
            return (
              <Link key={t.id} href={`/tournament/${t.id}`}>
                <div
                  className="group flex items-center justify-between p-5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-gold/30 transition-all duration-200 cursor-pointer animate-slide-up"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-gold/10 flex items-center justify-center">
                      <Trophy className="w-5 h-5 text-gold" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white group-hover:text-gold transition-colors">
                        {t.name}
                      </h3>
                      <div className="flex items-center gap-3 mt-1">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${st.color}`}>
                          {st.label}
                        </span>
                        {t.team_count > 0 && (
                          <span className="text-xs text-green-300/40">
                            {t.team_count} times
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1 text-green-300/30 text-xs">
                      <Calendar className="w-3 h-3" />
                      {new Date(t.created_at).toLocaleDateString("pt-BR")}
                    </div>
                    <ChevronRight className="w-5 h-5 text-gold/40 group-hover:text-gold group-hover:translate-x-1 transition-all" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}
