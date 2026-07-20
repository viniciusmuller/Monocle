import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { MatIcon } from '@angular/material/icon';

import { BaseComponent } from '../../../../base/base.component';
import { PlayerComponent } from '../../../../player/player.component';
import { Base, Item, Player, PlayerId, ServerInfo, Vehicle } from '../../../../types/models';

type InspectorTab = 'details' | 'players';

@Component({
  selector: 'app-entity-inspector',
  imports: [DecimalPipe, MatIcon, PlayerComponent, BaseComponent],
  templateUrl: './entity-inspector.component.html',
  styleUrl: './entity-inspector.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntityInspectorComponent {
  readonly player = input<Player>();
  readonly vehicle = input<Vehicle>();
  readonly base = input<Base>();
  readonly players = input<Player[]>([]);
  readonly serverInfo = input<ServerInfo | null>(null);
  readonly canModerate = input(false);
  readonly canAdminister = input(false);

  readonly closeRequested = output<void>();
  readonly playerSelected = output<PlayerId>();
  readonly watchRequested = output<PlayerId>();
  readonly banRequested = output<Player>();
  readonly kickRequested = output<Player>();
  readonly vehicleDestroyRequested = output<Vehicle>();
  readonly itemDestroyRequested = output<Item>();

  readonly tab = signal<InspectorTab>('details');
  readonly hasSelection = computed(() => Boolean(this.player() || this.vehicle() || this.base()));

  vehicleIcon(vehicle: Vehicle): string {
    const name = String(vehicle.type).toLowerCase();
    if (name.includes('boat')) return 'sailing';
    if (name.includes('heli')) return 'helicopter';
    if (name.includes('plane')) return 'flight';
    if (name.includes('train')) return 'train';
    return 'directions_car';
  }

  healthPercent(value: number): number {
    return Math.min(100, Math.max(0, value));
  }
}
