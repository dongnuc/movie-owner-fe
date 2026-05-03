import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService, ApiErrorResponse } from '../../core/services/auth.service';
import { TokenStorageService } from '../../core/services/token-storage.service';

@Component({
  selector: 'app-register',
  imports: [FormsModule, CommonModule],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  username: string = '';
  email: string = '';
  password: string = '';
  confirmPassword: string = '';
  isLoading: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  passwordMismatchError: boolean = false;

  constructor(private authService: AuthService, private tokenStorage: TokenStorageService) { }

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

    return 'Đăng ký thất bại. Vui lòng thử lại.';
  }

  private convertErrorType(type: string): string {
    const errorMap: { [key: string]: string } = {
      'Auth.UserAlreadyExists': 'Tên người dùng đã tồn tại',
      'Auth.EmailAlreadyExists': 'Email đã được đăng ký',
      'Auth.InvalidEmail': 'Email không hợp lệ',
      'Auth.WeakPassword': 'Mật khẩu không đủ mạnh',
      'Validation.Error': 'Dữ liệu không hợp lệ',
    };

    return errorMap[type] || `Lỗi: ${type}`;
  }

  onPasswordChange(): void {
    this.passwordMismatchError = this.password !== this.confirmPassword && this.confirmPassword !== '';
  }

  onSubmit(): void {
    // Validate required fields
    if (!this.username || !this.email || !this.password || !this.confirmPassword) {
      this.errorMessage = 'Vui lòng điền đầy đủ các trường bắt buộc';
      return;
    }

    // Validate password match
    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Mật khẩu xác nhận không khớp';
      this.passwordMismatchError = true;
      return;
    }

    // Validate password length
    if (this.password.length < 6) {
      this.errorMessage = 'Mật khẩu phải có ít nhất 6 ký tự';
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.email)) {
      this.errorMessage = 'Email không hợp lệ';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.passwordMismatchError = false;

    const registerData = {
      username: this.username,
      email: this.email,
      password: this.password,
      confirmPassword: this.confirmPassword,
    };

    this.authService.register(registerData).subscribe({
      next: (response) => {
        this.isLoading = false;
        this.successMessage = 'Đăng ký thành công!';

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
        this.username = '';
        this.email = '';
        this.password = '';
        this.confirmPassword = '';

        // Redirect to home sau 2 giây
        setTimeout(() => {
          window.location.href = '/';
        }, 2000);
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = this.getErrorMessage(error);
      },
    });
  }
}
