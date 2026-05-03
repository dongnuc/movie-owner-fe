import { Component, signal, computed, effect, ChangeDetectionStrategy, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { ShowingService, Showing, ShowingFilterParams } from '../showing.service';

@Component({
  selector: 'app-list-showing-admin',
  imports: [CommonModule, FormsModule],
  templateUrl: './list-showing-admin.html',
  styleUrl: './list-showing-admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListShowingAdmin implements OnInit {
  private showingService = inject(ShowingService);
  private activatedRoute = inject(ActivatedRoute);
  private router = inject(Router);

  // State
  showings = signal<Showing[]>([]);
  isLoading = signal(false);
  error = signal<string | null>(null);

  // Theater ID from route
  theaterId = signal<string>('');

  // Pagination (from API)
  currentPage = signal(1);
  pageSize = signal(10);
  totalCount = signal(0);
  hasNextPage = signal(false);
  hasPreviousPage = signal(false);

  // Filters
  searchMovieTitle = signal('');
  searchTimeStart = signal('');
  isActiveFilter = signal<'all' | 'true' | 'false'>('all');

  // Computed properties
  displayedShowings = computed(() => this.showings());

  startIndex = computed(() => (this.currentPage() - 1) * this.pageSize() + 1);
  endIndex = computed(() => Math.min(this.currentPage() * this.pageSize(), this.totalCount()));
  totalPages = computed(() => Math.ceil(this.totalCount() / this.pageSize()));

  constructor() {
    // Reset to page 1 when filters change
    effect(() => {
      this.searchMovieTitle();
      this.searchTimeStart();
      this.isActiveFilter();
      this.currentPage.set(1);
      if (this.theaterId()) {
        this.loadShowings();
      }
    });
  }

  ngOnInit(): void {
    // Get theater ID from query params
    this.activatedRoute.queryParamMap.subscribe(params => {
      const id = params.get('theaterId');
      console.log('[ListShowingAdmin] Received theaterId from params:', id);
      if (id) {
        this.theaterId.set(id);
        console.log('[ListShowingAdmin] Theater ID set to:', this.theaterId());
        this.loadShowings();
      } else {
        console.warn('[ListShowingAdmin] theaterId not found in query params');
        this.error.set('Không tìm thấy ID rạp chiếu');
      }
    });
  }

  /**
   * Load showings from API
   */
  private loadShowings(): void {
    if (!this.theaterId()) {
      console.warn('[ListShowingAdmin] Cannot load showings: theaterId is empty');
      return;
    }

    this.isLoading.set(true);
    this.error.set(null);

    const filterParams: ShowingFilterParams = {
      theaterId: this.theaterId(),
      pageNumber: this.currentPage(),
      pageSize: this.pageSize(),
    };

    // Add search filters if provided
    if (this.searchMovieTitle()) {
      filterParams.movieTitle = this.searchMovieTitle();
    }
    if (this.searchTimeStart()) {
      filterParams.timeStart = this.searchTimeStart();
    }
    if (this.isActiveFilter() !== 'all') {
      filterParams.isActive = this.isActiveFilter() === 'true';
    }

    console.log('[ListShowingAdmin] Calling API with params:', filterParams);

    this.showingService.getTheaterShowings(filterParams).subscribe({
      next: (response) => {
        console.log('[ListShowingAdmin] API response received:', response);
        this.showings.set(response.items);
        this.totalCount.set(response.totalCount);
        this.hasNextPage.set(response.hasNextPage);
        this.hasPreviousPage.set(response.hasPrevious);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('[ListShowingAdmin] Error loading showings:', err);
        this.error.set('Lỗi khi tải danh sách lịch chiếu. Vui lòng thử lại.');
        this.isLoading.set(false);
      },
    });
  }

  /**
   * Handle search input for movie title
   */
  onSearchMovieTitle(value: string): void {
    this.searchMovieTitle.set(value);
  }

  /**
   * Handle search input for time start
   */
  onSearchTimeStart(value: string): void {
    this.searchTimeStart.set(value);
  }

  /**
   * Handle active filter change
   */
  onIsActiveFilterChange(value: string): void {
    this.isActiveFilter.set(value as 'all' | 'true' | 'false');
  }

  /**
   * Reset filters
   */
  resetFilters(): void {
    this.searchMovieTitle.set('');
    this.searchTimeStart.set('');
    this.isActiveFilter.set('all');
    this.currentPage.set(1);
    this.loadShowings();
  }

  /**
   * Go to next page
   */
  nextPage(): void {
    if (this.hasNextPage()) {
      this.currentPage.update(p => p + 1);
    }
  }

  /**
   * Go to previous page
   */
  previousPage(): void {
    if (this.hasPreviousPage()) {
      this.currentPage.update(p => p - 1);
    }
  }

  /**
   * Go to specific page
   */
  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  /**
   * Toggle showing status
   */
  toggleStatus(showing: Showing): void {
    Swal.fire({
      title: showing.isActive ? 'Vô hiệu hóa lịch chiếu?' : 'Kích hoạt lịch chiếu?',
      text: showing.isActive
        ? 'Bạn chắc chắn muốn vô hiệu hóa lịch chiếu này?'
        : 'Bạn chắc chắn muốn kích hoạt lịch chiếu này?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: showing.isActive ? 'Vô hiệu hóa' : 'Kích hoạt',
      cancelButtonText: 'Hủy',
    }).then((result) => {
      if (result.isConfirmed) {
        this.showingService.updateShowingStatus(showing.id, !showing.isActive).subscribe({
          next: () => {
            Swal.fire('Thành công!', 'Trạng thái đã được cập nhật.', 'success');
            this.loadShowings();
          },
          error: (err) => {
            console.error('Error updating showing status:', err);
            Swal.fire('Lỗi!', 'Không thể cập nhật trạng thái. Vui lòng thử lại.', 'error');
          },
        });
      }
    });
  }

  /**
   * Delete showing
   */
  deleteShowing(showing: Showing): void {
    Swal.fire({
      title: 'Xóa lịch chiếu?',
      text: `Bạn chắc chắn muốn xóa lịch chiếu "${showing.movieTitle}" vào lúc ${this.formatDateTime(
        showing.timeStart
      )}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Xóa',
      confirmButtonColor: '#d32f2f',
      cancelButtonText: 'Hủy',
    }).then((result) => {
      if (result.isConfirmed) {
        this.showingService.deleteShowing(showing.id).subscribe({
          next: () => {
            Swal.fire('Thành công!', 'Lịch chiếu đã được xóa.', 'success');
            this.loadShowings();
          },
          error: (err) => {
            console.error('Error deleting showing:', err);
            Swal.fire('Lỗi!', 'Không thể xóa lịch chiếu. Vui lòng thử lại.', 'error');
          },
        });
      }
    });
  }

  /**
   * Format datetime for display
   */
  formatDateTime(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  /**
   * Format date only
   */
  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  }

  /**
   * Format time only
   */
  formatTime(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  /**
   * Format price
   */
  formatPrice(price: number): string {
    return price.toLocaleString('vi-VN') + ' ₫';
  }

  /**
   * Go back to theater list
   */
  goBack(): void {
    this.router.navigate(['/admin/theaters']);
  }

  /**
   * View showing details (edit)
   */
  viewDetails(showing: Showing): void {
    // TODO: Navigate to edit page
    console.log('View details:', showing.id);
  }
}
