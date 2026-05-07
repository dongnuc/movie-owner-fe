import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BASE_URL } from '../../../app.config';

export interface Room {
    id: string;
    name: string;
    totalSeat: number;
    totalRow: number;
    totalCol: number;
    theaterName: string;
    isActive: boolean;
}

export interface RoomListResponse {
    items: Room[];
    pageIndex: number;
    pageSize: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPrevious: boolean;
}

export interface RoomFilterParams {
    theaterId: string;
    pageNumber: number;
    pageSize: number;
    searchQuery?: string;
    statusFilter?: 'all' | 'active' | 'inactive';
}

export interface Seat {
    groupId: string | null;
    type: 'Single' | 'Group'; // Single or Group (Couple)
    rowName: string;
    rowIndex: number;
    startColIndex: number;
    displayNumber: number;
    seatIds: string[]; // Array of seat IDs (1 for Single, 2 for Group)
    seatTypeId: string;
    seatTypeName: string;
    statusSeat: number; // 1 = active, 2 = broken, 3 = none
}

export interface SeatRow {
    rowIndex: number;
    rowName: string;
    seats: Seat[];
}

export interface RoomWithSeats {
    id: string;
    name: string;
    totalSeat: number;
    totalRow: number;
    totalCol: number;
    isActive: boolean;
    dateCreate: string;
    dateUpdate: string;
    layout: SeatRow[];
}

@Injectable({
    providedIn: 'root'
})
export class RoomService {
    private http = inject(HttpClient);
    private apiUrl = `${BASE_URL}/v1/rooms`;
    private seatsUrl = `${BASE_URL}/v1/seats`;

    /**
     * Get rooms for a theater with pagination and filtering
     */
    getRoomsByTheater(params: RoomFilterParams): Observable<RoomListResponse> {
        let httpParams = new HttpParams()
            .set('theaterId', params.theaterId)
            .set('pageNumber', params.pageNumber.toString())
            .set('pageSize', params.pageSize.toString());

        return this.http.get<RoomListResponse>(`${this.apiUrl}/admin/list`, { params: httpParams });
    }

    /**
     * Get room detail by ID
     */
    getRoomById(id: string): Observable<Room> {
        return this.http.get<Room>(`${this.apiUrl}/${id}`);
    }

    /**
     * Create a new room
     */
    createRoom(theaterId: string, name: string, totalRow: number, totalCol: number): Observable<Room> {
        return this.http.post<Room>(`${this.apiUrl}`, {
            theaterId,
            name,
            totalRow,
            totalCol
        });
    }

    /**
     * Update room
     */
    updateRoom(id: string, name: string, totalRow: number, totalCol: number, isActive: boolean): Observable<Room> {
        return this.http.put<Room>(`${this.apiUrl}/${id}`, {
            name,
            totalRow,
            totalCol,
            isActive
        });
    }

    /**
     * Delete room
     */
    deleteRoom(id: string): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }

    /**
     * Get room with seats information
     */
    getRoomWithSeats(theaterId: string, roomId: string): Observable<RoomWithSeats> {
        return this.http.get<RoomWithSeats>(`${this.apiUrl}/admin/${theaterId}/${roomId}/with-seats`);
    }

    /**
     * Batch update seats
     */
    batchUpdateSeats(request: any): Observable<any> {
        return this.http.put<any>(`${this.seatsUrl}/batch-update`, request);
    }

    /**
     * Create seats for room based on totalRow and totalCol
     */
    createSeatsForRoom(roomId: string, totalRow: number, totalCol: number): Observable<{ totalCreated: number }> {
        return this.http.post<{ totalCreated: number }>(`${this.seatsUrl}/create-for-room`, {
            roomId,
            totalRow,
            totalCol
        });
    }
}
