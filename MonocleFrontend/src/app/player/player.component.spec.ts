import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Subject } from 'rxjs';

import { WebsocketService } from '../services/websocket.service';
import { Player } from '../types/models';
import { PlayerRecord } from '../types/responses';
import { PlayerComponent } from './player.component';

describe('PlayerComponent', () => {
  let fixture: ComponentFixture<PlayerComponent>;
  let getPlayerHistory: jasmine.Spy;
  let historyResponses: Subject<PlayerRecord | null>;

  beforeEach(async () => {
    getPlayerHistory = jasmine.createSpy('getPlayerHistory');
    historyResponses = new Subject<PlayerRecord | null>();

    await TestBed.configureTestingModule({
      imports: [PlayerComponent],
      providers: [
        { provide: MatDialog, useValue: { open: jasmine.createSpy('open') } },
        {
          provide: WebsocketService,
          useValue: {
            onGetPlayerHistory: historyResponses,
            getPlayerHistory,
          },
        },
      ],
    })
      .overrideComponent(PlayerComponent, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(PlayerComponent);
  });

  it('loads history only when the selected player id changes', () => {
    const player = createPlayer('player-1');

    fixture.componentRef.setInput('player', player);
    fixture.detectChanges();
    fixture.componentRef.setInput('player', { ...player, health: 75 });
    fixture.detectChanges();

    expect(getPlayerHistory).toHaveBeenCalledTimes(1);
    expect(getPlayerHistory).toHaveBeenCalledWith('player-1');

    fixture.componentRef.setInput('player', createPlayer('player-2'));
    fixture.detectChanges();

    expect(getPlayerHistory).toHaveBeenCalledTimes(2);
    expect(getPlayerHistory).toHaveBeenCalledWith('player-2');
  });

  it('keeps the loaded history while realtime player data refreshes', () => {
    const player = createPlayer('player-1');
    fixture.componentRef.setInput('player', player);
    fixture.detectChanges();

    historyResponses.next({
      playerId: 'player-1',
      totalSeconds: 120,
      connections: 2,
      kickCount: 0,
      warnCount: 0,
      recentConnections: [],
    });
    fixture.componentRef.setInput('player', { ...player, ping: 42 });
    fixture.detectChanges();

    expect(fixture.componentInstance.historyStatus).toBe('ready');
    expect(fixture.componentInstance.history?.connections).toBe(2);
    expect(getPlayerHistory).toHaveBeenCalledTimes(1);
  });
});

function createPlayer(id: string): Player {
  return {
    id,
    name: 'Jogador',
    isAdmin: false,
    ping: 20,
    position: { x: 0, y: 0, z: 0 },
    health: 100,
    rotation: 0,
    reputation: 0,
    equipment: {},
    groupId: '',
    items: [],
  };
}
