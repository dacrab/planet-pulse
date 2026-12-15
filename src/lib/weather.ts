import type { IconName, PulseEvent } from '../types';

export function weatherIcon(event: PulseEvent | null): IconName {
  const condition = event?.tags[0] ?? '';
  if (condition.includes('storm') || condition.includes('thunder')) return 'storm';
  if (condition.includes('snow')) return 'snow';
  if (
    condition.includes('rain') ||
    condition.includes('drizzle') ||
    condition.includes('shower')
  ) {
    return 'rain';
  }
  if (
    condition.includes('cloud') ||
    condition.includes('overcast') ||
    condition.includes('fog')
  ) {
    return 'cloud';
  }
  return event?.tags.includes('night') ? 'moon' : 'sun';
}
