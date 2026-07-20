import { Observable, Observer } from 'rxjs';
import { AnonymousSubject } from 'rxjs/internal/Subject';
import { Subject } from 'rxjs';
import { map } from 'rxjs/operators';
import { Injectable } from '@angular/core';
import { ServerMessage, ServerMessageType } from 'src/app/types/server';
import { Barricade, Item, ItemAssetInfo, Player, PlayerDeath, PlayerId, PlayerJoinOrLeave, PlayerMessage, ServerInfo, Structure, Vehicle, VehicleAssetInfo } from 'src/app/types/models';
import { AuditEntry, BalanceEntry, CombatLogEvent, PlayerRecord, PlayerScreenshotResponse, RaidAlert, SuccesfulAuthenticationResponse } from '../types/responses';
import { RequestType } from '../types/requests';
import { InternalServerError, UnauthorizedError, UserNotFoundError } from '../types/errors';

export interface ServerResponse {
  type: string;
}

@Injectable()
export class WebsocketService {
  private subject: AnonymousSubject<MessageEvent> | null = null;
  private connection: Subject<any> | null = null;

  // Responses
  public onLoginSuccessful: Subject<SuccesfulAuthenticationResponse> = new Subject();
  public onGetPlayers: Subject<Player[]> = new Subject();
  public onGetBarricades: Subject<Barricade[]> = new Subject();
  public onGetStructures: Subject<Structure[]> = new Subject();
  public onGetVehicles: Subject<Vehicle[]> = new Subject();
  public onGetServerInfo: Subject<ServerInfo> = new Subject();
  public onGetPlayerScreenshot: Subject<PlayerScreenshotResponse> = new Subject();
  public onGetGameMap: Subject<string> = new Subject();
  public onGetAllItems: Subject<ItemAssetInfo[]> = new Subject();
  public onGetAllVehicles: Subject<VehicleAssetInfo[]> = new Subject();
  public onGetAuditLog: Subject<AuditEntry[]> = new Subject();
  public onGetCombatLog: Subject<CombatLogEvent[]> = new Subject();
  public onGetPlayerHistory: Subject<PlayerRecord | null> = new Subject();
  public onGetBalances: Subject<BalanceEntry[]> = new Subject();

  // Events
  public onPlayerMessage: Subject<PlayerMessage> = new Subject();
  public onPlayerLeft: Subject<PlayerJoinOrLeave> = new Subject();
  public onPlayerJoin: Subject<PlayerJoinOrLeave> = new Subject();
  public onPlayerDeath: Subject<PlayerDeath> = new Subject();
  public onCombatLogAlert: Subject<CombatLogEvent> = new Subject();
  public onRaidAlert: Subject<RaidAlert> = new Subject();

  // Errors
  public internalServerError: Subject<InternalServerError> = new Subject();
  public userNotFound: Subject<UserNotFoundError> = new Subject();
  public unauthorized: Subject<UnauthorizedError> = new Subject();

  public connect(host: string, port: number, ssl: boolean) {
    let protocol = ssl ? "wss" : "ws";
    this.subject = this.create(`${protocol}://${host}:${port}`);
    this.connection = <Subject<any>>this.subject.pipe(map(this.deserialize));
    this.connection.subscribe(this.handleServerMessage.bind(this));
  }

  deserialize(response: MessageEvent): any {
    return JSON.parse(response.data);
  }

  handleServerMessage(message: ServerMessage<any>) {
    // Response
    switch (message.type) {
      case ServerMessageType.SuccessfulLogin:
        return this.onLoginSuccessful.next(message.data as SuccesfulAuthenticationResponse);

      case ServerMessageType.Players:
        return this.onGetPlayers.next(message.data as Player[]);

      case ServerMessageType.Barricades:
        return this.onGetBarricades.next(message.data as Barricade[]);

      case ServerMessageType.Structures:
        return this.onGetStructures.next(message.data as Structure[]);

      case ServerMessageType.Vehicles:
        return this.onGetVehicles.next(message.data as Vehicle[]);

      case ServerMessageType.ServerInfo:
        return this.onGetServerInfo.next(message.data as ServerInfo);

      case ServerMessageType.PlayerScreenshot:
        return this.onGetPlayerScreenshot.next(message.data as PlayerScreenshotResponse);

      case ServerMessageType.GameMap:
        return this.onGetGameMap.next(message.data as string);

      case ServerMessageType.AllItems:
        return this.onGetAllItems.next(message.data as ItemAssetInfo[]);

      case ServerMessageType.AllVehicles:
        return this.onGetAllVehicles.next(message.data as VehicleAssetInfo[]);

      case ServerMessageType.AuditLog:
        return this.onGetAuditLog.next(message.data as AuditEntry[]);

      case ServerMessageType.CombatLog:
        return this.onGetCombatLog.next(message.data as CombatLogEvent[]);

      case ServerMessageType.PlayerHistory:
        return this.onGetPlayerHistory.next(message.data as PlayerRecord | null);

      case ServerMessageType.Balances:
        return this.onGetBalances.next(message.data as BalanceEntry[]);

      // Events
      case ServerMessageType.OnPlayerMessage:
        return this.onPlayerMessage.next(message.data as PlayerMessage);

      case ServerMessageType.CombatLogAlert:
        return this.onCombatLogAlert.next(message.data as CombatLogEvent);

      case ServerMessageType.RaidAlert:
        return this.onRaidAlert.next(message.data as RaidAlert);

      case ServerMessageType.OnPlayerDeath:
        return this.onPlayerDeath.next(message.data as PlayerDeath);

      case ServerMessageType.OnPlayerLeft:
        return this.onPlayerLeft.next(message.data as PlayerJoinOrLeave);

      case ServerMessageType.OnPlayerJoined:
        return this.onPlayerJoin.next(message.data as PlayerJoinOrLeave);

      // Errors
      case ServerMessageType.InternalServerError:
        return this.internalServerError.next(message.data as InternalServerError);

      case ServerMessageType.UserNotFound:
        return this.userNotFound.next(message.data as UserNotFoundError);

      case ServerMessageType.Unauthorized:
        return this.unauthorized.next(message.data as UnauthorizedError);
    }
  }

