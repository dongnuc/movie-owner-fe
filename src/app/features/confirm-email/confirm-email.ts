import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService, ApiErrorResponse } from '../../core/services/auth.service';

@Component({
  selector: 'app-confirm-email',
  imports: [CommonModule],
  templateUrl: './confirm-email.html',
  styleUrl: './confirm-email.css',
})
export class ConfirmEmail implements OnInit {
  isLoading: boolean = true;
  isSuccess: boolean = false;
  message: string = '';
  errorMessage: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      const userId = params['userId'];
      const token = params['token'];

      if (!userId || !token) {
        this.isLoading = false;
        this.errorMessage = 'Liên kết xác nhận không hợp lệ. Vui lòng thử lại.';
        return;
      }

      this.confirmEmail(userId, token);
    });
  }

  private confirmEmail(userId: string, token: string): void {
    this.authService.confirmEmail(userId, token).subscribe({
      next: (response) => {
        this.isLoading = false;
        this.isSuccess = true;
        this.message = response.message || 'Email của bạn đã được xác nhận thành công!';

        // Redirect to login sau 3 giây
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 3000);
      },
      error: (error) => {
        this.isLoading = false;
        this.isSuccess = false;
        this.errorMessage = this.getErrorMessage(error);
        console.error('Lỗi xác nhận email:', error);
      },
    });
  }

  private getErrorMessage(error: any): string {
    if (error?.error) {
      const apiError = error.error as ApiErrorResponse;

      if (apiError.detail) {
        return apiError.detail;
      }
      if (apiError.errors?.message) {
        return apiError.errors.message;
      }
      if (apiError.type) {
        return this.convertErrorType(apiError.type);
      }
    }

    if (error?.message) {
      return error.message;
    }

    return 'Xác nhận email thất bại. Vui lòng thử lại.';
  }

  private convertErrorType(type: string): string {
    const errorMap: { [key: string]: string } = {
      'Auth.InvalidToken': 'Token xác nhận không hợp lệ hoặc đã hết hạn',
      'Auth.EmailAlreadyConfirmed': 'Email này đã được xác nhận rồi',
      'Auth.UserNotFound': 'Người dùng không tồn tại',
      'Auth.TokenExpired': 'Liên kết xác nhận đã hết hạn',
    };

    return errorMap[type] || `Lỗi: ${type}`;
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }
}
