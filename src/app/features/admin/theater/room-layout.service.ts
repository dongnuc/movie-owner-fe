import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BASE_URL } from '../../../app.config';

export interface BookingSeat {
    seatIds: string[];
    rowIndex: number;
    colIndex: number;
    rowName: string;
    seatNumber: number;
    seatTypeId: string;
    seatTypeName: string;
    statusSeat: number; // 1 = available, 2 = booked, 3 = broken
    isMine: boolean; // True if the seat is owned by current user
}

export interface SeatRowLayout {
    rowIndex: number;
    rowName: string;
    seats: BookingSeat[];
}

export interface BookingRoomLayout {
    roomId: string;
    layout: SeatRowLayout[];
}

export interface SeatTypeInfo {
    id: string;
    name: string;
    color: string;
    displayName: string;
}

export interface SyncHoldingSeatsRequest {
    showingId: string;
    selectedSeatIds: string[];
}

export interface SyncHoldingSeatsResponse {
    success: boolean;
    message?: string;
}

export interface SessionRemainingResponse {
    remainingSeconds: number;
}

@Injectable({
    providedIn: 'root'
})
export class RoomLayoutService {
    private http = inject(HttpClient);
    private apiUrl = `${BASE_URL}/v1`;

    // Seat type color mapping
    private seatTypeColors: Map<string, string> = new Map([
        ['Regular', '#87CEEB'],      // Sky Blue
        ['VIP', '#FFD700'],          // Gold
        ['Couple', '#FF69B4'],       // Hot Pink
        ['Standard', '#90EE90']      // Light Green
    ]);

    /**
     * Get room layout by room ID (showing ID)
     * API endpoint: GET /api/v1/rooms/{roomId}/layout
     */
    getRoomLayout(roomId: string): Observable<BookingRoomLayout> {
        const url = `${this.apiUrl}/rooms/${roomId}/layout`;
        console.log('[RoomLayoutService] Fetching room layout from:', url);

        return this.http.get<BookingRoomLayout>(url, { withCredentials: true });
    }

    /**
     * Sync holding seats with server
     * API endpoint: POST /api/v1/showing-seats/sync
     * @param showingId The showing ID
     * @param selectedSeatIds Array of selected seat IDs
     */
    syncHoldingSeats(showingId: string, selectedSeatIds: string[]): Observable<SyncHoldingSeatsResponse> {
        const url = `${this.apiUrl}/showing-seats/sync`;
        const payload: SyncHoldingSeatsRequest = {
            showingId,
            selectedSeatIds
        };

        console.log('[RoomLayoutService] Syncing holding seats:', payload);

        return this.http.post<SyncHoldingSeatsResponse>(url, payload, { withCredentials: true });
    }

    /**
     * Get session remaining seconds for a showing
     * API endpoint: GET /api/v1/showing-seats/session-remaining-seconds/{showingId}
     * @param showingId The showing ID
     */
    getSessionRemainingSeconds(showingId: string): Observable<SessionRemainingResponse> {
        const url = `${this.apiUrl}/showing-seats/session-remaining-seconds/${showingId}`;
        console.log('[RoomLayoutService] Fetching session remaining seconds from:', url);

        return this.http.get<SessionRemainingResponse>(url, { withCredentials: true });
    }

    /**
     * Get seat type color
     */
    getSeatTypeColor(seatTypeName: string): string {
        return this.seatTypeColors.get(seatTypeName) || '#87CEEB'; // Default to Sky Blue
    }

    /**
     * Get all seat type info with colors
     */
    getSeatTypes(): SeatTypeInfo[] {
        return [
            {
                id: 'regular',
                name: 'Regular',
                color: '#87CEEB',
                displayName: 'Ghế Thường'
            },
            {
                id: 'vip',
                name: 'VIP',
                color: '#FFD700',
                displayName: 'Ghế VIP'
            },
            {
                id: 'couple',
                name: 'Couple',
                color: '#FF69B4',
                displayName: 'Ghế Couple'
            },
            {
                id: 'standard',
                name: 'Standard',
                color: '#90EE90',
                displayName: 'Ghế Standard'
            }
        ];
    }

    /**
     * Get status display info
     */
    getStatusInfo(statusSeat: number, isMine: boolean) {
        if (isMine) {
            return { class: 'seat-mine', label: 'Vé của tôi', color: '#FFA500' }; // Orange
        }

        switch (statusSeat) {
            case 1:
                return { class: 'seat-available', label: 'Có sẵn', color: '#00FF00' }; // Green
            case 2:
                return { class: 'seat-booked', label: 'Đã đặt', color: '#FF0000' }; // Red
            case 3:
                return { class: 'seat-broken', label: 'Hỏng', color: '#808080' }; // Gray
            default:
                return { class: 'seat-unavailable', label: 'Không có', color: '#CCCCCC' }; // Light Gray
        }
    }
}
