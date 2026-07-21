import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { Item } from '../types/models';

import { MatAccordion } from '@angular/material/expansion';
import { MatIcon } from '@angular/material/icon';
import { ItemComponent } from '../item/item.component';

@Component({
    selector: 'app-player-inventory',
    templateUrl: './player-inventory.component.html',
    styleUrls: ['./player-inventory.component.scss'],
    imports: [MatAccordion, MatIcon, ItemComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
// TODO: This should be called something like item-list
export class PlayerInventoryComponent {
  @Input() items!: Item[];
  @Input() userCanAdminister?: boolean;
  @Input() canAddItems?: boolean;
  @Output() onItemDestroy = new EventEmitter<Item>();
  @Output() onAddItem = new EventEmitter<void>();

  trackItem(index: number, item: Item) {
    return item.instanceId || `${item.id}-${index}`;
  }

  emitItemDestroy(item: Item) {
    this.onItemDestroy.emit(item);
  }

}
