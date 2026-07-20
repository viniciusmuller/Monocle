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

  // Events
  OnPlayerDeath = "OnPlayerDeath",
  OnPlayerMessage = "OnPlayerMessage",
  OnPlayerJoined = "OnPlayerJoined",
  OnPlayerLeft = "OnPlayerLeft",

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