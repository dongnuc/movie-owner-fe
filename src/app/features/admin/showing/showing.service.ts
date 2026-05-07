import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BASE_URL } from '../../../app.config';

export interface Showing {
    id: string;
    movieTitle: string;
    roomName: string;
    timeStart: string; // ISO datetime
    price: number;
    maxTicketsPerUser: number;
    isActive: boolean;
    dateCreate: string; // ISO datetime
}

export interface ShowingListResponse {
    items: Showing[];
    pageIndex: number;
    pageSize: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPrevious: boolean;
}

export interface ShowingFilterParams {
    theaterId: string;
    pageNumber?: number;
    pageSize?: number;
    movieTitle?: string;
    timeStart?: string;
    isActive?: boolean;
}

@Injectable({
    providedIn: 'root',
})
export class ShowingService {
    private http = inject(HttpClient);
    private readonly baseUrl = `${BASE_URL}/v1/showings/admin/list`;

    /**
     * Get showings for a theater with pagination and optional filters
     */
    getTheaterShowings(params: ShowingFilterParams): Observable<ShowingListResponse> {
        const { theaterId, pageNumber = 1, pageSize = 10, movieTitle, timeStart, isActive } = params;

        let httpParams = new HttpParams();

        if (pageNumber !== undefined) {
            httpParams = httpParams.set('pageNumber', pageNumber.toString());
        }
        if (pageSize !== undefined) {
            httpParams = httpParams.set('pageSize', pageSize.toString());
        }
        if (movieTitle) {
            httpParams = httpParams.set('movieTitle', movieTitle);
        }
        if (timeStart) {
            httpParams = httpParams.set('timeStart', timeStart);
        }
        if (isActive !== undefined) {
            httpParams = httpParams.set('isActive', isActive.toString());
        }

        const url = `${this.baseUrl}/${theaterId}`;
        console.log('[ShowingService] Calling URL:', url, 'with params:', httpParams.keys());
        return this.http.get<ShowingListResponse>(url, { params: httpParams, withCredentials: true });
    }

    /**
     * Get showing details
     */
    getShowingDetail(showingId: string): Observable<Showing> {
        return this.http.get<Showing>(`${this.baseUrl}/${showingId}`, { withCredentials: true });
    }

    /**
     * Update showing status
     */
    updateShowingStatus(showingId: string, isActive: boolean): Observable<any> {
        return this.http.put(
            `${this.baseUrl}/${showingId}`,
            { isActive },
            { withCredentials: true }
        );
    }

    /**
     * Delete showing
     */
    deleteShowing(showingId: string): Observable<any> {
        return this.http.delete(
            `${this.baseUrl}/${showingId}`,
            { withCredentials: true }
        );
    }
}
