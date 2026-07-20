import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import * as _ from 'lodash';
import { Player, PlayerId } from '../types/models';
import { MatCard, MatCardTitle, MatCardContent } from '@angular/material/card';
import { KeyValuePipe } from '@angular/common';
import { MatActionList, MatListItem } from '@angular/material/list';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

@Component({
    selector: 'app-players-display',
    templateUrl: './players-display.component.html',
    styleUrls: ['./players-display.component.scss'],
    imports: [MatCard, MatCardTitle, MatCardContent, MatActionList, MatListItem, MatProgressSpinner, KeyValuePipe]
})
export class PlayersDisplayComponent implements OnInit {
  @Input() players?: Player[];
  @Output() onPlayerSelected = new EventEmitter<PlayerId>();

  constructor() { }

  ngOnInit(): void { }

  groupPlayersByGroup(players: Player[]) {
    return _.groupBy(players, p => p.groupId);
  }

  playerSelected(player: Player) {
    this.onPlayerSelected.emit(player.id);
  }
}
