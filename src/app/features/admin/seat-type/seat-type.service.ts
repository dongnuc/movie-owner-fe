import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BASE_URL } from '../../../app.config';

export interface SeatType {
    id: string;
    name: string;
    surcharge: number;
    isActive: boolean;
    dateCreate?: string;
    dateUpdate?: string;
}

export interface SeatTypeListResponse {
    items: SeatType[];
    pageIndex: number;
    pageSize: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPrevious: boolean;
}

export interface SeatTypeFilterParams {
    pageNumber: number;
    pageSize: number;
}

@Injectable({
    providedIn: 'root'
})
export class SeatTypeService {
    private http = inject(HttpClient);
    private apiUrl = `${BASE_URL}/v1/seattypes`;

    /**
     * Get seat types with pagination (server-side pagination only)
     */
    getSeatTypes(params: SeatTypeFilterParams): Observable<SeatTypeListResponse> {
        const httpParams = new HttpParams()
            .set('pageNumber', params.pageNumber.toString())
            .set('pageSize', params.pageSize.toString());

        return this.http.get<SeatTypeListResponse>(`${this.apiUrl}/admin/list`, { params: httpParams });
    }

    /**
     * Get seat type detail by ID
     */
    getSeatTypeById(id: string): Observable<SeatType> {
        return this.http.get<SeatType>(`${this.apiUrl}/admin/${id}`);
    }

    /**
     * Create a new seat type
     */
    createSeatType(name: string, surcharge: number): Observable<SeatType> {
        return this.http.post<SeatType>(`${this.apiUrl}`, {
            name,
            surcharge
        });
    }

    /**
     * Update seat type
     */
    updateSeatType(id: string, name: string, surcharge: number, isActive: boolean): Observable<SeatType> {
        return this.http.put<SeatType>(`${this.apiUrl}/${id}`, {
            name,
            surcharge,
            isActive
        });
    }

    /**
     * Delete seat type
     */
    deleteSeatType(id: string): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }

    /**
     * Get all seat types from public endpoint
     */
    getAllSeatTypes(pageNumber: number = 1, pageSize: number = 10): Observable<SeatTypeListResponse> {
        const httpParams = new HttpParams()
            .set('pageNumber', pageNumber.toString())
            .set('pageSize', pageSize.toString());

        return this.http.get<SeatTypeListResponse>(this.apiUrl, { params: httpParams });
    }
}
