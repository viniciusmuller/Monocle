import { Component, Inject, OnDestroy, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Subscription } from 'rxjs';
import { WebsocketService } from 'src/app/services/websocket.service';
import { BalanceEntry } from 'src/app/types/responses';

export interface EconomyDialogData {
  canEdit: boolean; // admins may adjust balances
}

@Component({
  standalone: false,
  selector: 'app-economy-dialog',
  templateUrl: './economy-dialog.component.html',
  styleUrls: ['./economy-dialog.component.scss']
})
export class EconomyDialogComponent implements OnInit, OnDestroy {
  balances: BalanceEntry[] = [];
  loading = true;
  filter = '';
  editDrafts: { [steamId: string]: number } = {};

  private subscription?: Subscription;

  constructor(
    public dialogRef: MatDialogRef<EconomyDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: EconomyDialogData,
    private websocketService: WebsocketService
  ) { }

  ngOnInit(): void {
    this.subscription = this.websocketService.onGetBalances.subscribe(balances => {
      this.balances = balances;
      this.loading = false;
    });
    this.refresh();
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

  get filteredBalances(): BalanceEntry[] {
    const f = this.filter.trim().toLowerCase();
    if (!f) return this.balances;
    return this.balances.filter(b =>
      b.steamId.toLowerCase().includes(f) || (b.name || '').toLowerCase().includes(f));
  }

  refresh(): void {
    this.loading = true;
    this.websocketService.getBalances();
  }

  save(entry: BalanceEntry): void {
    const amount = this.editDrafts[entry.steamId];
    if (amount !== undefined && amount !== null) {
      this.websocketService.setPlayerBalance(entry.steamId, amount);
    }
  }

  onClose(): void {
    this.dialogRef.close();
  }
}
