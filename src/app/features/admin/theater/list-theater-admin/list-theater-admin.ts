import { Component, signal, computed, ChangeDetectionStrategy, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { TheaterService } from '../theater.service';

// Define interface for Theater
export interface Theater {
  id: string;
  name: string;
  location: string;
  status: 'active' | 'inactive';
}

@Component({
  selector: 'app-list-theater-admin',
  imports: [CommonModule, FormsModule],
  templateUrl: './list-theater-admin.html',
  styleUrl: './list-theater-admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListTheaterAdmin implements OnInit {
  private theaterService = inject(TheaterService);
  private router = inject(Router);

  // State
  allTheaters = signal<Theater[]>([]);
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
  newTheaterName = signal('');
  newTheaterLocation = signal('');
  modalError = signal<string | null>(null);
  isCreating = signal(false);

  // Toggle status state
  togglingTheaterId = signal<string | null>(null);

  // Computed properties for client-side filtering
  filteredTheaters = computed(() => {
    let result = [...this.allTheaters()];

    if (this.searchQuery()) {
      const query = this.searchQuery().toLowerCase();
      result = result.filter(t =>
        t.name.toLowerCase().includes(query) ||
        t.location.toLowerCase().includes(query)
      );
    }

    if (this.statusFilter() !== 'all') {
      result = result.filter(t => t.status === this.statusFilter());
    }

    return result;
  });

  // Display theaters (filtered client-side)
  displayedTheaters = computed(() => this.filteredTheaters());

  totalPages = computed(() => Math.ceil(this.totalCount() / this.pageSize()));
  startIndex = computed(() => (this.currentPage() - 1) * this.pageSize() + 1);
  endIndex = computed(() => Math.min(this.startIndex() + this.displayedTheaters().length - 1, this.totalCount()));

  constructor() { }

  ngOnInit() {
    this.loadTheaters();
  }

  /**
   * Load theaters from API
   */
  private loadTheaters() {
    this.isLoading.set(true);
    this.error.set(null);

    this.theaterService.getAdminTheaters({
      pageNumber: this.currentPage(),
      pageSize: this.pageSize(),
    }).subscribe({
      next: (response) => {
        console.log('[ListTheaterAdmin] Theaters loaded:', response);

        // Map API response to component's Theater interface
        const theaters: Theater[] = response.items.map(item => ({
          id: item.id,
          name: item.name,
          location: item.location,
          status: item.isActive ? 'active' : 'inactive',
        }));

        this.allTheaters.set(theaters);
        this.totalCount.set(response.totalCount);
        this.hasNextPage.set(response.hasNextPage);
        this.hasPreviousPage.set(response.hasPrevious);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('[ListTheaterAdmin] Error loading theaters:', error);
        this.error.set('Lỗi khi tải danh sách rạp chiếu');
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
    this.loadTheaters();
  }

  /**
   * Go to next page
   */
  nextPage() {
    if (this.hasNextPage()) {
      this.currentPage.update(p => p + 1);
      this.loadTheaters();
    }
  }

  /**
   * Go to previous page
   */
  previousPage() {
    if (this.hasPreviousPage()) {
      this.currentPage.update(p => p - 1);
      this.loadTheaters();
    }
  }

  /**
   * Go to specific page
   */
  goToPage(page: number) {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
      this.loadTheaters();
    }
  }

  /**
   * Toggle theater status with confirmation
   */
  toggleStatus(theater: Theater) {
    const newStatus = theater.status === 'active' ? 'inactive' : 'active';
    const statusText = newStatus === 'active' ? 'Kích hoạt' : 'Vô hiệu hóa';
    const action = newStatus === 'active' ? 'kích hoạt' : 'vô hiệu hóa';

    // Show confirmation dialog
    Swal.fire({
      icon: 'question',
      title: 'Xác nhận',
      text: `Bạn có chắc chắn muốn ${action} rạp chiếu "${theater.name}"?`,
      confirmButtonText: 'Xác nhận',
      cancelButtonText: 'Hủy',
      showCancelButton: true,
      confirmButtonColor: '#3498db',
      cancelButtonColor: '#6c757d'
    }).then((result) => {
      if (result.isConfirmed) {
        this.performToggleStatus(theater, newStatus, statusText);
      }
    });
  }

  /**
   * Perform the actual toggle status API call
   */
  private performToggleStatus(theater: Theater, newStatus: 'active' | 'inactive', statusText: string) {
    this.togglingTheaterId.set(theater.id);

    this.theaterService.updateTheater(theater.id, theater.name, theater.location, newStatus === 'active').subscribe({
      next: () => {
        this.togglingTheaterId.set(null);
        theater.status = newStatus;
        console.log('[ListTheaterAdmin] Theater status updated:', theater.id);

        Swal.fire({
          icon: 'success',
          title: 'Thành công!',
          text: `Rạp chiếu "${theater.name}" đã được ${statusText.toLowerCase()} thành công`,
          confirmButtonText: 'OK',
          timer: 2000,
          timerProgressBar: true
        });
      },
      error: (error) => {
        this.togglingTheaterId.set(null);
        console.error('[ListTheaterAdmin] Error updating theater status:', error);

        let errorMessage = 'Lỗi khi cập nhật trạng thái rạp chiếu';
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
   * Delete theater
   */
  deleteTheater(id: string) {
    const theater = this.allTheaters().find(t => t.id === id);
    const theaterName = theater?.name || 'rạp chiếu';

    Swal.fire({
      icon: 'warning',
      title: 'Xác nhận xóa',
      text: `Bạn có chắc chắn muốn xóa "${theaterName}"? Hành động này không thể hoàn tác.`,
      confirmButtonText: 'Xóa',
      cancelButtonText: 'Hủy',
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d'
    }).then((result) => {
      if (result.isConfirmed) {
        this.theaterService.deleteTheater(id).subscribe({
          next: () => {
            console.log('[ListTheaterAdmin] Theater deleted:', id);

            Swal.fire({
              icon: 'success',
              title: 'Đã xóa!',
              text: `Rạp chiếu "${theaterName}" đã được xóa thành công`,
              confirmButtonText: 'OK',
              timer: 2000,
              timerProgressBar: true
            });

            this.loadTheaters();
          },
          error: (error) => {
            console.error('[ListTheaterAdmin] Error deleting theater:', error);
            Swal.fire({
              icon: 'error',
              title: 'Lỗi!',
              text: 'Lỗi khi xóa rạp chiếu. Vui lòng thử lại.',
              confirmButtonText: 'OK'
            });
          }
        });
      }
    });
  }

  /**
   * Open create theater modal
   */
  addTheater() {
    this.openCreateModal();
  }

  /**
   * Open modal and reset form
   */
  private openCreateModal() {
    this.newTheaterName.set('');
    this.newTheaterLocation.set('');
    this.modalError.set(null);
    this.isModalOpen.set(true);
    console.log('[ListTheaterAdmin] Create modal opened');
  }

  /**
   * Close modal
   */
  closeCreateModal() {
    this.isModalOpen.set(false);
    this.newTheaterName.set('');
    this.newTheaterLocation.set('');
    this.modalError.set(null);
    console.log('[ListTheaterAdmin] Create modal closed');
  }

  /**
   * Submit create theater form
   */
  submitCreateTheater() {
    const theaterName = this.newTheaterName().trim();
    const theaterLocation = this.newTheaterLocation().trim();

    // Validation
    if (!theaterName) {
      this.modalError.set('Vui lòng nhập tên rạp chiếu');
      return;
    }

    if (!theaterLocation) {
      this.modalError.set('Vui lòng nhập địa chỉ');
      return;
    }

    this.isCreating.set(true);
    this.modalError.set(null);

    this.theaterService.createTheater(theaterName, theaterLocation).subscribe({
      next: (response) => {
        console.log('[ListTheaterAdmin] Theater created successfully:', response);
        this.isCreating.set(false);
        this.closeCreateModal();

        // Show success notification
        Swal.fire({
          icon: 'success',
          title: 'Thành công!',
          text: `Rạp chiếu "${response.name}" đã được tạo thành công`,
          confirmButtonText: 'OK',
          timer: 3000,
          timerProgressBar: true
        });

        // Reload theaters
        this.currentPage.set(1);
        this.loadTheaters();
      },
      error: (error) => {
        console.error('[ListTheaterAdmin] Error creating theater:', error);
        this.isCreating.set(false);
        this.handleCreateError(error);
      }
    });
  }

  /**
   * Handle create theater error response
   */
  private handleCreateError(error: any) {
    let errorMessage = 'Lỗi khi tạo rạp chiếu';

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
   * Navigate to theater detail page for editing
   */
  viewTheaterDetail(id: string) {
    this.router.navigate(['/admin/theaters', id]);
    console.log('[ListTheaterAdmin] Navigate to theater detail:', id);
  }

  /**
   * Navigate to showings list for the theater
   */
  viewTheaterShowings(theaterId: string) {
    console.log('[ListTheaterAdmin] Navigate to theater showings:', theaterId);
    this.router.navigate(['/admin/showings'], { queryParams: { theaterId } });
  }

  /**
   * Reset filters
   */
  resetFilters() {
    this.searchQuery.set('');
    this.statusFilter.set('all');
  }
}

