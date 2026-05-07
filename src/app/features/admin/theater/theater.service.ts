import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BASE_URL } from '../../../app.config';

export interface Theater {
    id: string;
    name: string;
    location: string;
    isActive: boolean;
}

export interface TheaterListResponse {
    items: Theater[];
    pageIndex: number;
    pageSize: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPrevious: boolean;
}

export interface TheaterFilterParams {
    pageNumber?: number;
    pageSize?: number;
    search?: string;
}

@Injectable({
    providedIn: 'root',
})
export class TheaterService {
    private http = inject(HttpClient);
    private readonly apiUrl = `${BASE_URL}/v1/theaters/admin/list`;
    private readonly baseUrl = `${BASE_URL}/v1/theaters`;

    /**
     * Get admin theaters with pagination and optional filters
     */
    getAdminTheaters(params: TheaterFilterParams): Observable<TheaterListResponse> {
        let httpParams = new HttpParams();

        if (params.pageNumber !== undefined) {
            httpParams = httpParams.set('pageNumber', params.pageNumber.toString());
        }
        if (params.pageSize !== undefined) {
            httpParams = httpParams.set('pageSize', params.pageSize.toString());
        }
        if (params.search) {
            httpParams = httpParams.set('search', params.search);
        }

        return this.http.get<TheaterListResponse>(this.apiUrl, { params: httpParams });
    }

    /**
     * Get theater by ID
     */
    getTheaterById(id: string): Observable<Theater> {
        return this.http.get<Theater>(`${this.baseUrl}/${id}`);
    }

    /**
     * Create new theater
     */
    createTheater(name: string, location: string): Observable<Theater> {
        return this.http.post<Theater>(this.baseUrl, { name, location });
    }

    /**
     * Update theater
     */
    updateTheater(id: string, name: string, location: string, isActive: boolean): Observable<Theater> {
        return this.http.put<Theater>(`${this.baseUrl}/${id}`, {
            name,
            location,
            isActive,
        });
    }

    /**
     * Delete theater
     */
    deleteTheater(id: string): Observable<void> {
        return this.http.delete<void>(`${this.baseUrl}/${id}`);
    }
}
