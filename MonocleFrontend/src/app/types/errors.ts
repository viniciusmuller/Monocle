export interface InternalServerError {
    stackTrace: string;
    code: string;
    message: string;
}

export interface UserNotFoundError {
    userId: string;
}

export interface UnauthorizedError {
    requestType: string;
    role: string;
    message: string;
}
