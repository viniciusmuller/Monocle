import { PlayerId } from "./models";

export enum RequestType {
  Unknown = "Unknown",
  Authenticate = "Authenticate",
  Players = "Players",
  Structures = "Structures",
  Barricades = "Barricades",
  Vehicles = "Vehicles",
  ServerInfo = "ServerInfo",
  PlayerScreenshot = "PlayerScreenshot",
  GameMap = "GameMap",
  KickPlayer = "KickPlayer",
  BanPlayer = "BanPlayer",
  DestroyVehicle = "DestroyVehicle",
  DestroyItem = "DestroyItem",
  GivePlayerItem = "GivePlayerItem",
  SetServerTime = "SetServerTime",
  TeleportPlayer = "TeleportPlayer",
  BroadcastMessage = "BroadcastMessage",
  HealPlayer = "HealPlayer",
  AllItems = "AllItems",
  MaximizeSkills = "MaximizeSkills",
  SpawnVehicle = "SpawnVehicle",
  ClearPlayerInventory = "ClearPlayerInventory",
  AllVehicles = "AllVehicles",
  GetAuditLog = "GetAuditLog",
  GetCombatLog = "GetCombatLog",
  MarkCombatLogReviewed = "MarkCombatLogReviewed",
  GetPlayerHistory = "GetPlayerHistory",
  SetPlayerNote = "SetPlayerNote",
  GetBalances = "GetBalances",
  SetPlayerBalance = "SetPlayerBalance",
}

// TODO: This is doing more than the necessary (should have only username and password)
export interface AuthenticationRequest {
  host: string;
  port: number;
  username: string;
  password: string;
  ssl: boolean;
}

export interface PlayerScreenshotRequest {
  userId: PlayerId;
}
