import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { Item, Player, PlayerId, ServerInfo } from '../types/models';
import { PlayerRecord } from '../types/responses';
import { WebsocketService } from '../services/websocket.service';
import { GiftItemsDialogComponent } from '../components/gift-items-dialog/gift-items-dialog.component';
import { TeleportDialogComponent } from '../components/teleport-dialog/teleport-dialog.component';
import { SpawnVehicleDialogComponent } from '../components/spawn-vehicle-dialog/spawn-vehicle-dialog.component';
import { MatIcon } from '@angular/material/icon';
import { MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle } from '@angular/material/expansion';
import { FormsModule } from '@angular/forms';
import { PlayerInventoryComponent } from '../player-inventory/player-inventory.component';
import { PlayerEquipmentComponent } from '../player-equipment/player-equipment.component';
import { TimeAgoPipe } from '../pipes/time-ago.pipe';

@Component({
    selector: 'app-player',
    templateUrl: './player.component.html',
    styleUrls: ['./player.component.scss'],
    imports: [MatIcon, MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, FormsModule, PlayerInventoryComponent, PlayerEquipmentComponent, TimeAgoPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlayerComponent implements OnChanges {
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly dialog = inject(MatDialog);
  private readonly websocketService = inject(WebsocketService);
  private activePlayerId?: PlayerId;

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
  historyStatus: 'idle' | 'loading' | 'ready' | 'empty' = 'idle';
  noteDraft = '';

  constructor() {
    this.websocketService.onGetPlayerHistory
      .pipe(takeUntilDestroyed())
      .subscribe(record => {
      // Only apply the response if it belongs to the currently selected player.
      if (this.activePlayerId && (!record || record.playerId === this.activePlayerId)) {
        this.history = record;
        this.historyStatus = record ? 'ready' : 'empty';
        this.noteDraft = record?.notes ?? '';
        this.changeDetector.markForCheck();
      }
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    const playerChange = changes['player'];
    if (!playerChange) return;

    const nextPlayerId = (playerChange.currentValue as Player | undefined)?.id;
    if (nextPlayerId === this.activePlayerId) return;

    this.activePlayerId = nextPlayerId;
    this.history = undefined;
    this.historyStatus = nextPlayerId ? 'loading' : 'idle';
    this.noteDraft = '';

    if (nextPlayerId) this.websocketService.getPlayerHistory(nextPlayerId);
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
