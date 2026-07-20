import { ChangeDetectorRef, Component, Inject, OnDestroy, OnInit, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions } from '@angular/material/dialog';
import { Subscription } from 'rxjs';
import { WebsocketService } from 'src/app/services/websocket.service';
import { BalanceEntry } from 'src/app/types/responses';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { FormsModule } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';


export interface EconomyDialogData {
  canEdit: boolean; // admins may adjust balances
}

@Component({
    selector: 'app-economy-dialog',
    templateUrl: './economy-dialog.component.html',
    styleUrls: ['./economy-dialog.component.scss'],
    imports: [MatDialogTitle, CdkScrollable, MatDialogContent, FormsModule, MatIcon, MatDialogActions]
})
export class EconomyDialogComponent implements OnInit, OnDestroy {
  private readonly changeDetector = inject(ChangeDetectorRef);

  balances: BalanceEntry[] = [];
  loading = true;
  errorMessage: string | null = null;
  filter = '';
  editDrafts: { [steamId: string]: number } = {};

  private readonly subscriptions = new Subscription();

  constructor(
    public dialogRef: MatDialogRef<EconomyDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: EconomyDialogData,
    private websocketService: WebsocketService
  ) { }

  ngOnInit(): void {
    this.subscriptions.add(this.websocketService.onGetBalances.subscribe(balances => {
      this.balances = balances;
      this.loading = false;
      this.errorMessage = null;
      this.changeDetector.detectChanges();
    }));
    this.subscriptions.add(this.websocketService.internalServerError.subscribe(() => {
      this.loading = false;
      this.errorMessage = 'A economia não está disponível neste servidor.';
      this.changeDetector.detectChanges();
    }));
    this.refresh();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  get filteredBalances(): BalanceEntry[] {
    const f = this.filter.trim().toLowerCase();
    if (!f) return this.balances;
    return this.balances.filter(b =>
      b.steamId.toLowerCase().includes(f) || (b.name || '').toLowerCase().includes(f));
  }

  refresh(): void {
    this.loading = true;
    this.errorMessage = null;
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
