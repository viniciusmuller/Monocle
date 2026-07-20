import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { Barricade, Item } from '../types/models';

import { MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle } from '@angular/material/expansion';
import { PlayerInventoryComponent } from '../player-inventory/player-inventory.component';

@Component({
    selector: 'app-barricade',
    templateUrl: './barricade.component.html',
    styleUrls: ['./barricade.component.scss'],
    imports: [MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, PlayerInventoryComponent]
})
export class BarricadeComponent implements OnInit {
  @Input() barricade?: Barricade;
  @Input() userCanAdminister?: boolean;
  @Output() destroyItem = new EventEmitter<Item>()

  round(number: number): number {
    return Math.round(number)
  }

  emitDestroyItem(item: Item) {
    this.destroyItem.emit(item);
  }

  constructor() { }
  ngOnInit(): void { }
}
