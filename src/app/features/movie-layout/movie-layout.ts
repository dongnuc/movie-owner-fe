import { Component, signal, computed, inject, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { RoomLayoutService, BookingSeat, SeatRowLayout } from '../admin/theater/room-layout.service';

interface SelectedSeat extends BookingSeat {
  isSelected?: boolean;
}

@Component({
  selector: 'app-movie-layout',
  imports: [CommonModule],
  templateUrl: './movie-layout.html',
  styleUrl: './movie-layout.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MovieLayout implements OnInit, OnDestroy {
  private roomLayoutService = inject(RoomLayoutService);
  private activatedRoute = inject(ActivatedRoute);
  private router = inject(Router);

  // State signals
  isLoading = signal(false);
  error = signal<string | null>(null);
  roomLayout = signal<SeatRowLayout[]>([]);
  selectedSeats = signal<SelectedSeat[]>([]);
  isHoldingSeats = signal(false); // Track if holding sync is in progress
  remainingSeconds = signal<number>(0); // Session remaining time in seconds

  // Store previous state for rollback
  private previousSelectedSeats: SelectedSeat[] = [];

  // Track session countdown intervals
  private countdownInterval: any = null; // Countdown every 1 second
  private syncInterval: any = null; // Sync with server every 5 seconds

  // Flag to prevent further API calls when session expired
  private isSessionExpired = false;

  // Flag to prevent spam SweetAlert when session timeout
  private isTimeoutAlertShown = false;

  // Flag to prevent showing alert again after user dismissed it
  private isAlertDismissed = false;

  // Route param
  showingId = computed(() => this.activatedRoute.snapshot.paramMap.get('id') || '');

  // Computed properties
  totalSelectedSeats = computed(() => {
    let count = 0;
    this.selectedSeats().forEach(seat => {
      if (seat.seatTypeName.toLowerCase() === 'couple') {
        count += 2;
      } else {
        count += 1;
      }
    });
    return count;
  });

  totalPrice = computed(() => {
    // Calculate total price based on seat types
    // You can extend this based on your pricing logic
    return this.selectedSeats().length * 100000; // Example: 100k per seat
  });

  seatTypes = computed(() => this.roomLayoutService.getSeatTypes());

  // Format remaining seconds to mm:ss
  formattedRemainingTime = computed(() => {
    const seconds = this.remainingSeconds();
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  });

  ngOnInit(): void {
    this.loadRoomLayout();
  }

  ngOnDestroy(): void {
    this.stopSessionCountdown();
  }

  /**
   * Load room layout from the API
   */
  loadRoomLayout(): void {
    if (!this.showingId()) {
      this.error.set('Không tìm thấy suất chiếu');
      return;
    }

    this.isLoading.set(true);
    this.error.set(null);

    this.roomLayoutService.getRoomLayout(this.showingId()).subscribe({
      next: (data) => {
        this.roomLayout.set(data.layout);
        // Load user's held seats (isMine = true)
        const hasHeldSeats = this.loadUserHeldSeats();
        // Start session countdown only if there are held seats
        if (hasHeldSeats) {
          // Reset alert flags when loading new session
          this.isAlertDismissed = false;
          this.startSessionCountdown();
        } else {
          // Stop countdown if no held seats
          this.stopSessionCountdown();
        }
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Error loading room layout:', err);

        // Handle 401 Unauthorized - redirect to login
        if (err.status === 401) {
          this.error.set('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.');
          this.isLoading.set(false);
          // Redirect to login page after a short delay
          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 1500);
          return;
        }

        // Handle other errors
        this.error.set('Lỗi tải bố cục phòng. Vui lòng thử lại.');
        this.isLoading.set(false);
      }
    });
  }

  /**
   * Load user's held seats (isMine = true) from room layout
   * @returns true if there are held seats, false otherwise
   */
  private loadUserHeldSeats(): boolean {
    const heldSeats: SelectedSeat[] = [];

    // Iterate through all rows to find seats with isMine = true
    this.roomLayout().forEach(row => {
      row.seats.forEach(seat => {
        if (seat.isMine) {
          const selectedSeat: SelectedSeat = {
            ...seat,
            isSelected: true
          };
          heldSeats.push(selectedSeat);
        }
      });
    });

    if (heldSeats.length > 0) {
      console.log('Loaded user held seats:', heldSeats.map(s => `${s.rowName}${s.seatNumber}`).join(', '));
      this.selectedSeats.set(heldSeats);
      this.previousSelectedSeats = [...heldSeats];
      return true;
    } else {
      console.log('No held seats found for user');
      this.selectedSeats.set([]);
      return false;
    }
  }

  /**
   * Start session countdown with real-time countdown (1s) and periodic sync (5s)
   */
  private startSessionCountdown(): void {
    if (!this.showingId()) {
      console.warn('Cannot start session countdown: showingId is empty');
      return;
    }

    // Reset session expired flag
    this.isSessionExpired = false;

    // Stop any existing intervals
    this.stopSessionCountdown();

    // Load initial remaining time from API
    this.syncSessionTime();

    // Start real-time countdown - decrease every 1 second
    this.countdownInterval = setInterval(() => {
      if (this.isSessionExpired || this.isTimeoutAlertShown) {
        return;
      }

      const current = this.remainingSeconds();
      if (current > 0) {
        this.remainingSeconds.set(current - 1);
      } else if (current <= 0) {
        // Time's up - only handle once
        this.handleSessionTimeout();
      }
    }, 1000); // 1 second

    // Start periodic sync with server - update every 5 seconds for accuracy
    this.syncInterval = setInterval(() => {
      if (!this.isSessionExpired) {
        this.syncSessionTime();
      }
    }, 5000); // 5 seconds

    console.log('Session countdown started for showing:', this.showingId());
  }

  /**
   * Sync session time with server
   */
  private syncSessionTime(): void {
    // Only sync when there are selected seats
    if (!this.showingId() || this.isSessionExpired || this.selectedSeats().length === 0) {
      return;
    }

    this.roomLayoutService.getSessionRemainingSeconds(this.showingId()).subscribe({
      next: (response) => {
        const serverRemainingSeconds = response.remainingSeconds;
        const localRemainingSeconds = this.remainingSeconds();

        console.log(`Session time synced: local=${localRemainingSeconds}s, server=${serverRemainingSeconds}s`);

        // If server time differs significantly (more than 2 seconds), sync it
        // to handle network delays or server-side adjustments
        if (Math.abs(serverRemainingSeconds - localRemainingSeconds) > 2) {
          console.log(`Session time adjusted to match server: ${localRemainingSeconds}s → ${serverRemainingSeconds}s`);
          this.remainingSeconds.set(serverRemainingSeconds);
        }

        // If time runs out, show alert (only once and not if dismissed)
        if (serverRemainingSeconds <= 0 && !this.isTimeoutAlertShown && !this.isAlertDismissed) {
          this.handleSessionTimeout();
        }
        // If time is running low (less than 1 minute), show warning
        else if (serverRemainingSeconds < 60 && localRemainingSeconds >= 60) {
          console.warn('Session time is running out! Less than 1 minute remaining.');
        }
      },
      error: (err) => {
        console.error('Error syncing session time:', err);
        this.handleSessionSyncError(err);
      }
    });
  }

  /**
   * Handle session sync errors
   */
  private handleSessionSyncError(error: any): void {
    // Check if session has expired (status 400 with detail "Session has expired")
    if (error.status === 400 && error.error?.detail === 'Session has expired') {
      console.warn('Session has expired - stopping countdown and API calls');

      // Prevent multiple alerts
      if (this.isTimeoutAlertShown || this.isAlertDismissed) {
        return;
      }

      this.isSessionExpired = true;
      this.handleSessionExpired();
      return;
    }

    // For other errors, just log and continue countdown
    console.warn('Failed to sync session time, continuing with local countdown');
  }

  /**
   * Handle session expired scenario
   */
  private handleSessionExpired(): void {
    if (this.isTimeoutAlertShown) return;

    this.isTimeoutAlertShown = true;
    this.isSessionExpired = true;
    this.stopSessionCountdown();

    Swal.fire({
      title: 'Phiên giữ ghế hết hạn',
      text: 'Phiên giữ ghế của bạn đã hết hạn. Vui lòng chọn ghế và thanh toán lại.',
      icon: 'error',
      confirmButtonText: 'OK',
      confirmButtonColor: '#d32f2f',
      allowOutsideClick: false,
      allowEscapeKey: false,
    }).then(() => {
      this.clearSelection();
      this.loadRoomLayout();
    });
  }

  /**
   * Handle session timeout
   */
  private handleSessionTimeout(): void {
    if (this.isTimeoutAlertShown) return;

    this.isTimeoutAlertShown = true;
    this.isSessionExpired = true;
    this.stopSessionCountdown();

    Swal.fire({
      title: 'Hết thời gian giữ ghế',
      text: 'Phiên giữ ghế của bạn đã hết. Vui lòng chọn ghế và thanh toán lại.',
      icon: 'warning',
      confirmButtonText: 'OK',
      confirmButtonColor: '#667eea',
      allowOutsideClick: false,
      allowEscapeKey: false,
    }).then(() => {
      // KHÔNG reset flag ở đây
      this.clearSelection();

      // chỉ reload layout, KHÔNG start countdown lại ngay
      this.loadRoomLayout();
    });
  }

  /**
   * Stop session countdown
   */
  private stopSessionCountdown(): void {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = null;
    }

    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }

    console.log('Session countdown stopped');
  }

  /**
   * Handle seat click
   */
  selectSeat(seat: BookingSeat): void {

    if (this.isSessionExpired) {
      this.isSessionExpired = false;
      this.isTimeoutAlertShown = false;
    }
    // If a session timeout alert was dismissed, reset when user tries to select new seats
    if (this.isAlertDismissed && this.selectedSeats().length === 0) {
      this.isAlertDismissed = false;
      this.isTimeoutAlertShown = false;
      this.isSessionExpired = false;
    }

    // Cannot select if seat is not available
    if (this.isNotAvailable(seat)) {
      console.warn('Ghế này không khả dụng:', seat.rowName + seat.seatNumber);
      return;
    }

    console.log(' Ghế được chọn:', {
      id: seat.seatIds[0],
      rowIndex: seat.rowIndex,
      colIndex: seat.colIndex,
      rowName: seat.rowName,
      seatNumber: seat.seatNumber,
      seatTypeName: seat.seatTypeName,
      statusSeat: seat.statusSeat
    });

    // Store current state before making changes
    this.previousSelectedSeats = [...this.selectedSeats()];

    this.handleRegularSelection(seat);

    // Sync holding seats with server
    this.syncSelectedSeatsWithServer();
  }

  /**
   * Sync selected seats with server (holding seats)
   */
  private syncSelectedSeatsWithServer(): void {
    if (!this.showingId()) {
      return;
    }

    // If no seats selected, still sync to release all seats
    if (this.selectedSeats().length === 0) {
      this.syncWithServer([]);
      return;
    }

    this.isHoldingSeats.set(true);
    this.error.set(null);

    // Extract seat IDs from selected seats
    const seatIds = this.selectedSeats().map(seat => seat.seatIds[0]);

    console.log(' Sending holding seats to server:', {
      showingId: this.showingId(),
      selectedSeatIds: seatIds
    });

    this.roomLayoutService.syncHoldingSeats(this.showingId(), seatIds).subscribe({
      next: (response) => {
        console.log(' Holding seats response:', response);

        // Check if response indicates success
        if (response.success === false) {
          // Handle failed response
          this.handleSyncError(response.message || 'Lỗi khi giữ ghế. Vui lòng thử lại.');
          return;
        }

        // Success - no need to show notification
        console.log(' Holding seats synced successfully');
        this.isHoldingSeats.set(false);

        // If this is the first time selecting seats (previousSelectedSeats was empty),
        // start the countdown
        if (this.previousSelectedSeats.length === 0 && this.remainingSeconds() === 0) {
          console.log('✅ First seat selected, starting countdown...');
          // Reset alert flags
          this.isAlertDismissed = false;
          this.isTimeoutAlertShown = false;
          this.startSessionCountdown();
        }
      },
      error: (err) => {
        console.error(' Error syncing holding seats:', err);
        this.handleSyncError(err);
      }
    });
  }

  /**
   * Handle sync error - show alert and rollback selection
   */
  private handleSyncError(errorOrResponse: any): void {
    this.isHoldingSeats.set(false);

    let errorMessage = 'Lỗi khi giữ ghế. Vui lòng thử lại.';

    // Extract message from different response formats
    if (typeof errorOrResponse === 'string') {
      errorMessage = errorOrResponse;
    } else if (errorOrResponse?.error?.message) {
      errorMessage = errorOrResponse.error.message;
    } else if (errorOrResponse?.message) {
      errorMessage = errorOrResponse.message;
    }

    // Handle 401 Unauthorized - redirect to login
    if (errorOrResponse?.status === 401) {
      Swal.fire({
        title: 'Phiên hết hạn',
        text: 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.',
        icon: 'error',
        confirmButtonText: 'Đăng nhập'
      }).then(() => {
        this.router.navigate(['/login']);
      });
      return;
    }

    // Parse message: if contains "Failed to lock seats", it means other users are holding
    let displayMessage = errorMessage;
    if (errorMessage.toLowerCase().includes('failed to lock seats')) {
      displayMessage = '❌ Người khác đang giữ ghế này. Vui lòng chọn ghế khác.';
    }

    // Rollback selection to previous state
    console.log('🔄 Rolling back selection to:', this.previousSelectedSeats);
    this.selectedSeats.set([...this.previousSelectedSeats]);

    // Show sweet alert error
    Swal.fire({
      title: 'Không thể giữ ghế',
      text: displayMessage,
      icon: 'error',
      confirmButtonText: 'OK',
      confirmButtonColor: '#667eea'
    });

    console.warn('⚠️ ' + displayMessage);
  }

  /**
   * Sync with server (helper method)
   */
  private syncWithServer(seatIds: string[]): void {
    this.isHoldingSeats.set(true);

    this.roomLayoutService.syncHoldingSeats(this.showingId(), seatIds).subscribe({
      next: (response) => {
        console.log('✅ Seats released:', response);
        this.isHoldingSeats.set(false);
      },
      error: (err) => {
        console.error('❌ Error releasing seats:', err);
        this.isHoldingSeats.set(false);
      }
    });
  }



  /**
   * Handle regular seat selection
   */
  private handleRegularSelection(seat: BookingSeat): void {
    const selected = [...this.selectedSeats()];
    const index = selected.findIndex(s => s.rowIndex === seat.rowIndex && s.colIndex === seat.colIndex);

    if (index > -1) {
      // Deselect
      console.log(`❌ Hủy chọn ghế: ${seat.rowName}${seat.seatNumber}`);
      selected.splice(index, 1);
    } else {
      // Add to selection
      console.log(`✅ Chọn ghế: ${seat.rowName}${seat.seatNumber}`);
      const selectedSeat: SelectedSeat = {
        ...seat,
        isSelected: true
      };
      selected.push(selectedSeat);
    }

    // Always update with a new array reference to ensure signal change detection
    this.selectedSeats.set([...selected]);
    console.log('📊 Ghế đã chọn hiện tại:', selected.map(s => `${s.rowName}${s.seatNumber}`).join(', ') || 'Không có');
  }

  /**
   * Check if a seat is selected - use rowIndex-colIndex as unique identifier
   */
  isSeatSelected(seat: BookingSeat): boolean {
    const isSelected = this.selectedSeats().some(s =>
      s.rowIndex === seat.rowIndex && s.colIndex === seat.colIndex
    );
    return isSelected;
  }

  /**
   * Check if a seat is couple type
   */
  isCoupleTypeSeat(seat: BookingSeat): boolean {
    return seat.seatTypeName ? seat.seatTypeName.toLowerCase() === 'couple' : false;
  }



  /**
   * Check if seat is not available for selection
   * A seat is unavailable if:
   * - It's booked (statusSeat = 2)
   * - It's being held by others (statusSeat = 3 AND isMine = false)
   */
  isNotAvailable(seat: BookingSeat): boolean {
    // Booked seats are unavailable
    if (seat.statusSeat === 2) {
      return true;
    }

    // Held seats are unavailable only if not mine
    if (seat.statusSeat === 3 && !seat.isMine) {
      return true;
    }

    return false;
  }

  /**
   * Get seat background color
   * Color logic (by priority):
   * 1. Selected: Green (#00FF00)
   * 2. Held by me: Green (#00FF00) - statusSeat = 3 AND isMine = true
   * 3. Booked: Red (#FF0000)
   * 4. Held by others: Gray (#808080) - statusSeat = 3 AND isMine = false
   * 5. Available: By seat type color
   */
  getSeatColor(seat: BookingSeat): string {
    // Priority 1: Selected seats are always green
    if (this.isSeatSelected(seat)) {
      return '#00FF00'; // Green for selected
    }

    // Priority 2: Held by me - green
    if (seat.statusSeat === 3 && seat.isMine) {
      return '#00FF00'; // Green for my hold
    }

    // Priority 3: Booked seats are red
    if (seat.statusSeat === 2) {
      return '#FF0000'; // Red for booked
    }

    // Priority 4: Held by others - gray
    if (seat.statusSeat === 3 && !seat.isMine) {
      return '#808080'; // Gray for others holding
    }

    // Priority 5: Available seats by seat type color
    if (seat.statusSeat === 1) {
      return this.roomLayoutService.getSeatTypeColor(seat.seatTypeName);
    }

    return '#CCCCCC'; // Default light gray
  }

  /**
   * Get seat CSS class
   */
  getSeatClass(seat: BookingSeat): string {
    let classList = 'seat';

    if (this.isSeatSelected(seat)) {
      classList += ' seat-selected';
    }

    if (this.isNotAvailable(seat)) {
      classList += ' seat-unavailable';
    }

    return classList;
  }

  /**
   * Remove a seat from selection
   */
  removeSeat(rowIndex: number, colIndex: number): void {
    const selected = this.selectedSeats().filter(s => !(s.rowIndex === rowIndex && s.colIndex === colIndex));
    this.selectedSeats.set(selected);
  }

  /**
   * Clear all selections
   */
  clearSelection(): void {
    this.selectedSeats.set([]);
    this.error.set(null);

    // Stop countdown when all seats are cleared
    this.stopSessionCountdown();

    // Sync empty selection with server to release all held seats
    if (this.showingId()) {
      this.syncWithServer([]);
    }
  }

  /**
   * Confirm booking
   */
  confirmBooking(): void {
    if (this.selectedSeats().length === 0) {
      this.error.set('Vui lòng chọn ít nhất một ghế');
      return;
    }

    // Prepare seats data for booking
    const seatsForBooking = this.selectedSeats().map(seat => ({
      seatId: seat.seatIds[0],
      seatTypeName: seat.seatTypeName
    }));

    console.log('Booking seats:', seatsForBooking);
    console.log('Total seats:', this.totalSelectedSeats());
    console.log('Total price:', this.totalPrice());

    // TODO: Call booking service to create order
    // For now, just show success message
    alert(`Đã chọn ${this.totalSelectedSeats()} ghế. Tổng giá: ${this.totalPrice().toLocaleString()} ₫`);
  }

  /**
   * Close layout and go back
   */
  closeLayout(): void {
    this.router.navigate(['/movies']);
  }
}

