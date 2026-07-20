import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Subscription } from 'rxjs';
import { Item, Player, PlayerId, ServerInfo } from '../types/models';
import { PlayerRecord } from '../types/responses';
import { WebsocketService } from '../services/websocket.service';
import { GiftItemsDialogComponent } from '../components/gift-items-dialog/gift-items-dialog.component';
import { TeleportDialogComponent } from '../components/teleport-dialog/teleport-dialog.component';
import { SpawnVehicleDialogComponent } from '../components/spawn-vehicle-dialog/spawn-vehicle-dialog.component';
import { MatCard, MatCardTitle, MatCardContent, MatCardSubtitle } from '@angular/material/card';

import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatDivider } from '@angular/material/list';
import { MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle } from '@angular/material/expansion';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { PlayerInventoryComponent } from '../player-inventory/player-inventory.component';
import { PlayerEquipmentComponent } from '../player-equipment/player-equipment.component';
import { TimeAgoPipe } from '../pipes/time-ago.pipe';

@Component({
    selector: 'app-player',
    templateUrl: './player.component.html',
    styleUrls: ['./player.component.scss'],
    imports: [MatCard, MatCardTitle, MatCardContent, MatCardSubtitle, MatButton, MatIcon, MatDivider, MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatFormField, MatLabel, MatInput, FormsModule, PlayerInventoryComponent, PlayerEquipmentComponent, TimeAgoPipe]
})
export class PlayerComponent implements OnInit, OnChanges, OnDestroy {
  @Input() player?: Player;
  @Input() userCanModerate?: boolean;
  @Input() userCanAdminister?: boolean;
  @Input() serverInfo?: ServerInfo;
  @Input() allPlayers?: Player[];
  @Output() onWatchRequest = new EventEmitter<PlayerId>();
  @Output() banRequested = new EventEmitter<Player>();
  @Output() kickRequested = new EventEmitter<Player>();
  @Output() itemDestroyRequested = new EventEmitter<Item>();

  history?: PlayerRecord | null;
  noteDraft = '';
  private historySubscription?: Subscription;

  constructor(
    private dialog: MatDialog,
    private websocketService: WebsocketService
  ) { }

  ngOnInit(): void {
    this.historySubscription = this.websocketService.onGetPlayerHistory.subscribe(record => {
      // Only apply the response if it belongs to the currently selected player.
      if (!record || record.playerId === this.player?.id) {
        this.history = record;
        this.noteDraft = record?.notes ?? '';
      }
    });
    this.fetchHistory();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['player']) {
      this.history = undefined;
      this.noteDraft = '';
      this.fetchHistory();
    }
  }

  ngOnDestroy(): void {
    this.historySubscription?.unsubscribe();
  }

  private fetchHistory(): void {
    if (this.player?.id) {
      this.websocketService.getPlayerHistory(this.player.id);
    }
  }

  saveNote(): void {
    if (this.player?.id) {
      this.websocketService.setPlayerNote(this.player.id, this.noteDraft);
    }
  }

  // Humanize a duration in seconds to e.g. "3h 20m".
  formatDuration(totalSeconds: number): string {
    if (!totalSeconds || totalSeconds < 60) return `${Math.max(0, Math.floor(totalSeconds || 0))}s`;
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  }

  round(number: number): number {
    return Math.round(number)
  }

  getTotalEquippedItems(player: Player): number {
    return Object.values(player.equipment).reduce((acc, item) => acc + (item ? 1 : 0), 0)
  }

  emitBanRequested() {
    this.banRequested.emit(this.player!);
  }

  emitKickRequested() {
    this.kickRequested.emit(this.player!);
  }

  emitItemDestroyRequested(item: Item) {
    this.itemDestroyRequested.emit(item);
  }

  emitWatchPlayer() {
    this.onWatchRequest.emit(this.player!.id);
  }

  openGiftItemsDialog() {
    this.dialog.open(GiftItemsDialogComponent, {
      width: '600px',
      maxHeight: '90vh',
      data: { player: this.player }
    });
  }

  openTeleportDialog() {
    // Request game map from server
    this.websocketService.getGameMap();

    // Subscribe to map response
    const mapSubscription = this.websocketService.onGetGameMap.subscribe((gameMap: string) => {
      // Open dialog with map
      this.dialog.open(TeleportDialogComponent, {
        width: '800px',
        data: {
          player: this.player,
          players: this.allPlayers || [],
          gameMap: gameMap,
          serverInfo: this.serverInfo
        }
      });

      // Unsubscribe after receiving map
      mapSubscription.unsubscribe();
    });
  }

  healPlayerFull() {
    if (this.player) {
      this.websocketService.healPlayer(this.player.id, true, true, true, true);
    }
  }

  maximizeSkills() {
    if (this.player) {
      this.websocketService.maximizeSkills(this.player.id);
    }
  }

  openSpawnVehicleDialog() {
    this.dialog.open(SpawnVehicleDialogComponent, {
      width: '600px',
      maxHeight: '90vh',
      data: {
        player: this.player,
        allPlayers: this.allPlayers || []
      }
    });
  }

  clearInventory() {
    if (this.player) {
      this.websocketService.clearPlayerInventory(this.player.id);
    }
  }
}
