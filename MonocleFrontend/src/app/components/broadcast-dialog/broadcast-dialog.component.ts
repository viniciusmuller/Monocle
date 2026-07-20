import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions } from '@angular/material/dialog';
import { WebsocketService } from 'src/app/services/websocket.service';
import { Player } from 'src/app/types/models';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { MatSelect, MatOption } from '@angular/material/select';
import { MatDivider } from '@angular/material/list';

import { MatButton } from '@angular/material/button';

export interface BroadcastDialogData {
  players: Player[];
}

@Component({
    selector: 'app-broadcast-dialog',
    templateUrl: './broadcast-dialog.component.html',
    styleUrls: ['./broadcast-dialog.component.scss'],
    imports: [MatDialogTitle, CdkScrollable, MatDialogContent, MatFormField, MatLabel, MatInput, FormsModule, MatSelect, MatOption, MatDivider, MatDialogActions, MatButton]
})
export class BroadcastDialogComponent implements OnInit {
  message: string = '';
  targetPlayerId: string | null = null; // null means global broadcast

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
