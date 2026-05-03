import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService, ApiErrorResponse } from '../../core/services/auth.service';
import { TokenStorageService } from '../../core/services/token-storage.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, CommonModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  userName: string = '';
  password: string = '';
  isLoading: boolean = false;
  isResendingEmail: boolean = false;
  isEmailNotConfirmed: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';

  constructor(private authService: AuthService, private tokenStorage: TokenStorageService) { }

  private getErrorMessage(error: any): string {
    // Kiểm tra format error từ API
    if (error?.error) {
      const apiError = error.error as ApiErrorResponse;

      // Ưu tiên: detail > errors.message > type > status
      if (apiError.detail) {
        return apiError.detail;
      }
      if (apiError.errors?.message) {
        return apiError.errors.message;
      }
      if (apiError.type) {
        // Chuyển đổi type thành message dễ hiểu
        return this.convertErrorType(apiError.type);
      }
    }

    // Fallback cho các loại lỗi khác
    if (error?.message) {
      return error.message;
    }

    return 'Đăng nhập thất bại. Vui lòng thử lại.';
  }

  private convertErrorType(type: string): string {
    const errorMap: { [key: string]: string } = {
      'Auth.InvalidCredentials': 'Tên người dùng hoặc mật khẩu không chính xác',
      'Auth.UserNotFound': 'Người dùng không tồn tại',
      'Auth.AccountLocked': 'Tài khoản đã bị khóa',
      'Auth.EmailNotConfirmed': 'Email chưa được xác nhận',
    };

    return errorMap[type] || `Lỗi: ${type}`;
  }

  private getErrorType(error: any): string | null {
    if (error?.error) {
      const apiError = error.error as ApiErrorResponse;
      return apiError.type || null;
    }
    return null;
  }

  onSubmit(): void {
    if (!this.userName || !this.password) {
      this.errorMessage = 'Vui lòng nhập tên người dùng và mật khẩu';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const credentials = {
      usernameOrEmail: this.userName,
      password: this.password,
    };

    this.authService.login(credentials).subscribe({
      next: (response) => {
        this.isLoading = false;
        this.successMessage = 'Đăng nhập thành công!';

        // Lưu tokens vào localStorage
        if (response.accessToken) {
          // Save access token and expiration time atomically
          this.tokenStorage.saveAccessTokenData(response.accessToken, response.accessTokenExpiresAt);

          // Extract user info từ JWT token
          const userInfo = this.authService.extractUserInfo(response.accessToken);
          if (userInfo) {
            this.tokenStorage.setUserInfo(userInfo);
          }
        }

        // Reset form
        this.userName = '';
        this.password = '';

        // Redirect to home sau 2 giây
        setTimeout(() => {
          window.location.href = '/';
        }, 2000);
      },
      error: (error) => {
        this.isLoading = false;
        const errorType = this.getErrorType(error);

        // Kiểm tra nếu lỗi là email chưa xác nhận
        if (errorType === 'Auth.EmailNotConfirmed') {
          this.isEmailNotConfirmed = true;
        } else {
          this.isEmailNotConfirmed = false;
        }

        this.errorMessage = this.getErrorMessage(error);
      },
    });
  }

  onResendEmail(): void {
    // Validate email input
    if (!this.userName) {
      this.errorMessage = 'Vui lòng nhập email để gửi lại liên kết xác nhận';
      return;
    }

    this.isResendingEmail = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.authService.resendConfirmEmail(this.userName).subscribe({
      next: (response) => {
        this.isResendingEmail = false;
        this.successMessage = response.message || 'Email xác nhận đã được gửi lại. Vui lòng kiểm tra hộp thư của bạn.';
      },
      error: (error) => {
        this.isResendingEmail = false;
        this.errorMessage = this.getErrorMessage(error);
      },
    });
  }
}
