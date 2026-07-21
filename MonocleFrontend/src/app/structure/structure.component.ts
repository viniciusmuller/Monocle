import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Structure } from '../types/models';

import { MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle } from '@angular/material/expansion';
import { MatIcon } from '@angular/material/icon';

@Component({
    selector: 'app-structure',
    templateUrl: './structure.component.html',
    styleUrls: ['./structure.component.scss'],
    imports: [MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatIcon],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StructureComponent {
  @Input() structure?: Structure;

  round(number: number): number {
    return Math.round(number)
  }

}
