import { Component, signal, computed, ChangeDetectionStrategy, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { CategoryService, CategoryDetail } from '../category.service';

@Component({
  selector: 'app-cate-item-admin',
  imports: [CommonModule, FormsModule],
  templateUrl: './cate-item-admin.html',
  styleUrl: './cate-item-admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CateItemAdmin implements OnInit {
  private categoryService = inject(CategoryService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  // State
  isLoading = signal(false);
  error = signal<string | null>(null);
  isUpdating = signal(false);

  // Original data (from API)
  originalCategory = signal<CategoryDetail | null>(null);

  // Form data (user editable)
  categoryName = signal('');
  categoryIsActive = signal(true);

  // Computed properties
  hasChanges = computed(() => {
    const original = this.originalCategory();
    if (!original) return false;
    return (
      this.categoryName() !== original.name ||
      this.categoryIsActive() !== original.isActive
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

  ngOnInit() {
    const categoryId = this.route.snapshot.paramMap.get('id');
    if (categoryId) {
      this.loadCategoryDetail(categoryId);
    } else {
      this.error.set('ID danh mục không hợp lệ');
    }
  }

  /**
   * Load category detail from API
   */
  private loadCategoryDetail(id: string) {
    this.isLoading.set(true);
    this.error.set(null);

    this.categoryService.getCategoryById(id).subscribe({
      next: (category) => {
        console.log('[CateItemAdmin] Category loaded:', category);
        this.originalCategory.set(category);
        // Initialize form with original data
        this.categoryName.set(category.name);
        this.categoryIsActive.set(category.isActive);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('[CateItemAdmin] Error loading category:', error);
        this.error.set('Lỗi khi tải thông tin danh mục');
        this.isLoading.set(false);
      }
    });
  }

  /**
   * Handle update category
   */
  updateCategory() {
    const original = this.originalCategory();
    if (!original) return;

    // Validation
    const categoryName = this.categoryName().trim();
    if (!categoryName) {
      Swal.fire({
        icon: 'warning',
        title: 'Lỗi!',
        text: 'Vui lòng nhập tên thể loại',
        confirmButtonText: 'OK'
      });
      return;
    }

    this.isUpdating.set(true);

    this.categoryService.updateCategory(
      original.id,
      categoryName,
      this.categoryIsActive()
    ).subscribe({
      next: (response) => {
        console.log('[CateItemAdmin] Category updated successfully:', response);
        this.isUpdating.set(false);

        // Update originalCategory immediately to hide changes warning
        const updatedCategory: CategoryDetail = {
          ...response,
          dateCreate: original.dateCreate,
          dateUpdate: new Date().toISOString(), // Use current time for dateUpdate
        };
        this.originalCategory.set(updatedCategory);

        // Update form fields to match new original
        this.categoryName.set(response.name);
        this.categoryIsActive.set(response.isActive);

        Swal.fire({
          icon: 'success',
          title: 'Thành công!',
          text: `Thể loại "${response.name}" đã được cập nhật thành công`,
          confirmButtonText: 'OK',
          timer: 2000,
          timerProgressBar: true
        });
      },
      error: (error) => {
        console.error('[CateItemAdmin] Error updating category:', error);
        this.isUpdating.set(false);

        let errorMessage = 'Lỗi khi cập nhật danh mục';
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
        this.router.navigate(['/admin/categories']);
      }
    });
  }

  /**
   * Reset form to original values
   */
  resetForm() {
    const original = this.originalCategory();
    if (original) {
      this.categoryName.set(original.name);
      this.categoryIsActive.set(original.isActive);
    }
  }
}
