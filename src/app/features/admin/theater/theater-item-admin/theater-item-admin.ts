import { Component, signal, computed, ChangeDetectionStrategy, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { TheaterService, Theater } from '../theater.service';
import { RoomService, Room, RoomWithSeats } from '../room.service';
import { RoomWithSeats as RoomWithSeatsComponent } from '../room-with-seats/room-with-seats';


interface TheaterDetail extends Theater {
  dateCreate?: string;
  dateUpdate?: string;
}

@Component({
  selector: 'app-theater-item-admin',
  imports: [CommonModule, FormsModule, RoomWithSeatsComponent],
  templateUrl: './theater-item-admin.html',
  styleUrl: './theater-item-admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TheaterItemAdmin implements OnInit {
  private theaterService = inject(TheaterService);
  private roomService = inject(RoomService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  // Theater State
  isLoading = signal(false);
  error = signal<string | null>(null);
  isUpdating = signal(false);

  // Original data (from API)
  originalTheater = signal<TheaterDetail | null>(null);

  // Form data (user editable)
  theaterName = signal('');
  theaterLocation = signal('');
  theaterIsActive = signal(true);

  // Room State
  allRooms = signal<Room[]>([]);
  roomsLoading = signal(false);
  roomsError = signal<string | null>(null);
  togglingRoomId = signal<string | null>(null);

  // Room Pagination & Filtering
  roomCurrentPage = signal(1);
  roomPageSize = signal(10);
  roomTotalCount = signal(0);
  roomSearchQuery = signal('');
  roomStatusFilter = signal<'all' | 'active' | 'inactive'>('all');

  // Room Modal
  isRoomModalOpen = signal(false);
  newRoomName = signal('');
  newRoomTotalRow = signal<number>(8);
  newRoomTotalCol = signal<number>(10);
  roomModalError = signal<string | null>(null);
  isCreatingRoom = signal(false);

  // Room Details
  selectedRoom = signal<Room | null>(null);
  isRoomDetailsOpen = signal(false);

  // Computed properties
  hasChanges = computed(() => {
    const original = this.originalTheater();
    if (!original) return false;
    return (
      this.theaterName() !== original.name ||
      this.theaterLocation() !== original.location ||
      this.theaterIsActive() !== original.isActive
    );
  });

  // Computed: Filtered rooms
  filteredRooms = computed(() => {
    const rooms = this.allRooms();
    const searchQuery = this.roomSearchQuery().toLowerCase();
    const statusFilter = this.roomStatusFilter();

    return rooms.filter(r => {
      // Search filter
      const matchesSearch = searchQuery === '' || r.name.toLowerCase().includes(searchQuery);

      // Status filter
      const matchesStatus = statusFilter === 'all' ||
        (statusFilter === 'active' && r.isActive) ||
        (statusFilter === 'inactive' && !r.isActive);

      return matchesSearch && matchesStatus;
    });
  });

  // Computed: Pagination
  roomTotalPages = computed(() => Math.ceil(this.roomTotalCount() / this.roomPageSize()));
  roomHasNextPage = computed(() => this.roomCurrentPage() < this.roomTotalPages());
  roomHasPreviousPage = computed(() => this.roomCurrentPage() > 1);
  roomStartIndex = computed(() => (this.roomCurrentPage() - 1) * this.roomPageSize() + 1);
  roomEndIndex = computed(() => Math.min(this.roomCurrentPage() * this.roomPageSize(), this.roomTotalCount()));

  // Format date for display
  formatDate(dateString: string | undefined): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  ngOnInit() {
    const theaterId = this.route.snapshot.paramMap.get('id');
    if (theaterId) {
      this.loadTheaterDetail(theaterId);
    } else {
      this.error.set('ID rạp chiếu không hợp lệ');
    }
  }

  /**
   * Load theater detail from API
   */
  private loadTheaterDetail(id: string) {
    this.isLoading.set(true);
    this.error.set(null);

    this.theaterService.getTheaterById(id).subscribe({
      next: (theater) => {
        console.log('[TheaterItemAdmin] Theater loaded:', theater);
        this.originalTheater.set(theater);
        // Initialize form with original data
        this.theaterName.set(theater.name);
        this.theaterLocation.set(theater.location);
        this.theaterIsActive.set(theater.isActive);
        this.isLoading.set(false);

        // Load rooms for this theater
        this.loadRooms(id);
      },
      error: (error) => {
        console.error('[TheaterItemAdmin] Error loading theater:', error);
        this.error.set('Lỗi khi tải thông tin rạp chiếu');
        this.isLoading.set(false);
      }
    });
  }

  /**
   * Load rooms for the current theater
   */
  loadRooms(theaterId?: string) {
    const theater = this.originalTheater();
    const id = theaterId || theater?.id;

    if (!id) return;

    this.roomsLoading.set(true);
    this.roomsError.set(null);

    this.roomService.getRoomsByTheater({
      theaterId: id,
      pageNumber: this.roomCurrentPage(),
      pageSize: this.roomPageSize()
    }).subscribe({
      next: (response) => {
        console.log('[TheaterItemAdmin] Rooms loaded:', response);
        this.allRooms.set(response.items);
        this.roomTotalCount.set(response.totalCount);
        this.roomsLoading.set(false);
      },
      error: (error) => {
        console.error('[TheaterItemAdmin] Error loading rooms:', error);
        this.roomsError.set('Lỗi khi tải danh sách phòng');
        this.roomsLoading.set(false);
      }
    });
  }

  /**
   * Search rooms
   */
  onRoomSearch(value: string) {
    this.roomSearchQuery.set(value);
  }

  /**
   * Handle room status filter change
   */
  onRoomStatusFilterChangeEvent(event: Event) {
    const value = (event.target as HTMLSelectElement).value as 'all' | 'active' | 'inactive';
    this.onRoomStatusFilterChange(value);
  }

  /**
   * Filter rooms by status
   */
  onRoomStatusFilterChange(status: 'all' | 'active' | 'inactive') {
    this.roomStatusFilter.set(status);
  }

  /**
   * Handle room page size change event
   */
  onRoomPageSizeChangeEvent(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    this.onRoomPageSizeChange(parseInt(value, 10));
  }

  /**
   * Change page size for rooms
   */
  onRoomPageSizeChange(newPageSize: number) {
    this.roomPageSize.set(newPageSize);
    this.roomCurrentPage.set(1);
    this.loadRooms();
  }

  /**
   * Next page for rooms
   */
  nextRoomPage() {
    if (this.roomHasNextPage()) {
      this.roomCurrentPage.update(p => p + 1);
      this.loadRooms();
    }
  }

  /**
   * Previous page for rooms
   */
  previousRoomPage() {
    if (this.roomHasPreviousPage()) {
      this.roomCurrentPage.update(p => p - 1);
      this.loadRooms();
    }
  }

  /**
   * Go to specific page
   */
  goToRoomPage(page: number) {
    if (page >= 1 && page <= this.roomTotalPages()) {
      this.roomCurrentPage.set(page);
      this.loadRooms();
    }
  }

  /**
   * Toggle room status
   */
  toggleRoomStatus(room: Room) {
    const action = room.isActive ? 'Vô hiệu hóa' : 'Kích hoạt';
    Swal.fire({
      icon: 'question',
      title: 'Xác nhận',
      text: `Bạn có chắc chắn muốn ${action.toLowerCase()} phòng "${room.name}" không?`,
      confirmButtonText: 'Xác nhận',
      cancelButtonText: 'Hủy',
      showCancelButton: true,
      confirmButtonColor: '#3498db',
      cancelButtonColor: '#6c757d'
    }).then((result) => {
      if (result.isConfirmed) {
        this.togglingRoomId.set(room.id);

        this.roomService.updateRoom(
          room.id,
          room.name,
          room.totalRow,
          room.totalCol,
          !room.isActive
        ).subscribe({
          next: (response) => {
            console.log('[TheaterItemAdmin] Room status updated:', response);
            this.togglingRoomId.set(null);

            Swal.fire({
              icon: 'success',
              title: 'Thành công!',
              text: `Phòng "${room.name}" đã được ${action.toLowerCase()} thành công`,
              confirmButtonText: 'OK',
              timer: 1500,
              timerProgressBar: true
            });

            this.loadRooms();
          },
          error: (error) => {
            console.error('[TheaterItemAdmin] Error updating room status:', error);
            this.togglingRoomId.set(null);

            Swal.fire({
              icon: 'error',
              title: 'Lỗi!',
              text: `Lỗi khi ${action.toLowerCase()} phòng`,
              confirmButtonText: 'OK'
            });
          }
        });
      }
    });
  }

  /**
   * Delete room
   */
  deleteRoom(room: Room) {
    Swal.fire({
      icon: 'warning',
      title: 'Xóa Phòng',
      text: `Bạn có chắc chắn muốn xóa phòng "${room.name}"? Hành động này không thể hoàn tác.`,
      confirmButtonText: 'Xóa',
      cancelButtonText: 'Hủy',
      showCancelButton: true,
      confirmButtonColor: '#e74c3c',
      cancelButtonColor: '#6c757d'
    }).then((result) => {
      if (result.isConfirmed) {
        this.roomService.deleteRoom(room.id).subscribe({
          next: () => {
            console.log('[TheaterItemAdmin] Room deleted successfully');

            Swal.fire({
              icon: 'success',
              title: 'Thành công!',
              text: `Phòng "${room.name}" đã được xóa thành công`,
              confirmButtonText: 'OK',
              timer: 1500,
              timerProgressBar: true
            });

            this.loadRooms();
          },
          error: (error) => {
            console.error('[TheaterItemAdmin] Error deleting room:', error);

            let errorMessage = 'Lỗi khi xóa phòng';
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

  /**
   * Open room details view
   */
  openRoomDetails(room: Room) {
    this.selectedRoom.set(room);
    this.isRoomDetailsOpen.set(true);
  }

  /**
   * Close room details view
   */
  closeRoomDetails() {
    this.isRoomDetailsOpen.set(false);
    this.selectedRoom.set(null);
  }

  /**
   * Open create room modal
   */
  openCreateRoomModal() {
    this.newRoomName.set('');
    this.newRoomTotalRow.set(8);
    this.newRoomTotalCol.set(10);
    this.roomModalError.set(null);
    this.isRoomModalOpen.set(true);
  }

  /**
   * Close room modal
   */
  closeRoomModal() {
    this.isRoomModalOpen.set(false);
    this.newRoomName.set('');
    this.newRoomTotalRow.set(8);
    this.newRoomTotalCol.set(10);
    this.roomModalError.set(null);
  }

  /**
   * Submit create room form
   */
  submitCreateRoom() {
    const theater = this.originalTheater();
    if (!theater) return;

    // Validation
    const roomName = this.newRoomName().trim();
    const totalRow = this.newRoomTotalRow();
    const totalCol = this.newRoomTotalCol();

    if (!roomName) {
      this.roomModalError.set('Vui lòng nhập tên phòng');
      return;
    }

    if (totalRow <= 0 || totalCol <= 0) {
      this.roomModalError.set('Số hàng và số cột phải lớn hơn 0');
      return;
    }

    this.isCreatingRoom.set(true);

    this.roomService.createRoom(theater.id, roomName, totalRow, totalCol).subscribe({
      next: (response) => {
        console.log('[TheaterItemAdmin] Room created successfully:', response);
        this.isCreatingRoom.set(false);
        this.closeRoomModal();

        Swal.fire({
          icon: 'success',
          title: 'Thành công!',
          text: `Phòng "${response.name}" đã được tạo thành công`,
          confirmButtonText: 'OK',
          timer: 1500,
          timerProgressBar: true
        });

        this.loadRooms();
      },
      error: (error) => {
        console.error('[TheaterItemAdmin] Error creating room:', error);
        this.isCreatingRoom.set(false);

        let errorMessage = 'Lỗi khi tạo phòng';
        if (error?.error?.detail) {
          errorMessage = error.error.detail;
        } else if (error?.error?.errors?.message) {
          errorMessage = error.error.errors.message;
        }

        this.roomModalError.set(errorMessage);
      }
    });
  }

  /**
   * Handle update theater
   */
  updateTheater() {
    const original = this.originalTheater();
    if (!original) return;

    // Validation
    const theaterName = this.theaterName().trim();
    const theaterLocation = this.theaterLocation().trim();

    if (!theaterName) {
      Swal.fire({
        icon: 'warning',
        title: 'Lỗi!',
        text: 'Vui lòng nhập tên rạp chiếu',
        confirmButtonText: 'OK'
      });
      return;
    }

    if (!theaterLocation) {
      Swal.fire({
        icon: 'warning',
        title: 'Lỗi!',
        text: 'Vui lòng nhập địa chỉ rạp chiếu',
        confirmButtonText: 'OK'
      });
      return;
    }

    this.isUpdating.set(true);

    this.theaterService.updateTheater(
      original.id,
      theaterName,
      theaterLocation,
      this.theaterIsActive()
    ).subscribe({
      next: (response) => {
        console.log('[TheaterItemAdmin] Theater updated successfully:', response);
        this.isUpdating.set(false);

        // Update originalTheater immediately to hide changes warning
        const updatedTheater: TheaterDetail = {
          ...response,
          dateCreate: original.dateCreate,
          dateUpdate: new Date().toISOString(), // Use current time for dateUpdate
        };
        this.originalTheater.set(updatedTheater);

        // Update form fields to match new original
        this.theaterName.set(response.name);
        this.theaterLocation.set(response.location);
        this.theaterIsActive.set(response.isActive);

        Swal.fire({
          icon: 'success',
          title: 'Thành công!',
          text: `Rạp chiếu "${response.name}" đã được cập nhật thành công`,
          confirmButtonText: 'OK',
          timer: 2000,
          timerProgressBar: true
        });
      },
      error: (error) => {
        console.error('[TheaterItemAdmin] Error updating theater:', error);
        this.isUpdating.set(false);

        let errorMessage = 'Lỗi khi cập nhật rạp chiếu';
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
   * Handle cancel
   */
  cancel() {
    Swal.fire({
      icon: 'question',
      title: 'Xác nhận',
      text: 'Bạn có chắc chắn muốn hủy? Những thay đổi chưa lưu sẽ bị mất.',
      confirmButtonText: 'Xác nhận',
      cancelButtonText: 'Tiếp tục chỉnh sửa',
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d'
    }).then((result) => {
      if (result.isConfirmed) {
        this.router.navigate(['/admin/theaters']);
      }
    });
  }

  /**
   * Reset form to original values
   */
  resetForm() {
    const original = this.originalTheater();
    if (original) {
      this.theaterName.set(original.name);
      this.theaterLocation.set(original.location);
      this.theaterIsActive.set(original.isActive);
    }
  }
}

