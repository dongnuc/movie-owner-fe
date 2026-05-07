import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BASE_URL } from '../../app.config';

export interface LoginRequest {
    usernameOrEmail: string;
    password: string;
}

export interface RegisterRequest {
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
}

export interface AuthResponse {
    accessToken: string;
    accessTokenExpiresAt: string;
}

export interface JwtPayload {
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'?: string;
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'?: string;
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'?: string;
    jti?: string;
    exp?: number;
    iss?: string;
    aud?: string;
    [key: string]: any;
}

export interface UserInfo {
    id: string;
    email: string;
    name: string;
}

export interface ApiErrorResponse {
    type: string;
    title: string;
    status: number;
    detail: string;
    errors?: {
        code: string;
        message: string;
    };
}

export interface ConfirmEmailResponse {
    message: string;
}

export interface ResendConfirmEmailRequest {
    email: string;
}

@Injectable({
    providedIn: 'root',
})
export class AuthService {
    private http = inject(HttpClient);
    private readonly apiUrl = `${BASE_URL}/v1/auth`;

    login(credentials: LoginRequest): Observable<AuthResponse> {
        return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials, {
            withCredentials: true
        });
    }

    register(data: RegisterRequest): Observable<AuthResponse> {
        return this.http.post<AuthResponse>(`${this.apiUrl}/register`, data);
    }

    confirmEmail(userId: string, token: string): Observable<ConfirmEmailResponse> {
        return this.http.post<ConfirmEmailResponse>(`${this.apiUrl}/confirm-email`, null, {
            params: {
                userId: userId,
                token: token
            }
        });
    }

    resendConfirmEmail(email: string): Observable<ConfirmEmailResponse> {
        return this.http.post<ConfirmEmailResponse>(`${this.apiUrl}/resend-confirm-email`, {
            email: email
        });
    }

    /**
     * Refresh access token
     */
    refreshToken(): Observable<AuthResponse> {
        return this.http.post<AuthResponse>(`${this.apiUrl}/refresh`, {}, {
            withCredentials: true
        });
    }

    /**
     * Logout user and invalidate token
     */
    logout(): Observable<void> {
        return this.http.post<void>(`${this.apiUrl}/logout`, {}, {
            withCredentials: true
        });
    }

    /**
     * Parse JWT token and extract user information
     */
    parseToken(token: string): JwtPayload | null {
        try {
            const parts = token.split('.');
            if (parts.length !== 3) {
                return null;
            }

            const decoded = JSON.parse(atob(parts[1]));
            return decoded;
        } catch (error) {
            return null;
        }
    }

    /**
     * Extract user info from JWT token
     */
    extractUserInfo(token: string): UserInfo | null {
        const payload = this.parseToken(token);
        if (!payload) {
            return null;
        }

        return {
            id: payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] || '',
            email: payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] || '',
            name: payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || '',
        };
    }

    /**
     * Check if token is expired
     */
    isTokenExpired(token: string): boolean {
        const payload = this.parseToken(token);
        if (!payload || !payload.exp) {
            return true;
        }

        const expirationTime = payload.exp * 1000; // Convert to milliseconds
        return new Date().getTime() >= expirationTime;
    }
}
