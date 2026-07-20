import { DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions } from '@angular/material/dialog';
import { Subscription } from 'rxjs';
import { WebsocketService } from 'src/app/services/websocket.service';
import { AuditEntry } from 'src/app/types/responses';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { FormsModule } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';


@Component({
    selector: 'app-audit-log-dialog',
    templateUrl: './audit-log-dialog.component.html',
    styleUrls: ['./audit-log-dialog.component.scss'],
    imports: [DatePipe, MatDialogTitle, CdkScrollable, MatDialogContent, FormsModule, MatIcon, MatDialogActions]
})
export class AuditLogDialogComponent implements OnInit, OnDestroy {
  private readonly changeDetector = inject(ChangeDetectorRef);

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
      this.changeDetector.detectChanges();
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
