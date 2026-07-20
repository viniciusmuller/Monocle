import { AuthorizedUserType } from "./enums";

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
