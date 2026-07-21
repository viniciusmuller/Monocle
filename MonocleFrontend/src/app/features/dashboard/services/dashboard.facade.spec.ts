import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject } from 'rxjs';

import { WebsocketService } from '../../../services/websocket.service';
import { AuthenticationRequest } from '../../../types/requests';
import { BaseClusteringService } from '../../map/services/base-clustering.service';
import { DashboardFacade } from './dashboard.facade';

describe('DashboardFacade connection flow', () => {
  let facade: DashboardFacade;
  let websocket: ReturnType<typeof createWebsocketMock>;

  beforeEach(() => {
    websocket = createWebsocketMock();

    TestBed.configureTestingModule({
      providers: [
        DashboardFacade,
        { provide: WebsocketService, useValue: websocket },
        { provide: MatDialog, useValue: { open: jasmine.createSpy('open') } },
        { provide: MatSnackBar, useValue: { open: jasmine.createSpy('open') } },
        { provide: BaseClusteringService, useValue: { cluster: () => [] } },
      ],
    });

    facade = TestBed.inject(DashboardFacade);
  });

  it('authenticates only after the WebSocket is open', () => {
    facade.connectAndLogin(authenticationRequest());

    expect(websocket.connect).toHaveBeenCalledWith('server.example.com', 5000, true);
    expect(websocket.login).not.toHaveBeenCalled();

    websocket.connectionOpened.next();

    expect(websocket.login).toHaveBeenCalledOnceWith('admin', 'secret');
    websocket.connectionFailed.next();
  });

  it('stops loading and shows an actionable error when the connection fails', () => {
    facade.connectAndLogin(authenticationRequest());

    websocket.connectionFailed.next();

    expect(facade.isConnecting()).toBeFalse();
    expect(facade.connectionError()).toContain('host, a porta e a opção SSL');
    expect(websocket.disconnect).toHaveBeenCalled();
  });

  it('stops loading when the server does not respond before the timeout', fakeAsync(() => {
    facade.connectAndLogin(authenticationRequest());

    tick(10_000);

    expect(facade.isConnecting()).toBeFalse();
    expect(facade.connectionError()).toContain('não respondeu a tempo');
    expect(websocket.disconnect).toHaveBeenCalled();
  }));
});

function authenticationRequest(): AuthenticationRequest {
  return {
    host: ' server.example.com ',
    port: 5000,
    username: 'admin',
    password: 'secret',
    ssl: true,
  };
}

function createWebsocketMock() {
  return {
    connectionOpened: new Subject<void>(),
    connectionFailed: new Subject<void>(),
    connectionClosed: new Subject<void>(),
    onLoginSuccessful: new Subject<unknown>(),
    unauthorized: new Subject<unknown>(),
    internalServerError: new Subject<unknown>(),
    userNotFound: new Subject<unknown>(),
    onGetPlayers: new Subject<unknown>(),
    onGetVehicles: new Subject<unknown>(),
    onGetServerInfo: new Subject<unknown>(),
    onGetGameMap: new Subject<unknown>(),
    onGetBarricades: new Subject<unknown>(),
    onGetStructures: new Subject<unknown>(),
    onPlayerMessage: new Subject<unknown>(),
    onGetPlayerScreenshot: new Subject<unknown>(),
    onPlayerJoin: new Subject<unknown>(),
    onPlayerLeft: new Subject<unknown>(),
    onPlayerDeath: new Subject<unknown>(),
    onCombatLogAlert: new Subject<unknown>(),
    onRaidAlert: new Subject<unknown>(),
    connect: jasmine.createSpy('connect'),
    disconnect: jasmine.createSpy('disconnect'),
    login: jasmine.createSpy('login'),
    getPlayers: jasmine.createSpy('getPlayers'),
    getVehicles: jasmine.createSpy('getVehicles'),
    getBarricades: jasmine.createSpy('getBarricades'),
    getStructures: jasmine.createSpy('getStructures'),
    getServerDetails: jasmine.createSpy('getServerDetails'),
    getGameMap: jasmine.createSpy('getGameMap'),
  };
}
