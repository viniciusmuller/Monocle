import { DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions } from '@angular/material/dialog';
import { Subscription } from 'rxjs';
import { WebsocketService } from 'src/app/services/websocket.service';
import { CombatLogEvent } from 'src/app/types/responses';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { FormsModule } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';


@Component({
    selector: 'app-combat-log-dialog',
    templateUrl: './combat-log-dialog.component.html',
    styleUrls: ['./combat-log-dialog.component.scss'],
    imports: [DatePipe, MatDialogTitle, CdkScrollable, MatDialogContent, FormsModule, MatIcon, MatDialogActions]
})
export class CombatLogDialogComponent implements OnInit, OnDestroy {
  private readonly changeDetector = inject(ChangeDetectorRef);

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
      this.changeDetector.detectChanges();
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
