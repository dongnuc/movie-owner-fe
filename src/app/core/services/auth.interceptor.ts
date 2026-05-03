import { Injectable, inject } from '@angular/core';
import {
    HttpRequest,
    HttpHandler,
    HttpEvent,
    HttpInterceptor,
    HttpErrorResponse,
} from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, switchMap, filter, take } from 'rxjs/operators';
import { TokenStorageService } from './token-storage.service';
import { AuthService } from './auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
    private tokenStorage = inject(TokenStorageService);
    private authService = inject(AuthService);
    private isRefreshing = false;
    private refreshTokenSubject: BehaviorSubject<any> = new BehaviorSubject<any>(null);

    intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
        console.log('[Interceptor] Processing request:', request.url);

        if (request.url.includes('/auth/refresh')) {
            return next.handle(request);
        }

        // Get access token if available
        const accessToken = this.tokenStorage.getAccessToken();

        // Check if token is about to expire (within 5 seconds)
        if (accessToken && this.tokenStorage.isAccessTokenAboutToExpire()) {
            return this.refreshTokenAndRetry(request, next);
        }


        if (accessToken) {
            console.log('[Interceptor] AccessToken found, adding to request headers');
            // Add access token to request headers
            request = this.addTokenToRequest(request, accessToken);
        } else {
            console.warn('[Interceptor] No accessToken found in localStorage');
        }

        return next.handle(request).pipe(
            catchError((error) => {
                console.error('[Interceptor] HTTP Error:', error);

                if (error instanceof HttpErrorResponse && error.status === 401) {
                    const accessToken = this.tokenStorage.getAccessToken();

                    if (accessToken) {
                        this.tokenStorage.clear();
                        window.location.href = '/login';
                    }
                    return throwError(() => error);
                }
                return throwError(() => error);
            })
        );
    }

    /**
     * Refresh token and retry the original request
     */
    private refreshTokenAndRetry(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
        const accessToken = this.tokenStorage.getAccessToken();
        if (!accessToken) {
            return next.handle(request); //  bỏ qua luôn
        }

        if (!this.isRefreshing) {
            this.isRefreshing = true;
            this.refreshTokenSubject.next(null);

            return this.authService.refreshToken().pipe(
                switchMap((response) => {
                    console.log('[Interceptor] Token refreshed successfully');
                    this.isRefreshing = false;

                    // Update token atomically
                    this.tokenStorage.saveAccessTokenData(response.accessToken, response.accessTokenExpiresAt);
                    this.refreshTokenSubject.next(response.accessToken);

                    // Retry original request with new token
                    return next.handle(this.addTokenToRequest(request, response.accessToken));
                }),
                catchError((error) => {
                    console.error('[Interceptor] Token refresh failed:', error);
                    this.isRefreshing = false;
                    this.refreshTokenSubject.next(null);

                    // Refresh failed, clear and redirect to login
                    this.tokenStorage.clear();
                    window.location.href = '/login';
                    return throwError(() => new Error('Token refresh failed'));
                })
            );
        } else {
            // If already refreshing, wait for new token and retry
            return this.refreshTokenSubject.pipe(
                filter((token) => token != null),
                take(1),
                switchMap((token) => {
                    console.log('[Interceptor] Using refreshed token from queue');
                    return next.handle(this.addTokenToRequest(request, token));
                })
            );
        }
    }

    /**
     * Add access token to request headers
     */
    private addTokenToRequest(request: HttpRequest<any>, token: string): HttpRequest<any> {
        if (!token) {
            console.error('[Interceptor] Token is empty, cannot add to request');
            return request;
        }

        console.log('[Interceptor] Adding Bearer token to Authorization header');
        return request.clone({
            setHeaders: {
                Authorization: `Bearer ${token}`,
            },
            withCredentials: true,
        });
    }
}
