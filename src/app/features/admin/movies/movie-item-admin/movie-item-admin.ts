import { Component, signal, computed, ChangeDetectionStrategy, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { MovieService, MovieDetail, Category, CategoryListResponse } from '../movie.service';

@Component({
  selector: 'app-movie-item-admin',
  imports: [CommonModule, FormsModule],
  templateUrl: './movie-item-admin.html',
  styleUrl: './movie-item-admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MovieItemAdmin implements OnInit {
  private movieService = inject(MovieService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  // State
  isLoading = signal(false);
  error = signal<string | null>(null);
  isUpdating = signal(false);
  isLoadingCategories = signal(false);

  // Original data (from API)
  originalMovie = signal<MovieDetail | null>(null);
  originalCategoryId = signal<string>('');  // Track original categoryId for before/after comparison

  // Form data (user editable)
  movieTitle = signal('');
  movieDescription = signal('');
  movieImage = signal('');
  movieBasePrice = signal(0);
  movieDuration = signal(0);
  movieCategoryId = signal('');  // Store categoryId (UUID)
  movieIsActive = signal(true);

  // Categories
  categories = signal<Category[]>([]);

  // Computed properties
  hasChanges = computed(() => {
    const original = this.originalMovie();
    if (!original) return false;
    return (
      this.movieTitle() !== original.title ||
      this.movieDescription() !== original.description ||
      this.movieImage() !== original.image ||
      this.movieBasePrice() !== original.basePrice ||
      this.movieDuration() !== original.duration ||
      this.movieCategoryId() !== this.originalCategoryId() ||
      this.movieIsActive() !== original.isActive
    );
  });

  // Format date for display
  formatDate(dateString: string): string {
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

  // Format currency
  formatCurrency(price: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(price);
  }

  ngOnInit() {
    const movieId = this.route.snapshot.paramMap.get('id');
    if (movieId) {
      this.loadMovieDetail(movieId);
      this.loadCategories();
    } else {
      this.error.set('ID phim không hợp lệ');
    }
  }

  /**
   * Load categories for dropdown
   */
  private loadCategories() {
    this.isLoadingCategories.set(true);

    this.movieService.getCategories().subscribe({
      next: (response: CategoryListResponse) => {
        console.log('[MovieItemAdmin] Categories loaded:', response);
        // Extract categories from paginated response
        this.categories.set(response.items);
        this.isLoadingCategories.set(false);
      },
      error: (error) => {
        console.error('[MovieItemAdmin] Error loading categories:', error);
        this.isLoadingCategories.set(false);
      }
    });
  }

  /**
   * Load movie detail from API
   */
  private loadMovieDetail(id: string) {
    this.isLoading.set(true);
    this.error.set(null);

    this.movieService.getMovieById(id).subscribe({
      next: (movie) => {
        console.log('[MovieItemAdmin] Movie loaded:', movie);
        this.originalMovie.set(movie);
        // Initialize form with original data
        this.movieTitle.set(movie.title);
        this.movieDescription.set(movie.description || '');
        this.movieImage.set(movie.image || '');
        this.movieBasePrice.set(movie.basePrice);
        this.movieDuration.set(movie.duration);
        // Store categoryId from API response
        this.movieCategoryId.set(movie.categoryId || '');
        this.originalCategoryId.set(movie.categoryId || '');  // Track original categoryId for change detection
        this.movieIsActive.set(movie.isActive);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('[MovieItemAdmin] Error loading movie:', error);
        this.error.set('Lỗi khi tải thông tin phim');
        this.isLoading.set(false);
      }
    });
  }

  /**
   * Handle update movie
   */
  updateMovie() {
    const original = this.originalMovie();
    if (!original) return;

    // Validation
    const title = this.movieTitle().trim();
    if (!title) {
      Swal.fire({
        icon: 'warning',
        title: 'Lỗi!',
        text: 'Vui lòng nhập tên phim',
        confirmButtonText: 'OK'
      });
      return;
    }

    if (this.movieBasePrice() < 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Lỗi!',
        text: 'Giá phim không thể âm',
        confirmButtonText: 'OK'
      });
      return;
    }

    if (this.movieDuration() <= 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Lỗi!',
        text: 'Thời lượng phim phải lớn hơn 0',
        confirmButtonText: 'OK'
      });
      return;
    }

    // Validate that categoryId is selected
    const selectedCategoryId = this.movieCategoryId();
    if (!selectedCategoryId) {
      Swal.fire({
        icon: 'warning',
        title: 'Lỗi!',
        text: 'Vui lòng chọn thể loại',
        confirmButtonText: 'OK'
      });
      return;
    }

    this.isUpdating.set(true);

    this.movieService.updateMovie(
      original.id,
      title,
      this.movieBasePrice(),
      this.movieDuration(),
      selectedCategoryId,  // Use selected categoryId
      this.movieDescription(),
      this.movieImage(),
      this.movieIsActive()
    ).subscribe({
      next: (response) => {
        console.log('[MovieItemAdmin] Movie updated successfully:', response);
        this.isUpdating.set(false);

        // Update originalMovie immediately to hide changes warning
        const updatedMovie: MovieDetail = {
          ...response,
          dateCreate: original.dateCreate,
          dateUpdate: new Date().toISOString(),
        };
        this.originalMovie.set(updatedMovie);

        // Update form fields to match new original
        this.movieTitle.set(response.title);
        this.movieDescription.set(response.description || '');
        this.movieImage.set(response.image || '');
        this.movieBasePrice.set(response.basePrice);
        this.movieDuration.set(response.duration);
        this.movieCategoryId.set(response.categoryId || '');
        this.originalCategoryId.set(response.categoryId || '');  // Update original categoryId to match current
        this.movieIsActive.set(response.isActive);

        Swal.fire({
          icon: 'success',
          title: 'Thành công!',
          text: `Phim "${response.title}" đã được cập nhật thành công`,
          confirmButtonText: 'OK',
          timer: 2000,
          timerProgressBar: true
        });
      },
      error: (error) => {
        console.error('[MovieItemAdmin] Error updating movie:', error);
        this.isUpdating.set(false);

        let errorMessage = 'Lỗi khi cập nhật phim';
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
    if (this.hasChanges()) {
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
          this.router.navigate(['/admin/movies']);
        }
      });
    } else {
      this.router.navigate(['/admin/movies']);
    }
  }

  /**
   * Reset form to original values
   */
  resetForm() {
    const original = this.originalMovie();
    if (original) {
      this.movieTitle.set(original.title);
      this.movieDescription.set(original.description || '');
      this.movieImage.set(original.image || '');
      this.movieBasePrice.set(original.basePrice);
      this.movieDuration.set(original.duration);
      this.movieCategoryId.set(original.categoryId || '');
      this.movieIsActive.set(original.isActive);
    }
  }

  /**
   * Delete movie
   */
  deleteMovie() {
    const original = this.originalMovie();
    if (!original) return;

    Swal.fire({
      icon: 'warning',
      title: 'Xóa Phim',
      text: `Bạn có chắc chắn muốn xóa phim "${original.title}"? Hành động này không thể hoàn tác.`,
      confirmButtonText: 'Xóa',
      cancelButtonText: 'Hủy',
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d'
    }).then((result) => {
      if (result.isConfirmed) {
        this.isUpdating.set(true);

        this.movieService.deleteMovie(original.id).subscribe({
          next: () => {
            console.log('[MovieItemAdmin] Movie deleted successfully');
            this.isUpdating.set(false);

            Swal.fire({
              icon: 'success',
              title: 'Thành công!',
              text: `Phim "${original.title}" đã được xóa thành công`,
              confirmButtonText: 'OK',
              timer: 1500,
              timerProgressBar: true
            }).then(() => {
              this.router.navigate(['/admin/movies']);
            });
          },
          error: (error) => {
            console.error('[MovieItemAdmin] Error deleting movie:', error);
            this.isUpdating.set(false);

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
}
