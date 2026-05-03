import { Component, computed, effect, input, output, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService, UserInfo } from '../services/auth.service';
import { TokenStorageService } from '../services/token-storage.service';

@Component({
  selector: 'app-nav-bar',
  templateUrl: './nav-bar.html',
  styleUrl: './nav-bar.css',
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavBar {
  private authService = inject(AuthService);
  private router = inject(Router);
  private tokenStorage = inject(TokenStorageService);

  userInfo = signal<UserInfo | null>(null);
  isDropdownOpen = signal(false);

  // Computed signal for user initials from name
  userInitials = computed(() => {
    const user = this.userInfo();
    if (!user || !user.name) return '?';
    return user.name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  });

  // Computed signal for first letter of user name (for avatar)
  userFirstLetter = computed(() => {
    const user = this.userInfo();
    if (!user || !user.name) return '?';
    return user.name[0].toUpperCase();
  });

  isLoggedIn = computed(() => this.userInfo() !== null);

  constructor() {
    this.loadUserInfo();
  }

  private loadUserInfo() {
    const token = this.tokenStorage.getAccessToken();

    // Nếu không có accessToken → User chưa login hoặc token đã hết hạn
    if (!token) {
      this.tokenStorage.clear();
      return;
    }

    // Kiểm tra token còn hiệu lực không
    if (this.authService.isTokenExpired(token)) {
      // Token đã hết hạn, clear và redirect
      this.tokenStorage.clear();
      return;
    }

    // Token còn có hiệu lực, load user info từ token
    const userInfo = this.authService.extractUserInfo(token);
    if (userInfo) {
      this.userInfo.set(userInfo);
    }

    // Setup automatic token refresh before expiration
    this.setupTokenRefreshTimer(token);
  }

  /**
   * Setup timer to refresh token 10 seconds before expiration
   */
  private setupTokenRefreshTimer(token: string) {
    const expiresAt = this.tokenStorage.getAccessTokenExpiresAt();
    if (!expiresAt) return;

    try {
      const expirationTime = new Date(expiresAt).getTime();
      const currentTime = new Date().getTime();
      // Refresh 10 seconds before expiration
      const timeUntilRefresh = expirationTime - currentTime - 10000;

      if (timeUntilRefresh > 0) {
        setTimeout(() => {
          console.log('[NavBar] Proactive token refresh triggered');
          this.authService.refreshToken().subscribe({
            next: (response) => {
              console.log('[NavBar] Token refreshed successfully');
              this.tokenStorage.saveAccessTokenData(response.accessToken, response.accessTokenExpiresAt);
              // Reschedule timer for new token
              this.setupTokenRefreshTimer(response.accessToken);
            },
            error: (error) => {
              console.error('[NavBar] Token refresh failed:', error);
              this.tokenStorage.clear();
              this.router.navigate(['/login']);
            }
          });
        }, timeUntilRefresh);
      }
    } catch (error) {
      console.error('[NavBar] Error setting up token refresh timer:', error);
    }
  }

  toggleDropdown() {
    this.isDropdownOpen.update(prev => !prev);
  }

  closeDropdown() {
    this.isDropdownOpen.set(false);
  }

  logout() {
    this.authService.logout().subscribe({
      next: () => {
        console.log('[NavBar] Logout successful');
        this.tokenStorage.clear();
        this.userInfo.set(null);
        this.isDropdownOpen.set(false);
        this.router.navigate(['/login']);
      },
      error: (error) => {
        console.error('[NavBar] Logout failed:', error);
        // Clear local data anyway to ensure user is logged out
        this.tokenStorage.clear();
        this.userInfo.set(null);
        this.isDropdownOpen.set(false);
        this.router.navigate(['/login']);
      }
    });
  }

  navigateToChangePassword() {
    this.closeDropdown();
    this.router.navigate(['/change-password']);
  }

  navigateToOrders() {
    this.closeDropdown();
    this.router.navigate(['/orders']);
  }

  navigateToProfile() {
    this.closeDropdown();
    this.router.navigate(['/profile']);
  }
}
