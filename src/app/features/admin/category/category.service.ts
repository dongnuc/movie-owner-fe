import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BASE_URL } from '../../../app.config';

export interface AdminCategory {
    id: string;
    name: string;
    isActive: boolean;
}

export interface CategoryDetail {
    id: string;
    name: string;
    isActive: boolean;
    dateCreate: string;
    dateUpdate: string;
}

export interface AdminCategoryListResponse {
    items: AdminCategory[];
    pageIndex: number;
    pageSize: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

export interface CategoryFilterParams {
    pageNumber?: number;
    pageSize?: number;
    search?: string;
}

@Injectable({
    providedIn: 'root',
})
export class CategoryService {
    private http = inject(HttpClient);
    private readonly apiUrl = `${BASE_URL}/v1/categories/admin/list`;
    private readonly baseUrl = `${BASE_URL}/v1/categories`;

    /**
     * Get admin categories with pagination and optional filters
     */
    getAdminCategories(params: CategoryFilterParams): Observable<AdminCategoryListResponse> {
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

        return this.http.get<AdminCategoryListResponse>(this.apiUrl, { params: httpParams });
    }

    /**
     * Get category by ID
     */
    getCategoryById(id: string): Observable<CategoryDetail> {
        return this.http.get<CategoryDetail>(`${this.baseUrl}/${id}`);
    }

    /**
     * Create new category
     */
    createCategory(name: string): Observable<AdminCategory> {
        return this.http.post<AdminCategory>(this.baseUrl, { name });
    }

    /**
     * Update category
     */
    updateCategory(id: string, name: string, isActive: boolean): Observable<AdminCategory> {
        return this.http.put<AdminCategory>(`${this.baseUrl}/${id}`, {
            name,
            isActive,
        });
    }

    /**
     * Delete category
     */
    deleteCategory(id: string): Observable<void> {
        return this.http.delete<void>(`${this.baseUrl}/${id}`);
    }
}
