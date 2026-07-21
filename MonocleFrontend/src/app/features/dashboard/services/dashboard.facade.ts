import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ComponentType } from '@angular/cdk/portal';
import { lastValueFrom, timer } from 'rxjs';

import { WebsocketService } from '../../../services/websocket.service';
import { AuthorizedUserType } from '../../../types/enums';
import {
  Barricade,
  Base,
  Item,
  Player,
  PlayerId,
  PlayerMessage,
  SelectedEntity,
  SelectedEntityType,
  ServerInfo,
  Structure,
  Vehicle,
} from '../../../types/models';
import { AuthenticationRequest } from '../../../types/requests';
import { SuccesfulAuthenticationResponse } from '../../../types/responses';
import { ActivityEvent, ActivityKind, ActivitySeverity } from '../../incidents/models/activity-event';
import { BaseClusteringService } from '../../map/services/base-clustering.service';

const CONNECTION_TIMEOUT_MS = 10_000;

@Injectable({ providedIn: 'root' })
export class DashboardFacade {
  private readonly websocket = inject(WebsocketService);
  private readonly dialogs = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);
  private readonly baseClustering = inject(BaseClusteringService);
  private pollingStarted = false;
  private pendingLogin?: AuthenticationRequest;
  private connectionTimeoutId?: number;

  readonly loggedIn = signal(false);
  readonly isConnecting = signal(false);
  readonly connectionError = signal<string | null>(null);
  readonly players = signal<Player[]>([]);
  readonly barricades = signal<Barricade[]>([]);
  readonly structures = signal<Structure[]>([]);
  readonly vehicles = signal<Vehicle[]>([]);
  readonly bases = signal<Base[]>([]);
  readonly authentication = signal<SuccesfulAuthenticationResponse | null>(null);
  readonly serverInfo = signal<ServerInfo | null>(null);
  readonly chatLog = signal<PlayerMessage[]>([]);
  readonly activities = signal<ActivityEvent[]>([]);
  readonly selectedEntity = signal<SelectedEntity<PlayerId | string> | null>(null);
  readonly gameMapUrl = signal<string | null>(null);

  readonly selectedPlayer = computed(() => {
    const selection = this.selectedEntity();
    return selection?.type === SelectedEntityType.Player
      ? this.players().find(player => player.id === selection.id)
      : undefined;
  });

  readonly selectedVehicle = computed(() => {
    const selection = this.selectedEntity();
    return selection?.type === SelectedEntityType.Vehicle
      ? this.vehicles().find(vehicle => vehicle.instanceId === selection.id)
      : undefined;
  });

  readonly selectedBase = computed(() => {
    const selection = this.selectedEntity();
    return selection?.type === SelectedEntityType.Base
      ? this.bases().find(base => base.trackId === selection.id)
      : undefined;
  });

  readonly canModerate = computed(() => {
    const role = this.authentication()?.userType;
    return role === AuthorizedUserType.Administrator || role === AuthorizedUserType.Moderator;
  });

  readonly canAdminister = computed(
    () => this.authentication()?.userType === AuthorizedUserType.Administrator,
  );

  readonly activeIncidents = computed(
    () => this.activities().filter(event => event.kind === 'raid' || event.kind === 'combat'),
  );

  constructor() {
    this.bindRealtimeEvents();
  }

  connectAndLogin(request: AuthenticationRequest): void {
    this.clearConnectionTimeout();
    this.pendingLogin = request;
    this.isConnecting.set(true);
    this.connectionError.set(null);
    this.connectionTimeoutId = window.setTimeout(
      () => this.failConnection('O servidor não respondeu a tempo. Verifique o host, a porta e a opção SSL.'),
      CONNECTION_TIMEOUT_MS,
    );
    this.websocket.connect(request.host.trim(), request.port, request.ssl);
  }

  selectPlayer(id: PlayerId): void {
    this.selectedEntity.set({ type: SelectedEntityType.Player, id });
  }

  selectVehicle(id: string): void {
    this.selectedEntity.set({ type: SelectedEntityType.Vehicle, id });
  }

  selectBase(id: string): void {
    this.selectedEntity.set({ type: SelectedEntityType.Base, id });
  }

  clearSelection(): void {
    this.selectedEntity.set(null);
  }

  async openBroadcastDialog(): Promise<void> {
    const { BroadcastDialogComponent } = await import('../../../components/broadcast-dialog/broadcast-dialog.component');
    this.dialogs.open(BroadcastDialogComponent, {
      width: 'min(480px, calc(100vw - 32px))',
      data: { players: this.players() },
    });
  }

  async openAuditLogDialog(): Promise<void> {
    const { AuditLogDialogComponent } = await import('../../../components/audit-log-dialog/audit-log-dialog.component');
    this.openWideDialog(AuditLogDialogComponent);
  }

  async openCombatLogDialog(): Promise<void> {
    const { CombatLogDialogComponent } = await import('../../../components/combat-log-dialog/combat-log-dialog.component');
    this.openWideDialog(CombatLogDialogComponent);
  }

  async openEconomyDialog(): Promise<void> {
    const { EconomyDialogComponent } = await import('../../../components/economy-dialog/economy-dialog.component');
    this.dialogs.open(EconomyDialogComponent, {
      width: 'min(960px, calc(100vw - 32px))',
      maxHeight: '88vh',
      data: { canEdit: this.canAdminister() },
    });
  }

  watchPlayer(id: PlayerId): void {
    this.websocket.getPlayerScreenshot(id);
  }

  async banPlayer(player: Player): Promise<void> {
    if (await this.confirm('Banir jogador', `Banir ${player.name} do servidor?`, true)) {
      this.websocket.banPlayer(player);
    }
  }

  async kickPlayer(player: Player): Promise<void> {
    if (await this.confirm('Expulsar jogador', `Expulsar ${player.name} da sessão atual?`, true)) {
      this.websocket.kickPlayer(player);
    }
  }

  async destroyVehicle(vehicle: Vehicle): Promise<void> {
    if (await this.confirm('Destruir veículo', `Destruir ${vehicle.name}? Esta ação não pode ser desfeita.`, true)) {
      this.websocket.destroyVehicle(vehicle);
    }
  }

  async destroyItem(item: Item): Promise<void> {
    if (await this.confirm('Destruir item', `Destruir ${item.name}? Esta ação não pode ser desfeita.`, true)) {
      this.websocket.destroyItem(item);
    }
  }

  private bindRealtimeEvents(): void {
    this.websocket.connectionOpened.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (!this.isConnecting() || !this.pendingLogin) return;
      this.websocket.login(this.pendingLogin.username, this.pendingLogin.password);
    });
    this.websocket.connectionFailed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.failConnection('Não foi possível conectar ao servidor. Verifique o host, a porta e a opção SSL.');
    });
    this.websocket.connectionClosed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.failConnection('A conexão foi encerrada antes do login. Verifique o endereço do servidor.');
    });
    this.websocket.onLoginSuccessful.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(auth => {
      this.completeConnectionAttempt();
      this.loggedIn.set(true);
      this.isConnecting.set(false);
      this.authentication.set(auth);
      this.startPolling();
    });
    this.websocket.unauthorized.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(error => {
      this.completeConnectionAttempt();
      this.isConnecting.set(false);
      this.connectionError.set(error.message || 'Credenciais sem permissão para esta operação.');
    });
    this.websocket.internalServerError.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(error => {
      if (this.isConnecting()) {
        this.failConnection('O servidor encontrou um erro durante o login. Tente novamente.');
      }
      this.isConnecting.set(false);
      this.snackBar.open('O servidor não conseguiu concluir a solicitação.', 'Fechar', {
        horizontalPosition: 'right',
        verticalPosition: 'top',
        duration: 7000,
        panelClass: ['app-toast', 'app-toast--error'],
      });
      console.error(error.message, error.code, error.stackTrace);
    });
    this.websocket.userNotFound.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(error => {
      this.snackBar.open(`Jogador ${error.userId} não foi encontrado.`, 'Fechar', {
        horizontalPosition: 'right',
        verticalPosition: 'top',
        duration: 5000,
        panelClass: ['app-toast'],
      });
    });
    this.websocket.onGetPlayers.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(value => this.players.set(value));
    this.websocket.onGetVehicles.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(value => this.vehicles.set(value));
    this.websocket.onGetServerInfo.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(value => this.serverInfo.set(value));
    this.websocket.onGetGameMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(
      value => this.gameMapUrl.set(`data:image/png;base64,${value}`),
    );
    this.websocket.onGetBarricades.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(value => {
      this.barricades.set(value);
      this.refreshBases();
    });
    this.websocket.onGetStructures.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(value => {
      this.structures.set(value);
      this.refreshBases();
    });
    this.websocket.onPlayerMessage.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(
      message => this.chatLog.update(log => [message, ...log].slice(0, 100)),
    );
    this.websocket.onGetPlayerScreenshot.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(async response => {
      const { ScreenshotDialogComponent } = await import('../../../screenshot-dialog/screenshot-dialog.component');
      this.dialogs.open(ScreenshotDialogComponent, {
        data: { imagePath: `data:image/jpg;base64,${response.screenEncoded}` },
        maxWidth: 'calc(100vw - 32px)',
      });
    });
    this.websocket.onPlayerJoin.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(event => {
      this.addActivity('join', 'success', `${event.player.name} entrou`, 'Nova conexão no servidor.', new Date(event.time));
    });
    this.websocket.onPlayerLeft.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(event => {
      this.addActivity('leave', 'info', `${event.player.name} saiu`, 'Sessão encerrada.', new Date(event.time));
    });
    this.websocket.onPlayerDeath.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(event => {
      const detail = event.killer
        ? `${event.killer.name} eliminou ${event.dead.name} · ${event.cause}`
        : `${event.dead.name} morreu · ${event.cause}`;
      this.addActivity('death', 'warning', 'Morte registrada', detail, new Date(event.time));
    });
    this.websocket.onCombatLogAlert.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(event => {
      const player = event.playerName || event.playerId;
      const opponent = event.opponentName || event.opponentId || 'desconhecido';
      this.addActivity('combat', 'critical', 'Combat log suspeito', `${player} · oponente ${opponent}`, new Date(event.disconnectedAt));
      this.snackBar.open(`Combat log suspeito: ${player}`, 'Revisar', {
        horizontalPosition: 'right',
        verticalPosition: 'top',
        duration: 10000,
        panelClass: ['app-toast', 'app-toast--critical'],
      }).onAction().subscribe(() => this.openCombatLogDialog());
    });
    this.websocket.onRaidAlert.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(event => {
      this.addActivity(
        'raid',
        'critical',
        'Possível raid em andamento',
        `${event.playerName} · ${event.items.join(', ')}`,
        new Date(event.time),
        event.position,
      );
      this.snackBar.open(`Possível raid: ${event.playerName}`, 'Revisar', {
        horizontalPosition: 'right',
        verticalPosition: 'top',
        duration: 12000,
        panelClass: ['app-toast', 'app-toast--critical'],
      }).onAction().subscribe(() => this.openCombatLogDialog());
    });
  }

  private startPolling(): void {
    if (this.pollingStarted) return;
    this.pollingStarted = true;
    timer(0, 1000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.websocket.getPlayers());
    timer(0, 5000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.websocket.getVehicles());
    timer(0, 60000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.websocket.getBarricades();
      this.websocket.getStructures();
      this.websocket.getServerDetails();
    });
    this.websocket.getGameMap();
  }

  private failConnection(message: string): void {
    if (!this.isConnecting()) return;
    this.completeConnectionAttempt();
    this.isConnecting.set(false);
    this.connectionError.set(message);
    this.websocket.disconnect();
  }

  private completeConnectionAttempt(): void {
    this.clearConnectionTimeout();
    this.pendingLogin = undefined;
  }

  private clearConnectionTimeout(): void {
    if (this.connectionTimeoutId === undefined) return;
    window.clearTimeout(this.connectionTimeoutId);
    this.connectionTimeoutId = undefined;
  }

  private refreshBases(): void {
    this.bases.set(this.baseClustering.cluster(this.barricades(), this.structures()));
  }

  private addActivity(
    kind: ActivityKind,
    severity: ActivitySeverity,
    title: string,
    detail: string,
    occurredAt: Date,
    position?: { x: number; y: number; z: number },
  ): void {
    const event: ActivityEvent = {
      id: crypto.randomUUID(),
      kind,
      severity,
      title,
      detail,
      occurredAt,
      ...(position ? { position } : {}),
    };
    this.activities.update(events => [event, ...events].slice(0, 100));
  }

  private openWideDialog<T>(component: ComponentType<T>): void {
    this.dialogs.open(component, {
      width: 'min(960px, calc(100vw - 32px))',
      maxHeight: '88vh',
    });
  }

  private async confirm(title: string, message: string, isDangerous: boolean): Promise<boolean> {
    const { ConfirmDialogComponent } = await import('../../../confirm-dialog/confirm-dialog.component');
    const reference = this.dialogs.open(ConfirmDialogComponent, {
      width: 'min(440px, calc(100vw - 32px))',
      data: { title, message, isDangerous },
    });
    return (await lastValueFrom(reference.afterClosed())) ?? false;
  }
}
