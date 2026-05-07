import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BASE_URL } from '../../../app.config';

export interface Movie {
    id: string;
    title: string;
    description?: string;
    image?: string;
    basePrice: number;
    duration: number;
    categoryName: string;
    isActive: boolean;
}

export interface MovieDetail extends Movie {
    categoryId?: string;
    dateCreate?: string;
    dateUpdate?: string;
}

export interface Category {
    id: string;
    name: string;
}

export interface CategoryListResponse {
    items: Category[];
    pageIndex: number;
    pageSize: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPrevious: boolean;
}

export interface MovieListResponse {
    items: Movie[];
    pageIndex: number;
    pageSize: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPrevious: boolean;
}

export interface MovieFilterParams {
    pageNumber: number;
    pageSize: number;
    searchQuery?: string;
    categoryName?: string;
    statusFilter?: 'all' | 'active' | 'inactive';
}

@Injectable({
    providedIn: 'root'
})
export class MovieService {
    private http = inject(HttpClient);
    private apiUrl = `${BASE_URL}/v1/movies`;

    /**
     * Get movies with pagination and filtering
     */
    getAdminMovies(params: MovieFilterParams): Observable<MovieListResponse> {
        let httpParams = new HttpParams()
            .set('pageNumber', params.pageNumber.toString())
            .set('pageSize', params.pageSize.toString());

        return this.http.get<MovieListResponse>(`${this.apiUrl}/admin/list`, { params: httpParams });
    }

    /**
     * Get movie detail by ID
     */
    getMovieById(id: string): Observable<MovieDetail> {
        return this.http.get<MovieDetail>(`${this.apiUrl}/admin/${id}`);
    }

    /**
     * Create a new movie
     */
    createMovie(
        title: string,
        basePrice: number,
        duration: number,
        categoryId: string,
        description?: string,
        image?: string,
        isActive?: boolean
    ): Observable<Movie> {
        return this.http.post<Movie>(`${this.apiUrl}`, {
            title,
            basePrice,
            duration,
            categoryId,
            description,
            image,
            isActive: isActive !== undefined ? isActive : true
        });
    }

    /**
     * Update movie
     */
    updateMovie(
        id: string,
        title: string,
        basePrice: number,
        duration: number,
        categoryId: string,
        description?: string,
        image?: string,
        isActive?: boolean
    ): Observable<MovieDetail> {
        return this.http.put<MovieDetail>(`${this.apiUrl}/${id}`, {
            title,
            basePrice,
            duration,
            categoryId,
            description,
            image,
            isActive
        });
    }

    /**
     * Update movie status only (toggle active/inactive)
     */
    updateMovieStatus(id: string, isActive: boolean): Observable<MovieDetail> {
        return this.http.put<MovieDetail>(`${this.apiUrl}/${id}/status`, {
            isActive
        });
    }

    /**
     * Delete movie
     */
    deleteMovie(id: string): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }

    /**
     * Get all categories
     */
    getCategories(): Observable<CategoryListResponse> {
        return this.http.get<CategoryListResponse>(`${BASE_URL}/v1/categories`);
    }
}
