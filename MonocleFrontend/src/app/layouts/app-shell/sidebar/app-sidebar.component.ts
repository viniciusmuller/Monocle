import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatIcon } from '@angular/material/icon';

export type SidebarAction = 'overview' | 'map' | 'players' | 'incidents' | 'audit' | 'economy' | 'settings';

@Component({
  selector: 'app-sidebar',
  imports: [MatIcon],
  templateUrl: './app-sidebar.component.html',
  styleUrl: './app-sidebar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppSidebarComponent {
  readonly active = input<SidebarAction>('overview');
  readonly canModerate = input(false);
  readonly collapsed = input(false);
  readonly actionSelected = output<SidebarAction>();
  readonly collapseToggled = output<void>();

  readonly navigation: ReadonlyArray<{ action: SidebarAction; label: string; icon: string; protected?: boolean }> = [
    { action: 'overview', label: 'Visão geral', icon: 'dashboard' },
    { action: 'map', label: 'Mapa', icon: 'map' },
    { action: 'players', label: 'Jogadores', icon: 'group' },
    { action: 'incidents', label: 'Incidentes', icon: 'crisis_alert', protected: true },
    { action: 'audit', label: 'Auditoria', icon: 'history', protected: true },
    { action: 'economy', label: 'Economia', icon: 'payments', protected: true },
  ];
}
