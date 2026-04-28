import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  tournaments: {
    id: string;
    name: string;
    status: "setup" | "ongoing" | "finished";
    team_count: number;
    created_at: string;
  };
  teams: {
    id: string;
    tournament_id: string;
    name: string;
    emoji: string;
    created_at: string;
  };
  matches: {
    id: string;
    tournament_id: string;
    round: number;
    position: number;
    team_a_id: string | null;
    team_b_id: string | null;
    score_a: number | null;
    score_b: number | null;
    winner_id: string | null;
    status: "pending" | "played";
    created_at: string;
  };
};
