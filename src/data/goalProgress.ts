import type { ExplorerGoal, Park, Trip } from '../types';

export interface GoalProgress {
  value: number;
  /** Missing when the goal has nothing to count toward. */
  total?: number;
  label: string;
}

/** What the profile card counts for the chosen goal; all parks when there is none. */
export function goalProgress(goal: ExplorerGoal | undefined, parks: Park[], trips: Trip[], year: number): GoalProgress {
  const logged = trips.filter((t) => t.tripType === 'logged');
  if (goal === 'Visit 5 parks this year') {
    const thisYear = new Set(logged.filter((t) => t.startDate.startsWith(`${year}-`)).map((t) => t.parkId));
    return { value: thisYear.size, total: 5, label: 'parks this year' };
  }
  if (goal === 'Complete one region') {
    const regions = [...new Set(parks.map((p) => p.region))].map((region) => {
      const inRegion = parks.filter((p) => p.region === region);
      return { region, value: inRegion.filter((p) => p.status === 'visited').length, total: inRegion.length };
    });
    const best = regions.sort((a, b) => b.value / b.total - a.value / a.total || a.total - b.total)[0];
    if (best?.value) return { value: best.value, total: best.total, label: `${best.region.replace(/([a-z])([A-Z])/g, '$1 $2')} parks` };
  }
  if (goal === 'Track past trips') {
    return { value: logged.length, label: logged.length === 1 ? 'trip logged' : 'trips logged' };
  }
  return { value: parks.filter((p) => p.status === 'visited').length, total: parks.length, label: 'parks' };
}