  public getPlayers() {
    this.sendRequestType(RequestType.Players, null);
  }

  public getVehicles() {
    this.sendRequestType(RequestType.Vehicles, null);
  }

  public getBarricades() {
    this.sendRequestType(RequestType.Barricades, null);
  }

  public getGameMap() {
    this.sendRequestType(RequestType.GameMap, null);
  }

  public getStructures() {
    this.sendRequestType(RequestType.Structures, null);
  }

  public getServerDetails() {
    this.sendRequestType(RequestType.ServerInfo, null);
  }

  public getAllItems() {
    this.sendRequestType(RequestType.AllItems, null);
  }

  public getAllVehicles() {
    this.sendRequestType(RequestType.AllVehicles, null);
  }

  public kickPlayer(player: Player) {
    this.sendRequestType(RequestType.KickPlayer, player.id);
  }

  public banPlayer(player: Player) {
    this.sendRequestType(RequestType.BanPlayer, player.id);
  }

  public destroyVehicle(vehicle: Vehicle) {
    this.sendRequestType(RequestType.DestroyVehicle, { instanceId: vehicle.instanceId });
  }

  public destroyItem(item: Item) {
    this.sendRequestType(RequestType.DestroyItem, { instanceId: item.instanceId });
  }

  public getPlayerScreenshot(id: PlayerId) {
    let request = { userId: id };
    this.sendRequestType(RequestType.PlayerScreenshot, request);
  }

  public givePlayerItem(playerId: string, itemId: number, amount: number) {
    this.sendRequestType(RequestType.GivePlayerItem, { playerId, itemId, amount });
  }

  public setServerTime(time: number) {
    this.sendRequestType(RequestType.SetServerTime, { time });
  }

  public teleportPlayer(playerId: string, x?: number, y?: number, z?: number, targetPlayerId?: string) {
    this.sendRequestType(RequestType.TeleportPlayer, { playerId, x, y, z, targetPlayerId });
  }

  public broadcastMessage(message: string, targetPlayerId?: string) {
    this.sendRequestType(RequestType.BroadcastMessage, { message, targetPlayerId });
  }

  public healPlayer(playerId: string, health: boolean, food: boolean, water: boolean, stamina: boolean) {
    this.sendRequestType(RequestType.HealPlayer, { playerId, health, food, water, stamina });
  }

  public maximizeSkills(playerId: string) {
    this.sendRequestType(RequestType.MaximizeSkills, { playerId });
  }

  public spawnVehicle(playerId: string, vehicleId: number) {
    this.sendRequestType(RequestType.SpawnVehicle, { playerId, vehicleId });
  }

  public clearPlayerInventory(playerId: string) {
    this.sendRequestType(RequestType.ClearPlayerInventory, { playerId });
  }

  public getAuditLog(adminUser?: string, targetPlayer?: string, limit: number = 500) {
    this.sendRequestType(RequestType.GetAuditLog, { adminUser, targetPlayer, limit });
  }

  public getCombatLog(playerId?: string, limit: number = 500) {
    this.sendRequestType(RequestType.GetCombatLog, { playerId, limit });
  }

  public markCombatLogReviewed(id: string, note?: string) {
    this.sendRequestType(RequestType.MarkCombatLogReviewed, { id, note });
  }

  public getPlayerHistory(playerId: string) {
    this.sendRequestType(RequestType.GetPlayerHistory, { playerId });
  }

  public setPlayerNote(playerId: string, notes: string) {
    this.sendRequestType(RequestType.SetPlayerNote, { playerId, notes });
  }

  public getBalances(limit: number = 100) {
    this.sendRequestType(RequestType.GetBalances, { limit });
  }

  public setPlayerBalance(playerId: string, amount: number) {
    this.sendRequestType(RequestType.SetPlayerBalance, { playerId, amount });
  }

  private sendRequestType<T>(type: RequestType, data: T) {
    if (this.connection) {
      this.connection.next({ type, data });
    }
  }

  public login(username: string, password: string) {
    if (this.connection) {
      this.connection.next({ username, password, type: RequestType.Authenticate });
    }
  }

  // TODO: Big refactor in websocket service
  private create(url: string): AnonymousSubject<MessageEvent> {
    let ws = new WebSocket(url);
    let observable = new Observable((obs: Observer<MessageEvent>) => {
      ws.onmessage = obs.next.bind(obs);
      ws.onerror = obs.error.bind(obs);
      ws.onclose = obs.complete.bind(obs);
      return ws.close.bind(ws);
    });
    let observer = {
      error: () => { },
      complete: () => { },
      next: (data: Object) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify(data));
        }
      }
    };
    return new AnonymousSubject<MessageEvent>(observer, observable);
  }
}