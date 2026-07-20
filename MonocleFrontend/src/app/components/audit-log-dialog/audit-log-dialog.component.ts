import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { Subscription } from 'rxjs';
import { WebsocketService } from 'src/app/services/websocket.service';
import { AuditEntry } from 'src/app/types/responses';

@Component({
  standalone: false,
  selector: 'app-audit-log-dialog',
  templateUrl: './audit-log-dialog.component.html',
  styleUrls: ['./audit-log-dialog.component.scss']
})
export class AuditLogDialogComponent implements OnInit, OnDestroy {
  entries: AuditEntry[] = [];
  loading = true;
  filterTarget = '';

  private subscription?: Subscription;

  constructor(
    public dialogRef: MatDialogRef<AuditLogDialogComponent>,
    private websocketService: WebsocketService
  ) { }

  ngOnInit(): void {
    this.subscription = this.websocketService.onGetAuditLog.subscribe(entries => {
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
    this.websocketService.getAuditLog(undefined, this.filterTarget || undefined);
  }

  onClose(): void {
    this.dialogRef.close();
  }
}
