import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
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

export interface Category {
    id: string;
    name: string;
}

export interface AdminCategory {
    id: string;
    name: string;
    isActive: boolean;
}

export interface CategoryListResponse {
    items: Category[];
    pageIndex: number;
    pageSize: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPrevious: boolean;
}

export interface AdminCategoryListResponse {
    items: AdminCategory[];
    pageIndex: number;
    pageSize: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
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
    pageNumber?: number;
    pageSize?: number;
    categoryId?: string;
    categoryName?: string;
    search?: string;
    sortBy?: string;
}

@Injectable({
    providedIn: 'root',
})
export class MovieService {
    private http = inject(HttpClient);
    private readonly apiUrl = `${BASE_URL}/v1/movies`;

    /**
     * Get paginated list of movies with optional filters
     */
    getMovies(params: MovieFilterParams): Observable<MovieListResponse> {
        let httpParams = new HttpParams();

        if (params.pageNumber !== undefined) {
            httpParams = httpParams.set('pageNumber', params.pageNumber.toString());
        }
        if (params.pageSize !== undefined) {
            httpParams = httpParams.set('pageSize', params.pageSize.toString());
        }
        if (params.categoryId) {
            httpParams = httpParams.set('categoryId', params.categoryId);
        }
        if (params.categoryName) {
            httpParams = httpParams.set('categoryName', params.categoryName);
        }
        if (params.search) {
            httpParams = httpParams.set('search', params.search);
        }
        if (params.sortBy) {
            httpParams = httpParams.set('sortBy', params.sortBy);
        }

        return this.http.get<MovieListResponse>(this.apiUrl, { params: httpParams });
    }

    /**
     * Get all available categories
     */
    getCategories(): Observable<CategoryListResponse> {
        return this.http.get<CategoryListResponse>(`${BASE_URL}/v1/categories`, {
            params: new HttpParams().set('pageNumber', '1').set('pageSize', '100')
        });
    }

    /**
     * Get admin categories with pagination
     */
    getAdminCategories(pageNumber: number = 1, pageSize: number = 10): Observable<AdminCategoryListResponse> {
        let httpParams = new HttpParams();
        httpParams = httpParams.set('pageNumber', pageNumber.toString());
        httpParams = httpParams.set('pageSize', pageSize.toString());

        return this.http.get<AdminCategoryListResponse>(
            `${BASE_URL}/v1/categories/admin/list`,
            { params: httpParams }
        );
    }

    /**
     * Get movie by ID
     */
    getMovieById(id: string): Observable<Movie> {
        return this.http.get<Movie>(`${this.apiUrl}/${id}`);
    }
}
