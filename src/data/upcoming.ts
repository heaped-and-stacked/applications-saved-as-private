// Upcoming rounds: dated, not cancelled, and not started yet.
import type { Application, Round } from './model';

export function isUpcoming(round: Round, now: Date): boolean {
  return round.at !== null && round.outcome !== 'cancelled' && Date.parse(round.at) >= now.getTime();
}

/** The soonest upcoming round of an application, or null. */
export function nextRoundOf(application: Application, now: Date): Round | null {
  let next: Round | null = null;
  for (const round of application.rounds) {
    if (isUpcoming(round, now) && (!next || round.at! < next.at!)) next = round;
  }
  return next;
}

/** The applications with an upcoming round, the soonest round first. */
export function byNextRound(applications: Application[], now: Date): Application[] {
  return applications
    .map((application) => ({ application, next: nextRoundOf(application, now) }))
    .filter((entry) => entry.next !== null)
    .sort((a, b) => a.next!.at!.localeCompare(b.next!.at!))
    .map((entry) => entry.application);
}

/**
 * The rounds of an application as the page shows them: rounds still to come
 * (also rounds without a date) with the soonest first, then past rounds with
 * the newest first.
 */
export function splitRounds(rounds: Round[], now: Date): { coming: Round[]; past: Round[] } {
  const time = now.getTime();
  const coming = rounds.filter((r) => !r.at || Date.parse(r.at) >= time);
  const past = rounds.filter((r) => r.at && Date.parse(r.at) < time);
  coming.sort((a, b) => (a.at && b.at ? a.at.localeCompare(b.at) : a.at ? -1 : b.at ? 1 : 0));
  past.sort((a, b) => b.at!.localeCompare(a.at!));
  return { coming, past };
}
