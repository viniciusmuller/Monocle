export enum ServerMessageType {
  // Responses
  Players = "Players",
  SuccessfulLogin = "SuccessfulLogin",
  Vehicles = "Vehicles",
  Barricades = "Barricades",
  Structures = "Structures",
  ServerInfo = "ServerInfo",
  PlayerScreenshot = "PlayerScreenshot",
  GameMap = "GameMap",
  AllItems = "AllItems",
  AllVehicles = "AllVehicles",
  AuditLog = "AuditLog",
  CombatLog = "CombatLog",
  PlayerHistory = "PlayerHistory",
  Balances = "Balances",

  // Events
  OnPlayerDeath = "OnPlayerDeath",
  OnPlayerMessage = "OnPlayerMessage",
  OnPlayerJoined = "OnPlayerJoined",
  OnPlayerLeft = "OnPlayerLeft",
  CombatLogAlert = "CombatLogAlert",
  RaidAlert = "RaidAlert",

  // Errors
  InvalidRequestType = "InvalidRequestType",
  UserNotFound = "UserNotFound",
  InvalidRequestData = "InvalidRequestData",
  InternalServerError = "InternalServerError",
  Unauthorized = "Unauthorized",
}

export interface ServerMessage<T> {
    type: ServerMessageType,
    data: T
}