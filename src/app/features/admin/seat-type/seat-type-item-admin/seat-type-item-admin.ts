import { Component, signal, ChangeDetectionStrategy, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { SeatTypeService, SeatType } from '../seat-type.service';

@Component({
  selector: 'app-seat-type-item-admin',
  imports: [CommonModule, FormsModule],
  templateUrl: './seat-type-item-admin.html',
  styleUrl: './seat-type-item-admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeatTypeItemAdmin implements OnInit {
  private seatTypeService = inject(SeatTypeService);
  private activatedRoute = inject(ActivatedRoute);
  private router = inject(Router);

  // State
  isLoading = signal(false);
  isSaving = signal(false);
  error = signal<string | null>(null);
  seatType = signal<SeatType | null>(null);
  isCreating = signal(false);

  // Original values (for comparison)
  originalName = signal('');
  originalSurcharge = signal<number>(0);
  originalIsActive = signal(true);

  // Form values (editable)
  formName = signal('');
  formSurcharge = signal<number>(0);
  formIsActive = signal(true);
  formErrors = signal<{ [key: string]: string }>({});

  // Computed: Check if there are any changes
  hasChanges = computed(() => {
    return this.formName() !== this.originalName() ||
      this.formSurcharge() !== this.originalSurcharge() ||
      this.formIsActive() !== this.originalIsActive();
  });

  ngOnInit() {
    const id = this.activatedRoute.snapshot.paramMap.get('id');
    if (id) {
      this.loadSeatType(id);
    } else {
      this.isCreating.set(true);
    }
  }

  /**
   * Load seat type details
   */
  loadSeatType(id: string) {
    this.isLoading.set(true);
    this.error.set(null);

    this.seatTypeService.getSeatTypeById(id).subscribe({
      next: (response) => {
        console.log('[SeatTypeItemAdmin] Seat type loaded:', response);
        this.seatType.set(response);
        this.originalName.set(response.name);
        this.originalSurcharge.set(response.surcharge);
        this.originalIsActive.set(response.isActive);
        this.formName.set(response.name);
        this.formSurcharge.set(response.surcharge);
        this.formIsActive.set(response.isActive);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('[SeatTypeItemAdmin] Error loading seat type:', error);
        this.error.set('Lỗi khi tải thông tin loại ghế');
        this.isLoading.set(false);
      }
    });
  }

  /**
   * Reset to original values
   */
  resetChanges() {
    this.formName.set(this.originalName());
    this.formSurcharge.set(this.originalSurcharge());
    this.formIsActive.set(this.originalIsActive());
    this.formErrors.set({});
  }

  /**
   * Save changes
   */
  saveChanges() {
    // Validation
    const errors: { [key: string]: string } = {};

    const name = this.formName().trim();
    if (!name) {
      errors['name'] = 'Tên loại ghế không thể trống';
    }

    const surcharge = this.formSurcharge();
    if (surcharge < 0) {
      errors['surcharge'] = 'Phí thêm phải >= 0';
    }

    if (Object.keys(errors).length > 0) {
      this.formErrors.set(errors);
      return;
    }

    this.isSaving.set(true);

    const id = this.seatType()?.id;
    const isActive = this.formIsActive();

    if (!id) {
      // Create new
      this.seatTypeService.createSeatType(name, surcharge).subscribe({
        next: (response) => {
          console.log('[SeatTypeItemAdmin] Seat type created:', response);
          this.isSaving.set(false);
          this.seatType.set(response);

          // Update original values to match response (new state from server)
          this.originalName.set(response.name);
          this.originalSurcharge.set(response.surcharge);
          this.originalIsActive.set(response.isActive);

          // Also update form values to match response
          this.formName.set(response.name);
          this.formSurcharge.set(response.surcharge);
          this.formIsActive.set(response.isActive);

          Swal.fire({
            icon: 'success',
            title: 'Thành công!',
            text: `Loại ghế "${response.name}" đã được tạo`,
            confirmButtonText: 'OK',
            timer: 1500,
            timerProgressBar: true
          }).then(() => {
            this.router.navigate(['/admin/seat-types']);
          });
        },
        error: (error) => {
          console.error('[SeatTypeItemAdmin] Error creating seat type:', error);
          this.isSaving.set(false);

          let errorMessage = 'Lỗi khi tạo loại ghế';
          if (error?.error?.detail) {
            errorMessage = error.error.detail;
          } else if (error?.error?.errors?.message) {
            errorMessage = error.error.errors.message;
          }

          this.formErrors.set({ submit: errorMessage });
        }
      });
    } else {
      // Update existing
      this.seatTypeService.updateSeatType(id, name, surcharge, isActive).subscribe({
        next: (response) => {
          console.log('[SeatTypeItemAdmin] Seat type updated:', response);
          this.isSaving.set(false);
          this.seatType.set(response);

          // Update original values to match response (new state from server)
          this.originalName.set(response.name);
          this.originalSurcharge.set(response.surcharge);
          this.originalIsActive.set(response.isActive);

          // Also update form values to match response (ensure UI reflects DB state)
          this.formName.set(response.name);
          this.formSurcharge.set(response.surcharge);
          this.formIsActive.set(response.isActive);

          this.formErrors.set({});

          Swal.fire({
            icon: 'success',
            title: 'Thành công!',
            text: 'Loại ghế đã được cập nhật',
            confirmButtonText: 'OK',
            timer: 1500,
            timerProgressBar: true
          }).then(() => {
            // Navigate back to the updated seat type detail page
            this.router.navigate(['/admin/seat-type', id]);
          });
        },
        error: (error) => {
          console.error('[SeatTypeItemAdmin] Error updating seat type:', error);
          this.isSaving.set(false);

          let errorMessage = 'Lỗi khi cập nhật loại ghế';
          if (error?.error?.detail) {
            errorMessage = error.error.detail;
          } else if (error?.error?.errors?.message) {
            errorMessage = error.error.errors.message;
          }

          this.formErrors.set({ submit: errorMessage });
        }
      });
    }
  }

  /**
   * Delete seat type
   */
  deleteSeatType() {
    const current = this.seatType();
    if (!current) return;

    Swal.fire({
      icon: 'warning',
      title: 'Xóa Loại Ghế',
      text: `Bạn có chắc chắn muốn xóa loại ghế "${current.name}"? Hành động này không thể hoàn tác.`,
      confirmButtonText: 'Xóa',
      cancelButtonText: 'Hủy',
      showCancelButton: true,
      confirmButtonColor: '#e74c3c',
      cancelButtonColor: '#6c757d'
    }).then((result) => {
      if (result.isConfirmed) {
        this.isSaving.set(true);

        this.seatTypeService.deleteSeatType(current.id).subscribe({
          next: () => {
            console.log('[SeatTypeItemAdmin] Seat type deleted successfully');
            this.isSaving.set(false);

            Swal.fire({
              icon: 'success',
              title: 'Thành công!',
              text: `Loại ghế "${current.name}" đã được xóa`,
              confirmButtonText: 'OK',
              timer: 1500,
              timerProgressBar: true
            }).then(() => {
              this.router.navigate(['/admin/seat-types']);
            });
          },
          error: (error) => {
            console.error('[SeatTypeItemAdmin] Error deleting seat type:', error);
            this.isSaving.set(false);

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

  /**
   * Go back
   */
  goBack() {
    this.router.navigate(['/admin/seat-types']);
  }
}
