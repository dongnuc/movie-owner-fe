import { Component, signal, computed, effect, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MovieService, Movie, MovieListResponse, Category } from '../../core/services/movie.service';
import { MovieItems } from '../movie-items/movie-items';

@Component({
  selector: 'app-home',
  imports: [CommonModule, FormsModule, MovieItems],
  templateUrl: './home.html',
  styleUrl: './home.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  private movieService = inject(MovieService);

  // State
  movies = signal<Movie[]>([]);
  categories = signal<Category[]>([]);
  isLoading = signal(false);
  error = signal<string | null>(null);

  // Pagination
  currentPage = signal(1);
  pageSize = signal(10);
  totalCount = signal(0);

  // Filter
  selectedCategoryId = signal('');
  searchQuery = signal('');
  sortBy = signal('');

  // Computed
  totalPages = computed(() => Math.ceil(this.totalCount() / this.pageSize()));
  hasNextPage = computed(() => this.currentPage() < this.totalPages());
  hasPrevious = computed(() => this.currentPage() > 1);
  displayedMovies = computed(() => this.movies());

  constructor() {
    // Load categories on init
    this.loadCategories();

    // Load movies whenever filters or pagination changes
    effect(() => {
      this.loadMovies();
    }, { allowSignalWrites: true });
  }

  /**
   * Handle search input change - real-time
   */
  onSearch(value: string): void {
    this.searchQuery.set(value);
    this.currentPage.set(1); // Reset to first page when search changes
  }

  /**
   * Load movies from API with current filters and pagination
   */
  loadMovies() {
    this.isLoading.set(true);
    this.error.set(null);

    this.movieService.getMovies({
      pageNumber: this.currentPage(),
      pageSize: this.pageSize(),
      categoryId: this.selectedCategoryId() || undefined,
      search: this.searchQuery() || undefined,
      sortBy: this.sortBy() || undefined,
    }).subscribe({
      next: (response: MovieListResponse) => {
        this.movies.set(response.items);
        this.totalCount.set(response.totalCount);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.error.set('Không thể tải danh sách phim. Vui lòng thử lại.');
        this.isLoading.set(false);
      }
    });
  }

  /**
   * Load available categories
   */
  loadCategories() {
    this.movieService.getCategories().subscribe({
      next: (response) => {
        this.categories.set(response.items);
      },
      error: (err) => {
        // Don't show error, just use empty categories
      }
    });
  }

  /**
   * Reset filters and go back to first page
   */
  resetFilters() {
    this.selectedCategoryId.set('');
    this.searchQuery.set('');
    this.sortBy.set('');
    this.currentPage.set(1);
  }

  /**
   * Go to specific page
   */
  goToPage(page: number) {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  /**
   * Next page
   */
  nextPage() {
    if (this.hasNextPage()) {
      this.currentPage.update(p => p + 1);
    }
  }

  /**
   * Previous page
   */
  previousPage() {
    if (this.hasPrevious()) {
      this.currentPage.update(p => p - 1);
    }
  }
}
