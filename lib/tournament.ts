import { supabase } from "./supabase";

export function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateScore(): { scoreA: number; scoreB: number } {
  const maxGoals = 5;
  const scoreA = Math.floor(Math.random() * (maxGoals + 1));
  const scoreB = Math.floor(Math.random() * (maxGoals + 1));
  return { scoreA, scoreB };
}

export function generatePenalties(): { penA: number; penB: number } {
  let penA = 0;
  let penB = 0;
  while (penA === penB) {
    penA = Math.floor(Math.random() * 6) + 3;
    penB = Math.floor(Math.random() * 6) + 3;
  }
  return { penA, penB };
}

export function getRoundName(round: number, totalRounds: number): string {
  const diff = totalRounds - round;
  if (diff === 0) return "Final";
  if (diff === 1) return "Semifinal";
  if (diff === 2) return "Quartas de Final";
  if (diff === 3) return "Oitavas de Final";
  return `Round ${round + 1}`;
}

export async function createTournament(name: string) {
  const { data, error } = await supabase
    .from("tournaments")
    .insert({ name, status: "setup", team_count: 0 })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function addTeam(
  tournamentId: string,
  teamName: string,
  emoji: string
) {
  const { data, error } = await supabase
    .from("teams")
    .insert({ tournament_id: tournamentId, name: teamName, emoji })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function startTournament(tournamentId: string) {
  const { data: teams, error: teamsError } = await supabase
    .from("teams")
    .select("*")
    .eq("tournament_id", tournamentId);
  if (teamsError) throw teamsError;

  const shuffled = shuffleArray(teams);
  const totalRounds = Math.log2(shuffled.length);
  const matches = [];

  for (let i = 0; i < shuffled.length / 2; i++) {
    matches.push({
      tournament_id: tournamentId,
      round: 0,
      position: i,
      team_a_id: shuffled[i * 2].id,
      team_b_id: shuffled[i * 2 + 1].id,
      score_a: null,
      score_b: null,
      winner_id: null,
      status: "pending",
    });
  }

  for (let r = 1; r < totalRounds; r++) {
    const matchesInRound = shuffled.length / Math.pow(2, r + 1);
    for (let i = 0; i < matchesInRound; i++) {
      matches.push({
        tournament_id: tournamentId,
        round: r,
        position: i,
        team_a_id: null,
        team_b_id: null,
        score_a: null,
        score_b: null,
        winner_id: null,
        status: "pending",
      });
    }
  }

  const { error: matchError } = await supabase.from("matches").insert(matches);
  if (matchError) throw matchError;

  const { error: updateError } = await supabase
    .from("tournaments")
    .update({ status: "ongoing", team_count: shuffled.length })
    .eq("id", tournamentId);
  if (updateError) throw updateError;
}

export async function playMatch(matchId: string) {
  const { data: match, error: matchError } = await supabase
    .from("matches")
    .select("*, team_a:teams!matches_team_a_id_fkey(*), team_b:teams!matches_team_b_id_fkey(*)")
    .eq("id", matchId)
    .single();
  if (matchError) throw matchError;
  if (!match.team_a_id || !match.team_b_id) throw new Error("Partida sem times definidos");

  let { scoreA, scoreB } = generateScore();
  let winnerId: string;
  let penA: number | undefined;
  let penB: number | undefined;
  let scoreDisplay = { scoreA, scoreB, penA, penB };

  if (scoreA === scoreB) {
    const penalties = generatePenalties();
    penA = penalties.penA;
    penB = penalties.penB;
    scoreDisplay = { scoreA, scoreB, penA, penB };
    winnerId = penA > penB ? match.team_a_id : match.team_b_id;
  } else {
    winnerId = scoreA > scoreB ? match.team_a_id : match.team_b_id;
  }

  const { error: updateError } = await supabase
    .from("matches")
    .update({
      score_a: scoreA,
      score_b: scoreB,
      winner_id: winnerId,
      status: "played",
      penalties_a: penA ?? null,
      penalties_b: penB ?? null,
    })
    .eq("id", matchId);
  if (updateError) throw updateError;

  // Advance winner to next round
  const nextRound = match.round + 1;
  const nextPosition = Math.floor(match.position / 2);
  const isTeamA = match.position % 2 === 0;

  const { data: nextMatch } = await supabase
    .from("matches")
    .select("*")
    .eq("tournament_id", match.tournament_id)
    .eq("round", nextRound)
    .eq("position", nextPosition)
    .single();

  if (nextMatch) {
    const updateField = isTeamA ? { team_a_id: winnerId } : { team_b_id: winnerId };
    await supabase.from("matches").update(updateField).eq("id", nextMatch.id);
  } else {
    // No next match = final was played, mark tournament as finished
    await supabase
      .from("tournaments")
      .update({ status: "finished" })
      .eq("id", match.tournament_id);
  }

  return { scoreDisplay, winnerId };
}

export async function getTournamentData(tournamentId: string) {
  const [{ data: tournament }, { data: teams }, { data: matches }] =
    await Promise.all([
      supabase.from("tournaments").select("*").eq("id", tournamentId).single(),
      supabase.from("teams").select("*").eq("tournament_id", tournamentId),
      supabase
        .from("matches")
        .select("*")
        .eq("tournament_id", tournamentId)
        .order("round", { ascending: true })
        .order("position", { ascending: true }),
    ]);
  return { tournament, teams, matches };
}
