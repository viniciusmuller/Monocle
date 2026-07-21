import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Equipment } from '../types/models';
import { MatAccordion } from '@angular/material/expansion';
import { MatIcon } from '@angular/material/icon';

import { ItemComponent } from '../item/item.component';

@Component({
    selector: 'app-player-equipment',
    templateUrl: './player-equipment.component.html',
    styleUrls: ['./player-equipment.component.scss'],
    imports: [MatAccordion, MatIcon, ItemComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlayerEquipmentComponent {
  @Input() equipment!: Equipment;

  hasEquipment(): boolean {
    return Object.values(this.equipment).some(Boolean);
  }
}
