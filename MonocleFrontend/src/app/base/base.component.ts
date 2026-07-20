import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { Barricade, Base, Item, Structure } from '../types/models';

import { MatCard, MatCardTitle, MatCardSubtitle, MatCardContent } from '@angular/material/card';
import { MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatExpansionPanelDescription } from '@angular/material/expansion';
import { BarricadeComponent } from '../barricade/barricade.component';
import { StructureComponent } from '../structure/structure.component';

@Component({
    selector: 'app-base',
    templateUrl: './base.component.html',
    styleUrls: ['./base.component.scss'],
    imports: [MatCard, MatCardTitle, MatCardSubtitle, MatCardContent, MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatExpansionPanelDescription, BarricadeComponent, StructureComponent]
})
export class BaseComponent implements OnInit {
  @Input() base?: Base;
  @Input() userCanAdminister?: boolean;
  @Input() structures?: Structure[];
  @Input() barricades?: Barricade[];
  @Output() destroyItemRequested = new EventEmitter<Item>();

  trackBarricade(_index: number, barricade: Barricade) {
    return barricade.instanceId;
  }

  trackStructure(_index: number, structure: Structure) {
    return structure.instanceId;
  }

  emitDestroyItem(item: Item) {
    this.destroyItemRequested.emit(item);
  }

  round(number: number): number {
    return Math.round(number)
  }

  constructor() { }
  ngOnInit(): void { }
}
