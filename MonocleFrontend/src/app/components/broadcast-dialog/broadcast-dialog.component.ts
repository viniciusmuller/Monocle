import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions } from '@angular/material/dialog';
import { WebsocketService } from 'src/app/services/websocket.service';
import { Player } from 'src/app/types/models';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { FormsModule } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';

export interface BroadcastDialogData {
  players: Player[];
}

@Component({
    selector: 'app-broadcast-dialog',
    templateUrl: './broadcast-dialog.component.html',
    styleUrls: ['./broadcast-dialog.component.scss'],
    imports: [MatDialogTitle, CdkScrollable, MatDialogContent, FormsModule, MatIcon, MatDialogActions]
})
export class BroadcastDialogComponent implements OnInit {
  message: string = '';
  targetPlayerId = 'all';

  constructor(
    public dialogRef: MatDialogRef<BroadcastDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: BroadcastDialogData,
    private websocketService: WebsocketService
  ) { }

  ngOnInit(): void {
  }

  onNoClick(): void {
    this.dialogRef.close();
  }

  send(): void {
    if (this.message) {
      if (this.targetPlayerId === 'all') {
        this.websocketService.broadcastMessage(this.message);
      } else {
        this.websocketService.broadcastMessage(this.message, this.targetPlayerId || undefined);
      }
      this.dialogRef.close();
    }
  }
}
