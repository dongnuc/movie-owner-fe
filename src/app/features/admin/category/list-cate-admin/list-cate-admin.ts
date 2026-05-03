import { Component, signal, computed, ChangeDetectionStrategy, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { CategoryService } from '../category.service';

// Define interface for Category
export interface Category {
  id: string;
  name: string;
  status: 'active' | 'inactive';
}

@Component({
  selector: 'app-list-cate-admin',
  imports: [CommonModule, FormsModule],
  templateUrl: './list-cate-admin.html',
  styleUrl: './list-cate-admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListCateAdmin implements OnInit {
  private categoryService = inject(CategoryService);
  private router = inject(Router);

  // State
  allCategories = signal<Category[]>([]);
  isLoading = signal(false);
  error = signal<string | null>(null);

  // Pagination (from API)
  currentPage = signal(1);
  pageSize = signal(10);
  totalCount = signal(0);
  hasNextPage = signal(false);
  hasPreviousPage = signal(false);

  // Filters (client-side)
  searchQuery = signal('');
  statusFilter = signal<'all' | 'active' | 'inactive'>('all');

  // Modal state
  isModalOpen = signal(false);
  newCategoryName = signal('');
  newCategoryStatus = signal<'active' | 'inactive'>('active');
  modalError = signal<string | null>(null);
  isCreating = signal(false);

  // Toggle status state
  togglingCategoryId = signal<string | null>(null);

  // Computed properties for client-side filtering
  filteredCategories = computed(() => {
    let result = [...this.allCategories()];

    if (this.searchQuery()) {
      const query = this.searchQuery().toLowerCase();
      result = result.filter(c => c.name.toLowerCase().includes(query));
    }

    if (this.statusFilter() !== 'all') {
      result = result.filter(c => c.status === this.statusFilter());
    }

    return result;
  });

  // Display categories (filtered client-side)
  displayedCategories = computed(() => this.filteredCategories());

  totalPages = computed(() => Math.ceil(this.totalCount() / this.pageSize()));
  startIndex = computed(() => (this.currentPage() - 1) * this.pageSize() + 1);
  endIndex = computed(() => Math.min(this.startIndex() + this.displayedCategories().length - 1, this.totalCount()));

  constructor() { }

  ngOnInit() {
    this.loadCategories();
  }

  /**
   * Load categories from API
   */
  private loadCategories() {
    this.isLoading.set(true);
    this.error.set(null);

    this.categoryService.getAdminCategories({
      pageNumber: this.currentPage(),
      pageSize: this.pageSize(),
    }).subscribe({
      next: (response) => {
        console.log('[ListCateAdmin] Categories loaded:', response);

        // Map API response to component's Category interface
        const categories: Category[] = response.items.map(item => ({
          id: item.id,
          name: item.name,
          status: item.isActive ? 'active' : 'inactive',
        }));

        this.allCategories.set(categories);
        this.totalCount.set(response.totalCount);
        this.hasNextPage.set(response.hasNextPage);
        this.hasPreviousPage.set(response.hasPreviousPage);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('[ListCateAdmin] Error loading categories:', error);
        this.error.set('Lỗi khi tải danh sách danh mục');
        this.isLoading.set(false);
      }
    });
  }

  /**
   * Handle search input
   */
  onSearch(value: string) {
    this.searchQuery.set(value);
  }

  /**
   * Handle status filter
   */
  onStatusFilterChange(status: 'all' | 'active' | 'inactive') {
    this.statusFilter.set(status);
  }

  /**
   * Handle page size change
   */
  onPageSizeChange(newPageSize: number) {
    this.pageSize.set(newPageSize);
    this.currentPage.set(1); // Reset to first page
    this.loadCategories();
  }

  /**
   * Go to next page
   */
  nextPage() {
    if (this.hasNextPage()) {
      this.currentPage.update(p => p + 1);
      this.loadCategories();
    }
  }

  /**
   * Go to previous page
   */
  previousPage() {
    if (this.hasPreviousPage()) {
      this.currentPage.update(p => p - 1);
      this.loadCategories();
    }
  }

  /**
   * Go to specific page
   */
  goToPage(page: number) {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
      this.loadCategories();
    }
  }

  /**
   * Toggle category status with confirmation
   */
  toggleStatus(category: Category) {
    const newStatus = category.status === 'active' ? 'inactive' : 'active';
    const statusText = newStatus === 'active' ? 'Kích hoạt' : 'Vô hiệu hóa';
    const action = newStatus === 'active' ? 'kích hoạt' : 'vô hiệu hóa';

    // Show confirmation dialog
    Swal.fire({
      icon: 'question',
      title: 'Xác nhận',
      text: `Bạn có chắc chắn muốn ${action} thể loại "${category.name}"?`,
      confirmButtonText: 'Xác nhận',
      cancelButtonText: 'Hủy',
      showCancelButton: true,
      confirmButtonColor: '#3498db',
      cancelButtonColor: '#6c757d'
    }).then((result) => {
      if (result.isConfirmed) {
        this.performToggleStatus(category, newStatus, statusText);
      }
    });
  }

  /**
   * Perform the actual toggle status API call
   */
  private performToggleStatus(category: Category, newStatus: 'active' | 'inactive', statusText: string) {
    this.togglingCategoryId.set(category.id);

    this.categoryService.updateCategory(category.id, category.name, newStatus === 'active').subscribe({
      next: () => {
        this.togglingCategoryId.set(null);
        category.status = newStatus;
        console.log('[ListCateAdmin] Category status updated:', category.id);

        Swal.fire({
          icon: 'success',
          title: 'Thành công!',
          text: `Thể loại "${category.name}" đã được ${statusText.toLowerCase()} thành công`,
          confirmButtonText: 'OK',
          timer: 2000,
          timerProgressBar: true
        });
      },
      error: (error) => {
        this.togglingCategoryId.set(null);
        console.error('[ListCateAdmin] Error updating category status:', error);

        let errorMessage = 'Lỗi khi cập nhật trạng thái danh mục';
        if (error?.error?.detail) {
          errorMessage = error.error.detail;
        } else if (error?.error?.errors?.message) {
          errorMessage = error.error.errors.message;
        }

        Swal.fire({
          icon: 'error',
          title: 'Lỗi!',
          text: errorMessage,
          confirmButtonText: 'OK'
        });
      }
    });
  }

  /**
   * Navigate to category detail page for editing
   */
  viewCategoryDetail(id: string) {
    this.router.navigate(['/admin/categories', id]);
    console.log('[ListCateAdmin] Navigate to category detail:', id);
  }

  /**
   * Delete category
   */
  deleteCategory(id: string) {
    const category = this.allCategories().find(c => c.id === id);
    const categoryName = category?.name || 'danh mục';

    Swal.fire({
      icon: 'warning',
      title: 'Xác nhận xóa',
      text: `Bạn có chắc chắn muốn xóa "${categoryName}"? Hành động này không thể hoàn tác.`,
      confirmButtonText: 'Xóa',
      cancelButtonText: 'Hủy',
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d'
    }).then((result) => {
      if (result.isConfirmed) {
        this.categoryService.deleteCategory(id).subscribe({
          next: () => {
            console.log('[ListCateAdmin] Category deleted:', id);

            Swal.fire({
              icon: 'success',
              title: 'Đã xóa!',
              text: `Thể loại "${categoryName}" đã được xóa thành công`,
              confirmButtonText: 'OK',
              timer: 2000,
              timerProgressBar: true
            });

            this.loadCategories();
          },
          error: (error) => {
            console.error('[ListCateAdmin] Error deleting category:', error);
            Swal.fire({
              icon: 'error',
              title: 'Lỗi!',
              text: 'Lỗi khi xóa danh mục. Vui lòng thử lại.',
              confirmButtonText: 'OK'
            });
          }
        });
      }
    });
  }

  /**
   * Open create category modal
   */
  addCategory() {
    this.openCreateModal();
  }

  /**
   * Open modal and reset form
   */
  private openCreateModal() {
    this.newCategoryName.set('');
    this.newCategoryStatus.set('active');
    this.modalError.set(null);
    this.isModalOpen.set(true);
    console.log('[ListCateAdmin] Create modal opened');
  }

  /**
   * Close modal
   */
  closeCreateModal() {
    this.isModalOpen.set(false);
    this.newCategoryName.set('');
    this.newCategoryStatus.set('active');
    this.modalError.set(null);
    console.log('[ListCateAdmin] Create modal closed');
  }

  /**
   * Submit create category form
   */
  submitCreateCategory() {
    const categoryName = this.newCategoryName().trim();

    // Validation
    if (!categoryName) {
      this.modalError.set('Vui lòng nhập tên thể loại');
      return;
    }

    this.isCreating.set(true);
    this.modalError.set(null);

    this.categoryService.createCategory(categoryName).subscribe({
      next: (response) => {
        console.log('[ListCateAdmin] Category created successfully:', response);
        this.isCreating.set(false);
        this.closeCreateModal();

        // Show success notification
        Swal.fire({
          icon: 'success',
          title: 'Thành công!',
          text: `Thể loại "${response.name}" đã được tạo thành công`,
          confirmButtonText: 'OK',
          timer: 3000,
          timerProgressBar: true
        });

        // Reload categories
        this.currentPage.set(1);
        this.loadCategories();
      },
      error: (error) => {
        console.error('[ListCateAdmin] Error creating category:', error);
        this.isCreating.set(false);
        this.handleCreateError(error);
      }
    });
  }

  /**
   * Handle create category error response
   */
  private handleCreateError(error: any) {
    let errorMessage = 'Lỗi khi tạo thể loại';

    // Parse API error response
    if (error?.error?.detail) {
      errorMessage = error.error.detail;
    } else if (error?.error?.errors?.message) {
      errorMessage = error.error.errors.message;
    } else if (error?.error?.message) {
      errorMessage = error.error.message;
    }

    this.modalError.set(errorMessage);
  }

  /**
   * Reset filters
   */
  resetFilters() {
    this.searchQuery.set('');
    this.statusFilter.set('all');
  }
}
