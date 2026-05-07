import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BASE_URL } from '../../app.config';

export interface Movie {
    id: string;
    title: string;
    description: string;
    image: string;
    basePrice: number;
    duration: number;
    categoryName: string;
}

export interface TheaterForDate {
    theaterId?: string;
    theaterName: string;
    theaterLocation: string;
    showingCount: number;
}

export interface ShowingTime {
    id: string;
    theaterId: string;
    theaterName: string;
    roomNumber: number;
    startTime: string;
    endTime: string;
    basePrice: number;
    availableSeats: number;
    totalSeats: number;
}

/**
 * Showing response from the new API endpoint
 */
export interface ShowingResponse {
    id: string;
    timeStart: string;
    price: number;
    avaiableSeats: number;
}

@Injectable({
    providedIn: 'root'
})
export class MovieUserService {
    private http = inject(HttpClient);
    private apiUrl = `${BASE_URL}/v1`;

    /**
     * Get movie detail by ID
     */
    getMovieDetail(movieId: string): Observable<Movie> {
        return this.http.get<Movie>(`${this.apiUrl}/movies/${movieId}`);
    }

    /**
     * Get theaters for selected date and movie
     * Returns theaters with their IDs for the showing endpoint
     */
    getTheatersForDate(movieId: string, date: string): Observable<TheaterForDate[]> {
        return this.http.get<TheaterForDate[]>(
            `${this.apiUrl}/showings/movie/${movieId}/theaters?date=${date}`
        );
    }

    /**
     * Get showings for selected theater, date and movie
     */
    getShowingsForTheaterAndDate(
        movieId: string,
        theaterName: string,
        date: string
    ): Observable<ShowingTime[]> {
        return this.http.get<ShowingTime[]>(
            `${this.apiUrl}/showings/movie/${movieId}/theaters/${encodeURIComponent(theaterName)}?date=${date}`
        );
    }

    /**
     * Get showings by theaterId and date for a specific movie
     * This uses the new API endpoint that accepts theaterId and date parameters
     */
    getShowingsByTheaterAndDate(
        movieId: string,
        theaterId: string,
        date: string
    ): Observable<ShowingResponse[]> {
        return this.http.get<ShowingResponse[]>(
            `${this.apiUrl}/showings/movie/${movieId}?theaterId=${theaterId}&date=${date}`
        );
    }
}
