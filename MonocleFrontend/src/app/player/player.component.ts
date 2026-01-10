import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Item, Player, PlayerId, ServerInfo } from '../types/models';
import { WebsocketService } from '../services/websocket.service';
import { GiftItemsDialogComponent } from '../components/gift-items-dialog/gift-items-dialog.component';
import { TeleportDialogComponent } from '../components/teleport-dialog/teleport-dialog.component';
import { SpawnVehicleDialogComponent } from '../components/spawn-vehicle-dialog/spawn-vehicle-dialog.component';

@Component({
  selector: 'app-player',
  templateUrl: './player.component.html',
  styleUrls: ['./player.component.scss']
})
export class PlayerComponent implements OnInit {
  @Input() player?: Player;
  @Input() userCanModerate?: boolean;
  @Input() serverInfo?: ServerInfo;
  @Input() allPlayers?: Player[];
  @Output() onWatchRequest = new EventEmitter<PlayerId>();
  @Output() banRequested = new EventEmitter<Player>();
  @Output() kickRequested = new EventEmitter<Player>();
  @Output() itemDestroyRequested = new EventEmitter<Item>();

  constructor(
    private dialog: MatDialog,
    private websocketService: WebsocketService
  ) { }
  ngOnInit(): void {
    console.log('PlayerComponent ngOnInit - userCanModerate:', this.userCanModerate);
    console.log('PlayerComponent ngOnInit - player:', this.player);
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
