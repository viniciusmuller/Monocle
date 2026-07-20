import { AuthorizedUserType } from "./enums";
import { Position } from "./models";

export interface PlayerScreenshotResponse {
    playerId: string;
    screenEncoded: string;
}

export interface SuccesfulAuthenticationResponse {
    userType: AuthorizedUserType
}

export interface AuditEntry {
    timestamp: string;       // ISO UTC
    adminUser: string;
    action: string;          // RequestType name
    targetPlayer?: string;
    params?: string;         // raw JSON of the request data
}

export interface BalanceEntry {
    steamId: string;
    balance: number;
    name?: string;
}

export interface RaidAlert {
    playerId: string;
    playerName: string;
    position: Position;
    items: string[];
    time: string;      // ISO UTC
}

export interface PlayerRecord {
    playerId: string;
    name?: string;
    firstSeen?: string;        // ISO UTC
    lastSeen?: string;         // ISO UTC
    totalSeconds: number;
    connections: number;
    kickCount: number;
    warnCount: number;
    notes?: string;
    recentConnections: string[];  // ISO UTC, newest first
}

export interface CombatLogEvent {
    id: string;
    playerId: string;
    playerName?: string;
    opponentId?: string;
    opponentName?: string;
    lastPvpDamageAt: string;   // ISO UTC
    disconnectedAt: string;    // ISO UTC
    reviewed: boolean;
    staffNote?: string;
}
