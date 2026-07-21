import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { Barricade, Item } from '../types/models';

import { MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle } from '@angular/material/expansion';
import { MatIcon } from '@angular/material/icon';
import { PlayerInventoryComponent } from '../player-inventory/player-inventory.component';

@Component({
    selector: 'app-barricade',
    templateUrl: './barricade.component.html',
    styleUrls: ['./barricade.component.scss'],
    imports: [MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatIcon, PlayerInventoryComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarricadeComponent {
  @Input() barricade?: Barricade;
  @Input() userCanAdminister?: boolean;
  @Output() destroyItem = new EventEmitter<Item>()

  round(number: number): number {
    return Math.round(number)
  }

  emitDestroyItem(item: Item) {
    this.destroyItem.emit(item);
  }

}
