import { Component, Input, OnInit } from '@angular/core';
import { Equipment } from '../types/models';
import { MatAccordion } from '@angular/material/expansion';

import { ItemComponent } from '../item/item.component';

@Component({
    selector: 'app-player-equipment',
    templateUrl: './player-equipment.component.html',
    styleUrls: ['./player-equipment.component.scss'],
    imports: [MatAccordion, ItemComponent]
})
export class PlayerEquipmentComponent implements OnInit {
  @Input() equipment!: Equipment;

  constructor() { }
  ngOnInit(): void { }
}
