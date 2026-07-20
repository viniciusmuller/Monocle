import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { ServerInfo } from '../../../types/models';

@Component({
  selector: 'app-server-status',
  imports: [MatIcon],
  templateUrl: './server-status.component.html',
  styleUrl: './server-status.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ServerStatusComponent {
  readonly server = input<ServerInfo | null>(null);
  readonly averagePing = input<number | null>(null);
  readonly now = input(new Date());

  readonly playerCapacity = computed(() => `${this.server()?.currentPlayers ?? 0}/${this.server()?.maxPlayers ?? 0}`);
  readonly gameClock = computed(() => {
    const time = this.server()?.gameTime;
    if (!time) return '--:--';
    return `${String(time.hours).padStart(2, '0')}:${String(time.minutes).padStart(2, '0')}`;
  });
}
