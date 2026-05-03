import { Component, signal, computed, ChangeDetectionStrategy, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { SeatTypeService, SeatType } from '../seat-type.service';

@Component({
  selector: 'app-list-seat-type-admin',
  imports: [CommonModule, FormsModule],
  templateUrl: './list-seat-type-admin.html',
  styleUrl: './list-seat-type-admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListSeatTypeAdmin implements OnInit {
  private seatTypeService = inject(SeatTypeService);
  private router = inject(Router);

  // State
  allSeatTypes = signal<SeatType[]>([]);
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
  newSeatTypeName = signal('');
  newSeatTypeSurcharge = signal<number>(0);
  modalError = signal<string | null>(null);
  isCreating = signal(false);

  // Toggle status state
  togglingId = signal<string | null>(null);

  // Computed properties for client-side filtering
  filteredSeatTypes = computed(() => {
    let result = [...this.allSeatTypes()];

    if (this.searchQuery()) {
      const query = this.searchQuery().toLowerCase();
      result = result.filter(t => t.name.toLowerCase().includes(query));
    }

    if (this.statusFilter() !== 'all') {
      result = result.filter(t =>
        (this.statusFilter() === 'active' && t.isActive) ||
        (this.statusFilter() === 'inactive' && !t.isActive)
      );
    }

    return result;
  });

  // Display seat types (filtered client-side)
  displayedSeatTypes = computed(() => this.filteredSeatTypes());

  totalPages = computed(() => Math.ceil(this.totalCount() / this.pageSize()));
  startIndex = computed(() => (this.currentPage() - 1) * this.pageSize() + 1);
  endIndex = computed(() => Math.min(this.startIndex() + this.displayedSeatTypes().length - 1, this.totalCount()));

  ngOnInit() {
    this.loadSeatTypes();
  }

  /**
   * Load seat types from API
   */
  private loadSeatTypes() {
    this.isLoading.set(true);
    this.error.set(null);

    this.seatTypeService.getSeatTypes({
      pageNumber: this.currentPage(),
      pageSize: this.pageSize(),
    }).subscribe({
      next: (response) => {
        console.log('[ListSeatTypeAdmin] Seat types loaded:', response);
        this.allSeatTypes.set(response.items);
        this.totalCount.set(response.totalCount);
        this.hasNextPage.set(response.hasNextPage);
        this.hasPreviousPage.set(response.hasPrevious);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('[ListSeatTypeAdmin] Error loading seat types:', error);
        this.error.set('Lỗi khi tải danh sách loại ghế');
        this.isLoading.set(false);
      }
    });
  }

  /**
   * Handle search input (client-side filtering)
   */
  onSearch(value: string) {
    this.searchQuery.set(value);
  }

  /**
   * Handle status filter (client-side filtering)
   */
  onStatusFilterChange(status: string) {
    const validStatus = status as 'all' | 'active' | 'inactive';
    this.statusFilter.set(validStatus);
  }

  /**
   * Handle page size change
   */
  onPageSizeChange(newPageSize: number) {
    this.pageSize.set(newPageSize);
    this.currentPage.set(1);
    this.loadSeatTypes();
  }

  /**
   * Go to next page
   */
  nextPage() {
    if (this.hasNextPage()) {
      this.currentPage.update(p => p + 1);
      this.loadSeatTypes();
    }
  }

  /**
   * Go to previous page
   */
  previousPage() {
    if (this.hasPreviousPage()) {
      this.currentPage.update(p => p - 1);
      this.loadSeatTypes();
    }
  }

  /**
   * Go to specific page
   */
  goToPage(page: number) {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
      this.loadSeatTypes();
    }
  }

  /**
   * Open create modal
   */
  openCreateModal() {
    this.newSeatTypeName.set('');
    this.newSeatTypeSurcharge.set(0);
    this.modalError.set(null);
    this.isModalOpen.set(true);
  }

  /**
   * Close modal
   */
  closeModal() {
    this.isModalOpen.set(false);
    this.newSeatTypeName.set('');
    this.newSeatTypeSurcharge.set(0);
    this.modalError.set(null);
  }

  /**
   * Submit create form
   */
  submitForm() {
    const name = this.newSeatTypeName().trim();
    const surcharge = this.newSeatTypeSurcharge();

    if (!name) {
      this.modalError.set('Vui lòng nhập tên loại ghế');
      return;
    }

    if (surcharge < 0) {
      this.modalError.set('Phí thêm phải >= 0');
      return;
    }

    this.isCreating.set(true);
    this.seatTypeService.createSeatType(name, surcharge).subscribe({
      next: (response) => {
        console.log('[ListSeatTypeAdmin] Seat type created:', response);
        this.isCreating.set(false);
        this.closeModal();

        Swal.fire({
          icon: 'success',
          title: 'Thành công!',
          text: `Loại ghế "${response.name}" đã được tạo`,
          confirmButtonText: 'OK',
          timer: 1500,
          timerProgressBar: true
        });

        this.currentPage.set(1);
        this.loadSeatTypes();
      },
      error: (error) => {
        console.error('[ListSeatTypeAdmin] Error creating seat type:', error);
        this.isCreating.set(false);

        let errorMessage = 'Lỗi khi tạo loại ghế';
        if (error?.error?.detail) {
          errorMessage = error.error.detail;
        } else if (error?.error?.errors?.message) {
          errorMessage = error.error.errors.message;
        }

        this.modalError.set(errorMessage);
      }
    });
  }

  /**
   * Toggle seat type status
   */
  toggleStatus(seatType: SeatType) {
    const action = seatType.isActive ? 'Vô hiệu hóa' : 'Kích hoạt';
    Swal.fire({
      icon: 'question',
      title: 'Xác nhận',
      text: `Bạn có chắc chắn muốn ${action.toLowerCase()} loại ghế "${seatType.name}"?`,
      confirmButtonText: 'Xác nhận',
      cancelButtonText: 'Hủy',
      showCancelButton: true,
      confirmButtonColor: '#3498db',
      cancelButtonColor: '#6c757d'
    }).then((result) => {
      if (result.isConfirmed) {
        this.togglingId.set(seatType.id);

        this.seatTypeService.updateSeatType(
          seatType.id,
          seatType.name,
          seatType.surcharge,
          !seatType.isActive
        ).subscribe({
          next: (response) => {
            console.log('[ListSeatTypeAdmin] Status updated:', response);
            this.togglingId.set(null);

            Swal.fire({
              icon: 'success',
              title: 'Thành công!',
              text: `Loại ghế đã được ${action.toLowerCase()}`,
              confirmButtonText: 'OK',
              timer: 1500,
              timerProgressBar: true
            });

            this.currentPage.set(1);
            this.loadSeatTypes();
          },
          error: (error) => {
            console.error('[ListSeatTypeAdmin] Error updating status:', error);
            this.togglingId.set(null);

            Swal.fire({
              icon: 'error',
              title: 'Lỗi!',
              text: 'Lỗi khi cập nhật trạng thái',
              confirmButtonText: 'OK'
            });
          }
        });
      }
    });
  }

  /**
   * Edit seat type (navigate to detail page)
   */
  editSeatType(seatType: SeatType) {
    this.router.navigate(['/admin/seat-types', seatType.id]);
  }

  /**
   * Delete seat type
   */
  deleteSeatType(seatType: SeatType) {
    Swal.fire({
      icon: 'warning',
      title: 'Xóa Loại Ghế',
      text: `Bạn có chắc chắn muốn xóa loại ghế "${seatType.name}"? Hành động này không thể hoàn tác.`,
      confirmButtonText: 'Xóa',
      cancelButtonText: 'Hủy',
      showCancelButton: true,
      confirmButtonColor: '#e74c3c',
      cancelButtonColor: '#6c757d'
    }).then((result) => {
      if (result.isConfirmed) {
        this.seatTypeService.deleteSeatType(seatType.id).subscribe({
          next: () => {
            console.log('[ListSeatTypeAdmin] Seat type deleted successfully');

            Swal.fire({
              icon: 'success',
              title: 'Thành công!',
              text: `Loại ghế "${seatType.name}" đã được xóa`,
              confirmButtonText: 'OK',
              timer: 1500,
              timerProgressBar: true
            });

            this.currentPage.set(1);
            this.loadSeatTypes();
          },
          error: (error) => {
            console.error('[ListSeatTypeAdmin] Error deleting seat type:', error);

            let errorMessage = 'Lỗi khi xóa loại ghế';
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
    });
  }
}
