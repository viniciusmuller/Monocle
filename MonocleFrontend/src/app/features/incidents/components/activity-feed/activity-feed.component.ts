import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { ActivityEvent, ActivityKind } from '../../models/activity-event';
import { PlayerMessage } from '../../../../types/models';

type ActivityFilter = 'all' | 'incidents' | 'players' | 'chat';

@Component({
  selector: 'app-activity-feed',
  imports: [DatePipe, MatIcon],
  templateUrl: './activity-feed.component.html',
  styleUrl: './activity-feed.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivityFeedComponent {
  readonly events = input<ActivityEvent[]>([]);
  readonly messages = input<PlayerMessage[]>([]);
  readonly reviewRequested = output<void>();
  readonly filter = signal<ActivityFilter>('all');

  readonly filteredEvents = computed(() => {
    const events = this.events();
    if (this.filter() === 'incidents') return events.filter(event => event.kind === 'raid' || event.kind === 'combat');
    if (this.filter() === 'players') return events.filter(event => event.kind !== 'raid' && event.kind !== 'combat');
    if (this.filter() === 'chat') return [];
    return events;
  });

  icon(kind: ActivityKind): string {
    const icons: Record<ActivityKind, string> = {
      raid: 'crisis_alert',
      combat: 'gpp_maybe',
      death: 'skull',
      join: 'login',
      leave: 'logout',
    };
    return icons[kind];
  }
}
