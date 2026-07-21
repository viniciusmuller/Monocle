import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { Barricade, Base, Item, Structure } from '../types/models';

import { MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle } from '@angular/material/expansion';
import { MatIcon } from '@angular/material/icon';
import { BarricadeComponent } from '../barricade/barricade.component';
import { StructureComponent } from '../structure/structure.component';

@Component({
    selector: 'app-base',
    templateUrl: './base.component.html',
    styleUrls: ['./base.component.scss'],
    imports: [MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatIcon, BarricadeComponent, StructureComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BaseComponent {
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

}
