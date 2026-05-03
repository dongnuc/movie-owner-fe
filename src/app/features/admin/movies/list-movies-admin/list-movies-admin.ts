import { Component, signal, computed, ChangeDetectionStrategy, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { MovieService, Movie, Category } from '../movie.service';

@Component({
  selector: 'app-list-movies-admin',
  imports: [CommonModule, FormsModule],
  templateUrl: './list-movies-admin.html',
  styleUrl: './list-movies-admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListMoviesAdmin implements OnInit {
  private movieService = inject(MovieService);
  private router = inject(Router);

  // State
  allMovies = signal<Movie[]>([]);
  isLoading = signal(false);
  error = signal<string | null>(null);

  // Pagination
  currentPage = signal(1);
  pageSize = signal(10);
  totalCount = signal(0);
  hasNextPage = signal(false);
  hasPreviousPage = signal(false);

  // Filters
  searchQuery = signal('');
  categoryFilter = signal('');
  statusFilter = signal<'all' | 'active' | 'inactive'>('all');

  // Toggle status state
  togglingMovieId = signal<string | null>(null);

  // Create modal state
  isCreateModalOpen = signal(false);
  newMovieTitle = signal('');
  newMovieDescription = signal('');
  newMovieImage = signal('');
  newMovieBasePrice = signal(0);
  newMovieDuration = signal(0);
  newMovieCategoryId = signal('');
  newMovieIsActive = signal(true);
  createModalError = signal<string | null>(null);
  isCreating = signal(false);

  // Categories for dropdown
  categories = signal<Category[]>([]);
  isLoadingCategories = signal(false);

  // Get unique categories from movies
  availableCategories = computed(() => {
    const categories = new Set(this.allMovies().map(m => m.categoryName));
    return Array.from(categories).sort();
  });

  // Computed properties for client-side filtering
  filteredMovies = computed(() => {
    let result = [...this.allMovies()];

    // Search filter (title or category)
    if (this.searchQuery()) {
      const query = this.searchQuery().toLowerCase();
      result = result.filter(m =>
        m.title.toLowerCase().includes(query) ||
        m.categoryName.toLowerCase().includes(query)
      );
    }

    // Category filter
    if (this.categoryFilter()) {
      result = result.filter(m => m.categoryName === this.categoryFilter());
    }

    // Status filter
    if (this.statusFilter() !== 'all') {
      const isActive = this.statusFilter() === 'active';
      result = result.filter(m => m.isActive === isActive);
    }

    return result;
  });

  // Display movies
  displayedMovies = computed(() => this.filteredMovies());

  totalPages = computed(() => Math.ceil(this.totalCount() / this.pageSize()));
  startIndex = computed(() => (this.currentPage() - 1) * this.pageSize() + 1);
  endIndex = computed(() => Math.min(this.startIndex() + this.displayedMovies().length - 1, this.totalCount()));

  ngOnInit() {
    this.loadMovies();
    this.loadCategories();
  }

  /**
   * Load movies from API
   */
  private loadMovies() {
    this.isLoading.set(true);
    this.error.set(null);

    this.movieService.getAdminMovies({
      pageNumber: this.currentPage(),
      pageSize: this.pageSize(),
    }).subscribe({
      next: (response) => {
        console.log('[ListMoviesAdmin] Movies loaded:', response);
        this.allMovies.set(response.items);
        this.totalCount.set(response.totalCount);
        this.hasNextPage.set(response.hasNextPage);
        this.hasPreviousPage.set(response.hasPrevious);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('[ListMoviesAdmin] Error loading movies:', error);
        this.error.set('Lỗi khi tải danh sách phim');
        this.isLoading.set(false);
      }
    });
  }

  /**
   * Load categories from API
   */
  private loadCategories() {
    this.isLoadingCategories.set(true);
    this.movieService.getCategories().subscribe({
      next: (response) => {
        console.log('[ListMoviesAdmin] Categories loaded:', response);
        this.categories.set(response.items);
        this.isLoadingCategories.set(false);
      },
      error: (error) => {
        console.error('[ListMoviesAdmin] Error loading categories:', error);
        this.isLoadingCategories.set(false);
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
   * Handle category filter change
   */
  onCategoryFilterChangeEvent(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    this.categoryFilter.set(value);
  }

  /**
   * Handle status filter change
   */
  onStatusFilterChangeEvent(event: Event) {
    const value = (event.target as HTMLSelectElement).value as 'all' | 'active' | 'inactive';
    this.statusFilter.set(value);
  }

  /**
   * Change page size
   */
  onPageSizeChangeEvent(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    this.pageSize.set(parseInt(value, 10));
    this.currentPage.set(1);
    this.loadMovies();
  }

  /**
   * Next page
   */
  nextPage() {
    if (this.hasNextPage()) {
      this.currentPage.update(p => p + 1);
      this.loadMovies();
    }
  }

  /**
   * Previous page
   */
  previousPage() {
    if (this.hasPreviousPage()) {
      this.currentPage.update(p => p - 1);
      this.loadMovies();
    }
  }

  /**
   * Go to specific page
   */
  goToPage(page: number) {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
      this.loadMovies();
    }
  }

  /**
   * Toggle movie status
   */
  toggleStatus(movie: Movie) {
    const action = movie.isActive ? 'Vô hiệu hóa' : 'Kích hoạt';
    Swal.fire({
      icon: 'question',
      title: 'Xác nhận',
      text: `Bạn có chắc chắn muốn ${action.toLowerCase()} phim "${movie.title}" không?`,
      confirmButtonText: 'Xác nhận',
      cancelButtonText: 'Hủy',
      showCancelButton: true,
      confirmButtonColor: '#3498db',
      cancelButtonColor: '#6c757d'
    }).then((result) => {
      if (result.isConfirmed) {
        this.togglingMovieId.set(movie.id);

        // Load full movie details first to ensure we have all info
        this.movieService.getMovieById(movie.id).subscribe({
          next: (fullMovie) => {
            console.log('[ListMoviesAdmin] Full movie loaded for status update:', fullMovie);

            // Update movie with all current info except status (which will be toggled)
            this.movieService.updateMovie(
              movie.id,
              fullMovie.title,
              fullMovie.basePrice,
              fullMovie.duration,
              fullMovie.categoryId || '',  // Use categoryId from API response
              fullMovie.description,
              fullMovie.image,
              !movie.isActive  // Only change: toggle status
            ).subscribe({
              next: (response) => {
                console.log('[ListMoviesAdmin] Movie status updated:', response);
                this.togglingMovieId.set(null);

                Swal.fire({
                  icon: 'success',
                  title: 'Thành công!',
                  text: `Phim "${movie.title}" đã được ${action.toLowerCase()} thành công`,
                  confirmButtonText: 'OK',
                  timer: 1500,
                  timerProgressBar: true
                });

                this.loadMovies();
              },
              error: (error) => {
                console.error('[ListMoviesAdmin] Error updating movie status:', error);
                this.togglingMovieId.set(null);

                Swal.fire({
                  icon: 'error',
                  title: 'Lỗi!',
                  text: `Lỗi khi ${action.toLowerCase()} phim`,
                  confirmButtonText: 'OK'
                });
              }
            });
          },
          error: (error) => {
            console.error('[ListMoviesAdmin] Error loading full movie details:', error);
            this.togglingMovieId.set(null);

            Swal.fire({
              icon: 'error',
              title: 'Lỗi!',
              text: 'Lỗi khi tải thông tin phim chi tiết',
              confirmButtonText: 'OK'
            });
          }
        });
      }
    });
  }

  /**
   * Delete movie
   */
  deleteMovie(movie: Movie) {
    Swal.fire({
      icon: 'warning',
      title: 'Xóa Phim',
      text: `Bạn có chắc chắn muốn xóa phim "${movie.title}"? Hành động này không thể hoàn tác.`,
      confirmButtonText: 'Xóa',
      cancelButtonText: 'Hủy',
      showCancelButton: true,
      confirmButtonColor: '#e74c3c',
      cancelButtonColor: '#6c757d'
    }).then((result) => {
      if (result.isConfirmed) {
        this.movieService.deleteMovie(movie.id).subscribe({
          next: () => {
            console.log('[ListMoviesAdmin] Movie deleted successfully');

            Swal.fire({
              icon: 'success',
              title: 'Thành công!',
              text: `Phim "${movie.title}" đã được xóa thành công`,
              confirmButtonText: 'OK',
              timer: 1500,
              timerProgressBar: true
            });

            this.loadMovies();
          },
          error: (error) => {
            console.error('[ListMoviesAdmin] Error deleting movie:', error);

            let errorMessage = 'Lỗi khi xóa phim';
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
   * View movie details
   */
  viewMovieDetail(movieId: string) {
    this.router.navigate(['/admin/movies', movieId]);
  }

  /**
   * Format currency
   */
  formatCurrency(price: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(price);
  }

  /**
   * Open create movie modal
   */
  openCreateModal() {
    this.newMovieTitle.set('');
    this.newMovieDescription.set('');
    this.newMovieImage.set('');
    this.newMovieBasePrice.set(0);
    this.newMovieDuration.set(0);
    this.newMovieCategoryId.set('');
    this.newMovieIsActive.set(true);
    this.createModalError.set(null);
    this.isCreateModalOpen.set(true);
  }

  /**
   * Close create movie modal
   */
  closeCreateModal() {
    this.newMovieTitle.set('');
    this.newMovieDescription.set('');
    this.newMovieImage.set('');
    this.newMovieBasePrice.set(0);
    this.newMovieDuration.set(0);
    this.newMovieCategoryId.set('');
    this.newMovieIsActive.set(true);
    this.createModalError.set(null);
    this.isCreateModalOpen.set(false);
  }

  /**
   * Submit create movie form
   */
  submitCreateMovie() {
    // Validation
    const title = this.newMovieTitle().trim();
    const basePrice = this.newMovieBasePrice();
    const duration = this.newMovieDuration();
    const categoryId = this.newMovieCategoryId();
    const image = this.newMovieImage().trim();
    const description = this.newMovieDescription().trim();
    const isActive = this.newMovieIsActive();

    // Validate required fields
    if (!title) {
      this.createModalError.set('Tên phim là bắt buộc');
      return;
    }

    if (basePrice < 0) {
      this.createModalError.set('Giá cơ bản phải lớn hơn hoặc bằng 0');
      return;
    }

    if (duration <= 0) {
      this.createModalError.set('Thời lượng phải lớn hơn 0');
      return;
    }

    if (!categoryId) {
      this.createModalError.set('Thể loại là bắt buộc');
      return;
    }

    this.createModalError.set(null);
    this.isCreating.set(true);

    console.log('[ListMoviesAdmin] Creating movie:', {
      title,
      basePrice,
      duration,
      categoryId,
      description,
      image,
      isActive
    });

    this.movieService.createMovie(
      title,
      basePrice,
      duration,
      categoryId,
      description || undefined,
      image || undefined,
      isActive
    ).subscribe({
      next: (response) => {
        console.log('[ListMoviesAdmin] Movie created successfully:', response);
        this.isCreating.set(false);

        Swal.fire({
          icon: 'success',
          title: 'Thành công!',
          text: `Phim "${title}" đã được tạo thành công`,
          confirmButtonText: 'OK',
          timer: 1500,
          timerProgressBar: true
        });

        this.closeCreateModal();
        this.loadMovies();
      },
      error: (error) => {
        console.error('[ListMoviesAdmin] Error creating movie:', error);
        this.isCreating.set(false);

        let errorMessage = 'Lỗi khi tạo phim';
        if (error?.error?.detail) {
          errorMessage = error.error.detail;
        } else if (error?.error?.errors?.message) {
          errorMessage = error.error.errors.message;
        } else if (error?.error?.message) {
          errorMessage = error.error.message;
        }

        this.createModalError.set(errorMessage);
      }
    });
  }
}
