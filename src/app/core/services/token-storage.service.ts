import { Injectable } from '@angular/core';

@Injectable({
    providedIn: 'root',
})
export class TokenStorageService {
    private readonly ACCESS_TOKEN_KEY = 'accessToken';
    private readonly ACCESS_TOKEN_EXPIRES_AT_KEY = 'accessTokenExpiresAt';
    private readonly USER_INFO_KEY = 'user';

    /**
     * Set access token in localStorage
     */
    setAccessToken(token: string): void {
        if (!token) {
            console.error('[TokenStorage] Attempted to set empty access token');
            return;
        }
        localStorage.setItem(this.ACCESS_TOKEN_KEY, token);
    }

    /**
     * Set access token expiration time in localStorage
     */
    setAccessTokenExpiresAt(expiresAt: string): void {
        if (!expiresAt) {
            console.error('[TokenStorage] Attempted to set empty expiresAt');
            return;
        }
        // Validate the date format
        try {
            new Date(expiresAt).getTime();
        } catch (error) {
            console.error('[TokenStorage] Invalid date format for expiresAt:', expiresAt);
            return;
        }
        localStorage.setItem(this.ACCESS_TOKEN_EXPIRES_AT_KEY, expiresAt);
    }

    /**
     * Get access token from localStorage
     */
    getAccessToken(): string | null {
        return localStorage.getItem(this.ACCESS_TOKEN_KEY);
    }

    /**
     * Save both access token and expiration time atomically
     * This ensures both are saved together, preventing orphaned tokens
     */
    saveAccessTokenData(token: string, expiresAt: string): void {
        if (!token || !expiresAt) {
            console.error('[TokenStorage] Cannot save incomplete token data');
            return;
        }

        try {
            // Validate date format
            new Date(expiresAt).getTime();

            // Save both atomically
            localStorage.setItem(this.ACCESS_TOKEN_KEY, token);
            localStorage.setItem(this.ACCESS_TOKEN_EXPIRES_AT_KEY, expiresAt);
            console.log('[TokenStorage] AccessToken data saved successfully');
        } catch (error) {
            console.error('[TokenStorage] Failed to save token data:', error);
        }
    }

    /**
     * Get access token expiration time from localStorage
     */
    getAccessTokenExpiresAt(): string | null {
        return localStorage.getItem(this.ACCESS_TOKEN_EXPIRES_AT_KEY);
    }

    /**
     * Check if access token is about to expire (within 5 seconds)
     * Only returns true if BOTH token and expiresAt exist
     */
    isAccessTokenAboutToExpire(): boolean {
        const accessToken = this.getAccessToken();
        const expiresAt = this.getAccessTokenExpiresAt();

        // If either token or expiresAt is missing, token is invalid
        if (!accessToken || !expiresAt) {
            return true;
        }

        try {
            const expirationTime = new Date(expiresAt).getTime();
            const currentTime = new Date().getTime();
            const timeUntilExpiry = expirationTime - currentTime;

            // Return true if token expires within 5 seconds (5000ms)
            return timeUntilExpiry < 5000;
        } catch (error) {
            console.error('[TokenStorage] Invalid expiresAt format:', expiresAt);
            return true; // Treat as expired if date parsing fails
        }
    }

    /**
     * Check if access token exists and is valid
     */
    hasValidAccessToken(): boolean {
        const accessToken = this.getAccessToken();
        const expiresAt = this.getAccessTokenExpiresAt();

        if (!accessToken || !expiresAt) {
            return false;
        }

        try {
            const expirationTime = new Date(expiresAt).getTime();
            const currentTime = new Date().getTime();
            return expirationTime > currentTime;
        } catch (error) {
            console.error('[TokenStorage] Invalid token data');
            return false;
        }
    }

    /**
     * Set user info in localStorage
     */
    setUserInfo(userInfo: any): void {
        localStorage.setItem(this.USER_INFO_KEY, JSON.stringify(userInfo));
    }

    /**
     * Get user info from localStorage
     */
    getUserInfo(): any {
        const userInfo = localStorage.getItem(this.USER_INFO_KEY);
        return userInfo ? JSON.parse(userInfo) : null;
    }

    /**
     * Clear all tokens and user info
     */
    clear(): void {
        localStorage.removeItem(this.ACCESS_TOKEN_KEY);
        localStorage.removeItem(this.ACCESS_TOKEN_EXPIRES_AT_KEY);
        localStorage.removeItem(this.USER_INFO_KEY);
    }
}
