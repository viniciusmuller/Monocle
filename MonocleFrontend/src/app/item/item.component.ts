import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, forwardRef } from '@angular/core';
import { ItemRarity } from '../types/enums';
import { Item, WeaponAttachmentsModel } from '../types/models';
import { MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle } from '@angular/material/expansion';
import { MatIcon } from '@angular/material/icon';

import { PlayerInventoryComponent } from '../player-inventory/player-inventory.component';

@Component({
    selector: 'app-item',
    templateUrl: './item.component.html',
    styleUrls: ['./item.component.scss'],
    imports: [MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatIcon, forwardRef(() => PlayerInventoryComponent)],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ItemComponent {
  @Input() item!: Item;
  @Input() description?: string;
  @Input() userCanAdminister?: boolean;
  @Output() onDestroy = new EventEmitter<Item>();

  get weaponAttachments(): Item[] {
    if (!this.item.weaponAttachments) return [];
    return this.listAttachments(this.item.weaponAttachments).filter((item): item is Item => Boolean(item));
  }

  getCssClassFromItemRarity(type: ItemRarity): string {
    switch (type) {
      case ItemRarity.Common: return "common";
      case ItemRarity.Uncommon: return "uncommon";
      case ItemRarity.Rare: return "rare";
      case ItemRarity.Epic: return "epic";
      case ItemRarity.Legendary: return "legendary";
      case ItemRarity.Mythical: return "mythical";
    }
  }

  destroyItem(item: Item) {
    this.onDestroy.emit(item);
  }

  listAttachments(weaponAttachments: WeaponAttachmentsModel): (Item | undefined)[] {
    return [
      weaponAttachments?.sight,
      weaponAttachments?.tactical,
      weaponAttachments?.grip,
      weaponAttachments?.barrel,
      weaponAttachments?.ammo,
    ];
  }

}
