import { Component, signal, ChangeDetectionStrategy, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MovieUserService, Movie, ShowingTime, TheaterForDate, ShowingResponse } from '../../core/services/movie-user.service';


interface DayItem {
  date: string; // YYYY-MM-DD
  dayLabel: string; // "Thứ Hai, 19/04"
  dayOfWeek: string; // "Thứ Hai"
  dayOfMonth: string; // "19"
  dayDate: string; // "19/04"
  showingCount: number; // Số suất chiếu trong ngày
}

@Component({
  selector: 'app-movie-detail',
  imports: [CommonModule],
  templateUrl: './movie-detail.html',
  styleUrl: './movie-detail.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MovieDetail implements OnInit {
  private movieUserService = inject(MovieUserService);
  private activatedRoute = inject(ActivatedRoute);
  private router = inject(Router);

  // State
  isLoading = signal(false);
  error = signal<string | null>(null);
  movie = signal<Movie | null>(null);
  showingTimes = signal<ShowingTime[]>([]);
  showingsFromNewApi = signal<ShowingResponse[]>([]); // New API response data
  theatersForSelectedDate = signal<TheaterForDate[]>([]);
  selectedDate = signal<string | null>(null);
  selectedTheater = signal<TheaterForDate | null>(null);

  // Computed
  movieId = computed(() => this.activatedRoute.snapshot.paramMap.get('id'));

  next7Days = computed(() => {
    const today = new Date();
    const days: DayItem[] = [];

    for (let i = 0; i < 14; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD

      const dayOfWeek = date.toLocaleDateString('vi-VN', { weekday: 'long' });
      const dayOfMonth = date.toLocaleDateString('vi-VN', { day: '2-digit' });
      const month = date.toLocaleDateString('vi-VN', { month: '2-digit' });
      const dayDate = `${dayOfMonth}/${month}`;
      const dayLabel = `${dayOfWeek}, ${dayDate}`;

      // Count showings for this date
      const showingCount = this.showingTimes()
        .filter(showing => showing.startTime.split('T')[0] === dateStr).length;

      days.push({
        date: dateStr,
        dayLabel,
        dayOfWeek,
        dayOfMonth,
        dayDate,
        showingCount
      });
    }

    return days;
  });

  filteredShowingsByDateAndTheater = computed(() => {
    const selectedDate = this.selectedDate();
    const selectedTheater = this.selectedTheater();

    if (!selectedDate || !selectedTheater) return [];

    return this.showingTimes()
      .filter(showing =>
        showing.startTime.split('T')[0] === selectedDate &&
        showing.theaterName === selectedTheater.theaterName
      )
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  });

  occupancyRate = computed(() => {
    const showings = this.filteredShowingsByDateAndTheater();
    if (showings.length === 0) return 0;
    const totalSeats = showings.reduce((sum, s) => sum + s.totalSeats, 0);
    const availableSeats = showings.reduce((sum, s) => sum + s.availableSeats, 0);
    return Math.round(((totalSeats - availableSeats) / totalSeats) * 100);
  });

  /**
   * Computed property to format showings from new API response
   * Maps ShowingResponse to ShowingTime-like structure for template compatibility
   */
  formattedShowingsFromNewApi = computed(() => {
    return this.showingsFromNewApi().map(showing => ({
      id: showing.id,
      startTime: showing.timeStart,
      basePrice: showing.price,
      availableSeats: showing.avaiableSeats,
      // Default values for fields not available in new API
      theaterId: '',
      theaterName: this.selectedTheater()?.theaterName || '',
      roomNumber: 0,
      endTime: '',
      totalSeats: showing.avaiableSeats, // Use availableSeats as totalSeats since we don't have this info
    })) as ShowingTime[];
  });

  ngOnInit() {
    // Load movie from API
    const movieId = this.movieId();
    if (movieId) {
      this.loadMovieDetail(movieId);
    }

    // Auto-select first date
    setTimeout(() => {
      const days = this.next7Days();
      if (days.length > 0 && !this.selectedDate()) {
        this.selectedDate.set(days[0].date);
        this.loadTheatersForDate(days[0].date);
      }
    }, 0);
  }

  /**
   * Load movie details from API
   */
  loadMovieDetail(id: string) {
    this.isLoading.set(true);
    this.movieUserService.getMovieDetail(id).subscribe({
      next: (data) => {
        this.movie.set(data);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading movie:', error);
        this.error.set('Không thể tải thông tin phim');
        this.isLoading.set(false);
      }
    });
  }

  /**
   * Load showings for selected theater and date from service
   */
  loadShowingsForTheaterAndDate(theaterName: string, date: string) {
    const movieId = this.movieId();
    if (!movieId || !theaterName || !date) return;

    this.isLoading.set(true);
    this.movieUserService.getShowingsForTheaterAndDate(movieId, theaterName, date).subscribe({
      next: (data) => {
        this.showingTimes.set(data);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading showings:', error);
        this.showingTimes.set([]);
        this.isLoading.set(false);
      }
    });
  }

  /**
   * Get occupancy percentage for a showing
   */
  getOccupancyPercentage(showing: ShowingTime): number {
    return Math.round(((showing.totalSeats - showing.availableSeats) / showing.totalSeats) * 100);
  }

  /**
   * Get occupancy status badge
   */
  getOccupancyStatus(showing: ShowingTime): string {
    const percentage = this.getOccupancyPercentage(showing);
    if (percentage >= 80) return 'Sắp hết';
    if (percentage >= 50) return 'Còn ít';
    return 'Còn trống';
  }

  /**
   * Get occupancy badge color
   */
  getOccupancyColor(showing: ShowingTime): string {
    const percentage = this.getOccupancyPercentage(showing);
    if (percentage >= 80) return 'danger';
    if (percentage >= 50) return 'warning';
    return 'success';
  }

  /**
   * Format time
   */
  formatTime(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }

  /**
   * Format date label (e.g., "Thứ Hai, 18/04")
   */
  formatDateLabel(dateString: string): string {
    const date = new Date(dateString + 'T00:00:00');
    const dayName = date.toLocaleDateString('vi-VN', { weekday: 'long' });
    const dateFormatted = date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
    return `${dayName}, ${dateFormatted}`;
  }

  /**
   * Go back
   */
  goBack() {
    this.router.navigate(['/movies']);
  }

  /**
   * Book showing
   */
  bookShowing(showing: ShowingTime) {
    console.log('Booking showing:', showing);
    // Navigate to booking page
    this.router.navigate(['/booking', showing.id]);
  }

  /**
   * Select date
   */
  selectDate(date: string) {
    this.selectedDate.set(date);
    this.selectedTheater.set(null); // Reset theater selection
    this.loadTheatersForDate(date);
  }

  /**
   * Load theaters for selected date from service
   */
  loadTheatersForDate(date: string) {
    const movieId = this.movieId();
    if (!movieId || !date) return;

    this.movieUserService.getTheatersForDate(movieId, date).subscribe({
      next: (data) => {
        this.theatersForSelectedDate.set(data);
        this.selectedTheater.set(null);
      },
      error: (error) => {
        console.error('Error loading theaters:', error);
        this.theatersForSelectedDate.set([]);
        this.selectedTheater.set(null);
      }
    });
  }

  /**
   * Select theater and load showings using the new API endpoint
   */
  selectTheater(theater: TheaterForDate) {
    console.log('🎬 selectTheater called with theater object:', theater);
    console.log('🎬 Theater fields:', Object.keys(theater));

    this.selectedTheater.set(theater);
    const selectedDate = this.selectedDate();
    const theaterId = theater.theaterId;

    console.log('📅 selectedDate:', selectedDate);
    console.log('🏢 theaterId:', theaterId);
    console.log('🏢 theaterName:', theater.theaterName);

    // If theaterId is not available, we need it from the API
    if (!theaterId) {
      console.error('❌ ERROR: theaterId is not available in theater object. Backend needs to provide this field.');
      console.error('Please ensure the API endpoint returns theaterId in the theater object.');
      return;
    }

    if (selectedDate && theaterId) {
      console.log('✅ Loading showings with theaterId:', theaterId, 'date:', selectedDate);
      this.loadShowingsByTheaterAndDate(theaterId, selectedDate);
    } else {
      console.warn('⚠️ Cannot load showings - missing selectedDate or theaterId', { selectedDate, theaterId });
    }
  }

  /**
   * Load showings by theaterId and date using the new API endpoint
   * API: GET /api/v1/showings/movie/{movieId}?theaterId={theaterId}&date={date}
   */
  loadShowingsByTheaterAndDate(theaterId: string, date: string) {
    const movieId = this.movieId();
    console.log('Loading showings for theaterId:', theaterId, 'date:', date);

    if (!movieId || !theaterId || !date) return;

    this.isLoading.set(true);
    this.movieUserService.getShowingsByTheaterAndDate(movieId, theaterId, date).subscribe({
      next: (data) => {
        this.showingsFromNewApi.set(data);
        console.log('Showings loaded from new API:', data);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading showings from new API:', error);
        this.showingsFromNewApi.set([]);
        this.isLoading.set(false);
      }
    });
  }


}
