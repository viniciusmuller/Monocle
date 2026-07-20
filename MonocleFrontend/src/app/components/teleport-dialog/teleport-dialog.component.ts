import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions } from '@angular/material/dialog';
import { WebsocketService } from 'src/app/services/websocket.service';
import { Player, ServerInfo } from 'src/app/types/models';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { MatRadioGroup, MatRadioButton } from '@angular/material/radio';
import { FormsModule } from '@angular/forms';

import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatSelect, MatOption } from '@angular/material/select';
import { MatButton } from '@angular/material/button';

export interface TeleportDialogData {
  player: Player;
  players: Player[]; // List of all players for "Teleport To Player"
  gameMap?: string; // Base64 encoded game map
  serverInfo?: ServerInfo; // Server info with map size
}

@Component({
    selector: 'app-teleport-dialog',
    templateUrl: './teleport-dialog.component.html',
    styleUrls: ['./teleport-dialog.component.scss'],
    imports: [MatDialogTitle, CdkScrollable, MatDialogContent, MatRadioGroup, FormsModule, MatRadioButton, MatFormField, MatLabel, MatSelect, MatOption, MatDialogActions, MatButton]
})
export class TeleportDialogComponent implements OnInit {
  mode: 'map' | 'player' = 'map';

  x: number = 0;
  y: number = 0;
  z: number = 0;

  targetPlayerId: string = '';
  mapClickPosition: { x: number, y: number } | null = null;
  playerCurrentPosition: { x: number, y: number } | null = null;

  constructor(
    public dialogRef: MatDialogRef<TeleportDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: TeleportDialogData,
    private websocketService: WebsocketService
  ) { }

  ngOnInit(): void {
    if (this.data.player.position) {
      this.x = this.data.player.position.x;
      this.y = this.data.player.position.y;
      this.z = this.data.player.position.z;

      // Calculate player's current position on map for visualization
      const worldSize = this.data.serverInfo?.worldSize || 2048;
      const halfSize = worldSize / 2;

      // Convert world coordinates to percentage for image display
      // Map component uses: [lat, lng] = [z, x]
      // For HTML img positioning (0-100%):
      // - percentX (horizontal) = (player.x + halfSize) / worldSize
      // - percentY (vertical) = inverted Z for Leaflet's top-left origin

      const percentX = (this.data.player.position.x + halfSize) / worldSize;
      const percentY = (-this.data.player.position.z + halfSize) / worldSize;

      this.playerCurrentPosition = {
        x: percentX * 100,
        y: percentY * 100
      };
    }
  }

  onMapClick(event: MouseEvent): void {
    const img = event.target as HTMLImageElement;
    const rect = img.getBoundingClientRect();

    // Get click position relative to image
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;

    // Convert to percentage (0-1)
    const percentX = clickX / rect.width;
    const percentY = clickY / rect.height;

    // Get map size from server info
    // WorldSize is the total playable area (e.g., 2048 for most maps)
    // Coordinates go from -worldSize/2 to +worldSize/2
    const worldSize = this.data.serverInfo?.worldSize || 2048;
    const halfSize = worldSize / 2;

    // Convert percentage to world coordinates
    // In Leaflet CRS.Simple: [lat, lng] = [z, x]
    // The map uses bounds [-half, -half] to [half, half]
    // 
    // In the map component (positionToMapPosition):
    // - Leaflet lat (vertical) = position.z * meter
    // - Leaflet lng (horizontal) = position.x * meter
    //
    // So when clicking on the map image:
    // - percentX (horizontal, 0 to 1 left to right) maps to X axis
    // - percentY (vertical, 0 to 1 top to bottom) maps to Z axis
    //
    // BUT: Leaflet's coordinate system has origin at top-left with Y increasing downward
    // So we need to invert the Z coordinate
    this.x = (percentX * worldSize) - halfSize;
    this.z = -((percentY * worldSize) - halfSize); // Inverted for Leaflet's coordinate system
    this.y = 100; // Higher default height to avoid spawning underground

    this.mapClickPosition = { x: percentX * 100, y: percentY * 100 };
  }

  onNoClick(): void {
    this.dialogRef.close();
  }

  teleport(): void {
    if (this.mode === 'map') {
      this.websocketService.teleportPlayer(this.data.player.id, this.x, this.y, this.z);
    } else {
      if (this.targetPlayerId) {
        this.websocketService.teleportPlayer(this.data.player.id, undefined, undefined, undefined, this.targetPlayerId);
      }
    }
    this.dialogRef.close();
  }
}
