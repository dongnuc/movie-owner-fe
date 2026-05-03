import { Component, signal, computed, effect, input, output, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RoomService, RoomWithSeats as RoomWithSeatsData, Seat, SeatRow } from '../room.service';
import { SeatTypeService, SeatType } from '../../seat-type/seat-type.service';
import Swal from 'sweetalert2';

interface SeatUI extends Seat {
  displayStatus: 'active' | 'broken' | 'none';
  isChanged?: boolean; // Track if seat was modified
  originalSeatTypeId?: string; // Store original type ID
  originalStatus?: number; // Store original status
  colSpan?: number; // For couple seats (2) or single seats (1)
}

interface BatchUpdateSeat {
  id: string;
  seatTypeId: string;
  statusSeat: number;
  groupId: string | null;
}

interface BatchUpdateSeatsRequest {
  seats: BatchUpdateSeat[];
}

interface BatchUpdateSeatsResponse {
  successCount: number;
  failureCount: number;
  failureReasons: string[];
}

@Component({
  selector: 'app-room-with-seats',
  imports: [CommonModule, FormsModule],
  templateUrl: './room-with-seats.html',
  styleUrl: './room-with-seats.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomWithSeats {
  private roomService = inject(RoomService);
  private seatTypeService = inject(SeatTypeService);

  // Inputs & Outputs
  room = input.required<any>();
  theaterId = input.required<string>();
  onClose = output<void>();

  // State
  isLoading = signal(false);
  error = signal<string | null>(null);
  roomData = signal<RoomWithSeatsData | null>(null);
  isEditingRoom = signal(false);
  isUpdatingRoom = signal(false);
  seatTypes = signal<SeatType[]>([]);

  // Edit form
  editRoomName = signal('');
  editRoomTotalRow = signal(0);
  editRoomTotalCol = signal(0);
  editRoomIsActive = signal(true);

  // Seat state
  selectedSeat = signal<SeatUI | null>(null);
  selectedSeatStatus = signal<number>(1); // 1 = active, 2 = broken, 3 = none
  selectedSeatType = signal('');
  seatLayout = signal<SeatUI[][]>([]);
  originalSeatLayout = signal<Map<string, SeatUI>>(new Map()); // Track original state
  modifiedSeats = signal<BatchUpdateSeat[]>([]); // List of modified seats
  coupleMode = signal(false); // Toggle couple mode
  coupleSelection = signal<SeatUI[]>([]); // Store selected seats for couple
  isUpdatingSeats = signal(false);
  isCreatingSeats = signal(false);

  // Computed
  hasRoomDataLoaded = computed(() => this.roomData() !== null);
  isSeatGridMode = computed(() => {
    const data = this.roomData();
    return !data || !data.layout || data.layout.length === 0;
  });
  hasModifiedSeats = computed(() => this.modifiedSeats().length > 0);

  constructor() {
    // When room input changes, load room details
    effect(() => {
      const room = this.room();
      const theaterId = this.theaterId();
      if (room && theaterId) {
        this.loadRoomWithSeats();
      }
    });

    // When roomData changes, build seat layout
    effect(() => {
      const data = this.roomData();
      if (data) {
        this.buildSeatLayout(data);
        this.initEditForm();
      }
    });

    // Load seat types on component initialization
    this.loadSeatTypes();
  }

  /**
   * Load room with seats data from API
   */
  loadRoomWithSeats() {
    this.isLoading.set(true);
    this.error.set(null);

    const room = this.room();
    const theaterId = this.theaterId();

    this.roomService.getRoomWithSeats(theaterId, room.id).subscribe({
      next: (data) => {
        console.log('[RoomWithSeats] Room data loaded:', data);
        this.roomData.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('[RoomWithSeats] Error loading room:', err);
        this.error.set('Lỗi khi tải thông tin phòng');
        this.isLoading.set(false);
      }
    });
  }

  /**
   * Load seat types from API
   */
  loadSeatTypes() {
    this.seatTypeService.getAllSeatTypes(1, 100).subscribe({
      next: (response) => {
        console.log('[RoomWithSeats] Seat types loaded:', response.items);
        this.seatTypes.set(response.items);
      },
      error: (err) => {
        console.error('[RoomWithSeats] Error loading seat types:', err);
        // Set default seat types on error
        this.seatTypes.set([
          { id: '1', name: 'Regular', surcharge: 0, isActive: true },
          { id: '2', name: 'VIP', surcharge: 30000, isActive: true },
          { id: '3', name: 'Couple', surcharge: 50000, isActive: true },
          { id: '4', name: 'Standard', surcharge: 10000, isActive: true }
        ]);
      }
    });
  }

  /**
   * Build seat layout from room data
   */
  private buildSeatLayout(data: RoomWithSeatsData) {
    const originalMap = new Map<string, SeatUI>();
    const grid: SeatUI[][] = [];

    if (data.layout && data.layout.length > 0) {
      // Use API layout
      for (let r = 0; r < data.layout.length; r++) {
        const row: SeatUI[] = [];
        const apiRow = data.layout[r];

        if (apiRow && apiRow.seats) {
          for (let s = 0; s < apiRow.seats.length; s++) {
            const apiSeat = apiRow.seats[s];
            if (apiSeat) {
              const seatUI: SeatUI = {
                ...apiSeat,
                displayStatus: this.getStatusDisplay(apiSeat.statusSeat),
                isChanged: false,
                originalSeatTypeId: apiSeat.seatTypeId,
                originalStatus: apiSeat.statusSeat,
                colSpan: apiSeat.type === 'Group' ? 2 : 1 // Group seats span 2 columns
              };

              row.push(seatUI);

              // Store all seatIds in original map
              for (const seatId of apiSeat.seatIds) {
                originalMap.set(seatId, { ...seatUI });
              }
            }
          }
        }

        grid.push(row);
      }
    }
    // If layout is empty, don't seed data - leave grid empty for user to create via API

    this.seatLayout.set(grid);
    this.originalSeatLayout.set(originalMap);
    this.modifiedSeats.set([]);
    this.coupleSelection.set([]);
  }

  /**
   * Initialize edit form with current room data
   */
  private initEditForm() {
    const data = this.roomData();
    if (data) {
      this.editRoomName.set(data.name);
      this.editRoomTotalRow.set(data.totalRow);
      this.editRoomTotalCol.set(data.totalCol);
      this.editRoomIsActive.set(data.isActive);
    }
  }

  /**
   * Convert status number to display text
   */
  getStatusDisplay(status: number): 'active' | 'broken' | 'none' {
    switch (status) {
      case 1: return 'active';
      case 2: return 'broken';
      case 3: return 'none';
      default: return 'active';
    }
  }

  /**
   * Convert display status to number
   */
  getStatusNumber(display: 'active' | 'broken' | 'none'): number {
    switch (display) {
      case 'active': return 1;
      case 'broken': return 2;
      case 'none': return 3;
      default: return 1;
    }
  }

  /**
   * Get CSS class for seat based on status
   */
  getSeatClass(seat: SeatUI): string {
    let className = 'seat ';

    // If active status, prioritize type before status
    if (seat.displayStatus === 'active') {
      // Add type class first (for active seats)
      if (seat.seatTypeName) {
        switch (seat.seatTypeName.toLowerCase()) {
          case 'vip': className += 'seat-vip'; break;
          case 'couple': className += 'seat-couple'; break;
          case 'standard':
          case 'regular': className += 'seat-regular'; break;
        }
      }
      // Then add status class
      className += ' seat-active';
    } else {
      // For non-active, prioritize status before type
      switch (seat.displayStatus) {
        case 'broken': className += 'seat-broken'; break;
        case 'none': className += 'seat-none'; break;
      }

      // Add type class (lower priority for non-active)
      if (seat.seatTypeName) {
        switch (seat.seatTypeName.toLowerCase()) {
          case 'vip': className += ' seat-vip'; break;
          case 'couple': className += ' seat-couple'; break;
          case 'standard':
          case 'regular': className += ' seat-regular'; break;
        }
      }
    }

    // Add span class for group (couple) seats
    if (seat.type === 'Group') {
      className += ' seat-couple-span';
    }

    // Mark changed seats
    if (seat.isChanged) {
      className += ' seat-changed';
    }

    // Check selection using first seatId
    if (this.selectedSeat() && this.selectedSeat()?.seatIds[0] === seat.seatIds[0]) {
      className += ' seat-selected';
    }

    // Highlight couple selection
    if (this.coupleMode() && this.coupleSelection().some(s => s.seatIds[0] === seat.seatIds[0])) {
      className += ' seat-couple-selected';
    }

    return className;
  }

  /**
   * Select a seat for editing (or couple selection)
   */
  selectSeat(seat: SeatUI) {
    if (this.coupleMode()) {
      // Handle couple mode selection - only allow Single type seats
      if (seat.type !== 'Single') {
        Swal.fire({
          icon: 'info',
          title: 'Thông báo',
          text: 'Chỉ có thể chọn ghế đơn để tạo ghế đôi',
          confirmButtonText: 'OK',
          timer: 2000
        });
        return;
      }

      const coupleSeats = this.coupleSelection();
      const isAlreadySelected = coupleSeats.some(s => s.seatIds[0] === seat.seatIds[0]);

      if (isAlreadySelected) {
        // Deselect
        this.coupleSelection.set(coupleSeats.filter(s => s.seatIds[0] !== seat.seatIds[0]));
      } else if (coupleSeats.length < 2) {
        // Add to selection
        this.coupleSelection.set([...coupleSeats, seat]);

        // If we have 2 seats, validate they're adjacent and same row
        if (coupleSeats.length === 1) {
          const seat1 = coupleSeats[0];
          const seat2 = seat;

          if (seat1.rowIndex === seat2.rowIndex) {
            const col1 = Math.min(seat1.startColIndex, seat2.startColIndex);
            const col2 = Math.max(seat1.startColIndex, seat2.startColIndex);

            if (col2 - col1 === 1) {
              // Valid couple seats - update both seats
              this.applyCoupleSeatUpdate(seat1, seat2);
            } else {
              Swal.fire({
                icon: 'warning',
                title: 'Cảnh báo!',
                text: 'Các ghế Couple phải là 2 ghế liền kề cùng hàng',
                confirmButtonText: 'OK',
                timer: 2000
              });
              this.coupleSelection.set([coupleSeats[0]]);
            }
          } else {
            Swal.fire({
              icon: 'warning',
              title: 'Cảnh báo!',
              text: 'Các ghế Couple phải cùng hàng',
              confirmButtonText: 'OK',
              timer: 2000
            });
            this.coupleSelection.set([coupleSeats[0]]);
          }
        }
      }

      // Trigger UI update
      this.seatLayout.set([...this.seatLayout()]);
    } else {
      // Normal selection mode
      this.selectedSeat.set(seat);
      this.selectedSeatStatus.set(this.getStatusNumber(seat.displayStatus));
      this.selectedSeatType.set(seat.seatTypeName || 'Regular');
    }
  }

  /**
   * Update selected seat status
   */
  updateSeatStatus() {
    const seat = this.selectedSeat();
    if (!seat) return;

    const newStatus = this.selectedSeatStatus();
    seat.statusSeat = newStatus;
    seat.displayStatus = this.getStatusDisplay(newStatus);

    // Mark as changed and track modification
    this.markSeatAsChanged(seat);

    // Trigger UI update
    this.seatLayout.set([...this.seatLayout()]);
  }

  /**
   * Update selected seat type
   */
  updateSeatType() {
    const seat = this.selectedSeat();
    if (!seat) return;

    seat.seatTypeName = this.selectedSeatType();

    // Get seat type ID from seatTypes
    const seatType = this.seatTypes().find(st => st.name === this.selectedSeatType());
    if (seatType) {
      seat.seatTypeId = seatType.id;
    }

    // Mark as changed and track modification
    this.markSeatAsChanged(seat);

    // Trigger UI update
    this.seatLayout.set([...this.seatLayout()]);
  }

  /**
   * Mark seat as changed and add to modified list
   */
  private markSeatAsChanged(seat: SeatUI) {
    seat.isChanged = true;

    const modified = this.modifiedSeats();

    // For each seatId in the seat (can be multiple for couple seats)
    for (const seatId of seat.seatIds) {
      const existingIndex = modified.findIndex(m => m.id === seatId);

      if (existingIndex >= 0) {
        // Update existing
        modified[existingIndex] = {
          id: seatId,
          seatTypeId: seat.seatTypeId,
          statusSeat: seat.statusSeat,
          groupId: seat.groupId
        };
      } else {
        // Add new
        modified.push({
          id: seatId,
          seatTypeId: seat.seatTypeId,
          statusSeat: seat.statusSeat,
          groupId: seat.groupId
        });
      }
    }

    this.modifiedSeats.set([...modified]);
  }

  /**
   * Apply couple seat update - mark both seats with same groupId
   */
  private applyCoupleSeatUpdate(seat1: SeatUI, seat2: SeatUI) {
    // Generate shared group ID (GUID)
    const groupId = this.generateGuid();

    // Get Couple seat type
    const coupleSeatType = this.seatTypes().find(st => st.name.toLowerCase() === 'couple');

    if (coupleSeatType) {
      // Find positions in grid
      const grid = this.seatLayout();
      let seat1RowIdx = -1, seat1ColIdx = -1;
      let seat2RowIdx = -1, seat2ColIdx = -1;

      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c].seatIds[0] === seat1.seatIds[0]) {
            seat1RowIdx = r;
            seat1ColIdx = c;
          }
          if (grid[r][c].seatIds[0] === seat2.seatIds[0]) {
            seat2RowIdx = r;
            seat2ColIdx = c;
          }
        }
      }

      // Create couple seat - single item that spans 2 columns
      const coupleSeat: SeatUI = {
        ...seat1,
        seatIds: [seat1.seatIds[0], seat2.seatIds[0]], // Store both seatIds
        seatTypeName: 'Couple',
        seatTypeId: coupleSeatType.id,
        groupId: groupId,
        type: 'Group',
        colSpan: 2,
        isChanged: true
      };

      // Replace in grid - remove both single seats and insert one couple seat
      if (seat1RowIdx >= 0 && seat2RowIdx >= 0 && seat1RowIdx === seat2RowIdx) {
        const row = grid[seat1RowIdx];
        const minIdx = Math.min(seat1ColIdx, seat2ColIdx);

        // Remove both seats and insert the couple seat
        row.splice(minIdx, 2, coupleSeat);
      }

      // Mark as changed for API update
      this.markSeatAsChanged(coupleSeat);

      // Reset couple mode
      this.coupleMode.set(false);
      this.coupleSelection.set([]);

      // Trigger UI update
      this.seatLayout.set([...grid]);

      Swal.fire({
        icon: 'success',
        title: 'Thành công!',
        text: `Cập nhật ghế Couple cho ${seat1.rowName}${seat1.displayNumber} - ${seat2.rowName}${seat2.displayNumber}`,
        confirmButtonText: 'OK',
        timer: 1500
      });
    }
  }

  /**
   * Generate GUID
   */
  private generateGuid(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  /**
   * Toggle couple mode
   */
  toggleCoupleMode() {
    this.coupleMode.set(!this.coupleMode());
    this.coupleSelection.set([]);

    if (this.coupleMode()) {
      this.selectedSeat.set(null);
    }
  }

  /**
   * Save all modified seats via batch update API
   */
  saveModifiedSeats() {
    const modifiedSeats = this.modifiedSeats();

    if (modifiedSeats.length === 0) {
      Swal.fire({
        icon: 'info',
        title: 'Thông báo!',
        text: 'Không có ghế nào bị thay đổi',
        confirmButtonText: 'OK'
      });
      return;
    }

    // Confirm before update
    Swal.fire({
      icon: 'question',
      title: 'Xác nhận',
      text: `Cập nhật ${modifiedSeats.length} ghế?`,
      showCancelButton: true,
      confirmButtonText: 'Cập nhật',
      cancelButtonText: 'Hủy'
    }).then((result) => {
      if (result.isConfirmed) {
        this.batchUpdateSeats(modifiedSeats);
      }
    });
  }

  /**
   * Batch update seats via API
   */
  private batchUpdateSeats(seatsToUpdate: BatchUpdateSeat[]) {
    this.isUpdatingSeats.set(true);

    const request: BatchUpdateSeatsRequest = {
      seats: seatsToUpdate
    };

    this.roomService.batchUpdateSeats(request).subscribe({
      next: (response: BatchUpdateSeatsResponse) => {
        console.log('[RoomWithSeats] Batch update response:', response);
        this.isUpdatingSeats.set(false);

        if (response.failureCount === 0) {
          // All success
          Swal.fire({
            icon: 'success',
            title: 'Thành công!',
            text: `Cập nhật ${response.successCount} ghế thành công`,
            confirmButtonText: 'OK',
            timer: 1500
          });

          // Reset changes and reload
          this.modifiedSeats.set([]);
          this.coupleSelection.set([]);
          this.selectedSeat.set(null);
          this.loadRoomWithSeats();
        } else {
          // Partial success
          Swal.fire({
            icon: 'warning',
            title: 'Cảnh báo!',
            html: `Cập nhật thành công: ${response.successCount}<br>Lỗi: ${response.failureCount}<br><br>` +
              response.failureReasons.map(r => `• ${r}`).join('<br>'),
            confirmButtonText: 'OK'
          });

          // Reload to sync
          this.loadRoomWithSeats();
        }
      },
      error: (err) => {
        console.error('[RoomWithSeats] Error updating seats:', err);
        this.isUpdatingSeats.set(false);

        let errorMessage = 'Lỗi khi cập nhật ghế';
        if (err?.error?.detail) {
          errorMessage = err.error.detail;
        } else if (err?.error?.message) {
          errorMessage = err.error.message;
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
   * Reset all changes and revert to original state
   */
  resetChanges() {
    if (this.modifiedSeats().length === 0) {
      return;
    }

    Swal.fire({
      icon: 'question',
      title: 'Xác nhận',
      text: 'Hủy tất cả thay đổi?',
      showCancelButton: true,
      confirmButtonText: 'Xác nhận',
      cancelButtonText: 'Hủy',
      confirmButtonColor: '#dc3545'
    }).then((result) => {
      if (result.isConfirmed) {
        // Revert to original state
        const originalMap = this.originalSeatLayout();
        const grid = this.seatLayout();

        for (let r = 0; r < grid.length; r++) {
          for (let c = 0; c < grid[r].length; c++) {
            const currentSeat = grid[r][c];
            const originalSeat = originalMap.get(currentSeat.seatIds[0]);

            if (originalSeat) {
              grid[r][c] = {
                ...originalSeat,
                isChanged: false
              };
            }
          }
        }

        this.seatLayout.set([...grid]);
        this.modifiedSeats.set([]);
        this.coupleSelection.set([]);
        this.selectedSeat.set(null);

        Swal.fire({
          icon: 'success',
          title: 'Thành công!',
          text: 'Đã hủy tất cả thay đổi',
          confirmButtonText: 'OK',
          timer: 1500
        });
      }
    });
  }

  /**
   * Start editing room
   */
  startEditRoom() {
    this.isEditingRoom.set(true);
  }

  /**
   * Cancel room edit
   */
  cancelEditRoom() {
    this.isEditingRoom.set(false);
    this.initEditForm();
  }

  /**
   * Update room details
   */
  updateRoomDetails() {
    const data = this.roomData();
    if (!data) return;

    const roomName = this.editRoomName().trim();
    if (!roomName) {
      Swal.fire({
        icon: 'warning',
        title: 'Lỗi!',
        text: 'Vui lòng nhập tên phòng',
        confirmButtonText: 'OK'
      });
      return;
    }

    this.isUpdatingRoom.set(true);

    this.roomService.updateRoom(
      data.id,
      roomName,
      this.editRoomTotalRow(),
      this.editRoomTotalCol(),
      this.editRoomIsActive()
    ).subscribe({
      next: (response) => {
        console.log('[RoomWithSeats] Room updated:', response);
        this.isUpdatingRoom.set(false);
        this.isEditingRoom.set(false);

        // Update local room data with response
        this.roomData.set({
          ...this.roomData()!,
          name: response.name,
          totalRow: response.totalRow,
          totalCol: response.totalCol,
          isActive: response.isActive
        });

        Swal.fire({
          icon: 'success',
          title: 'Thành công!',
          text: `Phòng "${response.name}" đã được cập nhật`,
          confirmButtonText: 'OK',
          timer: 1500,
          timerProgressBar: true
        });
      },
      error: (err) => {
        console.error('[RoomWithSeats] Error updating room:', err);
        this.isUpdatingRoom.set(false);

        let errorMessage = 'Lỗi khi cập nhật phòng';
        if (err?.error?.detail) {
          errorMessage = err.error.detail;
        } else if (err?.error?.errors?.message) {
          errorMessage = err.error.errors.message;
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
   * Get row name from index
   */
  getRowName(index: number): string {
    return String.fromCharCode(65 + index); // A, B, C, ...
  }

  /**
   * Create seats for room via API
   */
  createSeatsForRoom() {
    const data = this.roomData();
    if (!data) return;

    // Confirm before creating
    Swal.fire({
      icon: 'question',
      title: 'Xác nhận',
      text: `Tạo ${data.totalRow * data.totalCol} ghế (${data.totalRow} hàng × ${data.totalCol} cột)?`,
      showCancelButton: true,
      confirmButtonText: 'Tạo',
      cancelButtonText: 'Hủy'
    }).then((result) => {
      if (result.isConfirmed) {
        this.isCreatingSeats.set(true);

        this.roomService.createSeatsForRoom(data.id, data.totalRow, data.totalCol).subscribe({
          next: (response) => {
            console.log('[RoomWithSeats] Seats created:', response);
            this.isCreatingSeats.set(false);

            // Update local room data with new total seat count
            const currentData = this.roomData();
            if (currentData) {
              this.roomData.set({
                ...currentData,
                totalSeat: response.totalCreated
              });
            }

            Swal.fire({
              icon: 'success',
              title: 'Thành công!',
              text: `Đã tạo ${response.totalCreated} ghế thành công`,
              confirmButtonText: 'OK',
              timer: 1500
            });

            // Reload room data to get the new seats layout
            this.loadRoomWithSeats();
          },
          error: (err) => {
            console.error('[RoomWithSeats] Error creating seats:', err);
            this.isCreatingSeats.set(false);

            let errorMessage = 'Lỗi khi tạo ghế';
            if (err?.error?.detail) {
              errorMessage = err.error.detail;
            } else if (err?.error?.message) {
              errorMessage = err.error.message;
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
   * Close component
   */
  close() {
    this.onClose.emit();
  }
}
