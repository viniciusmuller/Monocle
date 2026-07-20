import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions } from '@angular/material/dialog';
import { Subscription } from 'rxjs';
import { WebsocketService } from 'src/app/services/websocket.service';
import { CombatLogEvent } from 'src/app/types/responses';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';


@Component({
    selector: 'app-combat-log-dialog',
    templateUrl: './combat-log-dialog.component.html',
    styleUrls: ['./combat-log-dialog.component.scss'],
    imports: [MatDialogTitle, CdkScrollable, MatDialogContent, MatFormField, MatLabel, MatInput, FormsModule, MatButton, MatIcon, MatDialogActions]
})
export class CombatLogDialogComponent implements OnInit, OnDestroy {
  entries: CombatLogEvent[] = [];
  loading = true;
  filterPlayer = '';
  noteDrafts: { [id: string]: string } = {};

  private subscription?: Subscription;

  constructor(
    public dialogRef: MatDialogRef<CombatLogDialogComponent>,
    private websocketService: WebsocketService
  ) { }

  ngOnInit(): void {
    this.subscription = this.websocketService.onGetCombatLog.subscribe(entries => {
      this.entries = entries;
      this.loading = false;
    });
    this.refresh();
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

  refresh(): void {
    this.loading = true;
    this.websocketService.getCombatLog(this.filterPlayer || undefined);
  }

  markReviewed(entry: CombatLogEvent): void {
    this.websocketService.markCombatLogReviewed(entry.id, this.noteDrafts[entry.id] || undefined);
  }

  onClose(): void {
    this.dialogRef.close();
  }
}
