import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatIcon } from '@angular/material/icon';

import { EntityInspectorComponent } from '../features/entities/components/entity-inspector/entity-inspector.component';
import { ActivityFeedComponent } from '../features/incidents/components/activity-feed/activity-feed.component';
import { AppSidebarComponent, SidebarAction } from '../layouts/app-shell/sidebar/app-sidebar.component';
import { ServerStatusComponent } from '../layouts/app-shell/server-status/server-status.component';
import { LoginComponentComponent } from '../login-component/login-component.component';
import { MapComponent } from '../map/map.component';
import { DashboardFacade } from '../features/dashboard/services/dashboard.facade';

@Component({
  selector: 'app-server-dashboard',
  imports: [
    MatIcon,
    AppSidebarComponent,
    ServerStatusComponent,
    MapComponent,
    ActivityFeedComponent,
    EntityInspectorComponent,
    LoginComponentComponent,
  ],
  templateUrl: './server-dashboard.component.html',
  styleUrl: './server-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ServerDashboardComponent {
  readonly facade = inject(DashboardFacade);
  readonly activeSection = signal<SidebarAction>('overview');
  readonly sidebarCollapsed = signal(false);

  readonly averagePing = computed(() => {
    const players = this.facade.players();
    if (!players.length) return 0;
    return Math.round(players.reduce((total, player) => total + player.ping, 0) / players.length);
  });

  readonly selectedEntityId = computed(() => String(this.facade.selectedEntity()?.id ?? ''));

  selectNavigation(action: SidebarAction): void {
    if (action === 'audit') {
      this.facade.openAuditLogDialog();
      return;
    }
    if (action === 'economy') {
      this.facade.openEconomyDialog();
      return;
    }
    if (action === 'incidents') {
      this.activeSection.set(action);
      document.getElementById('incidents')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    this.activeSection.set(action);
    const target = action === 'players' ? 'management' : action === 'map' ? 'map-section' : 'overview';
    document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
