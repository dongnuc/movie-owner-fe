import { Component, input, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Movie } from '../../core/services/movie.service';

@Component({
  selector: 'app-movie-items',
  imports: [CommonModule],
  templateUrl: './movie-items.html',
  styleUrl: './movie-items.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MovieItems {
  private router = inject(Router);
  
  movie = input.required<Movie>();

  /**
   * Format price to Vietnamese Dong format
   */
  formatPrice(price: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(price);
  }

  /**
   * Format duration (minutes to hours and minutes)
   */
  formatDuration(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  }

  /**
   * Truncate description
   */
  truncateDescription(text: string, maxLength: number = 100): string {
    if (text?.length > maxLength) {
      return text.substring(0, maxLength) + '...';
    }
    return text || '';
  }

  /**
   * View movie detail
   */
  viewMovieDetail() {
    this.router.navigate(['/movies', this.movie().id]);
  }
}
