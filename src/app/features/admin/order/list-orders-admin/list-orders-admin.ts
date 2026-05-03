import { Component, signal, computed, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// Define interface for Order
export interface Order {
  id: string;
  orderCode: string;
  customerName: string;
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdDate: string;
  lastModified: string;
}

// Mock data
const MOCK_ORDERS: Order[] = [
  {
    id: '1',
    orderCode: 'ORD-001',
    customerName: 'Nguyễn Văn A',
    totalAmount: 250000,
    status: 'completed',
    createdDate: '2026-04-15T10:30:00',
    lastModified: '2026-04-16T15:30:00',
  },
  {
    id: '2',
    orderCode: 'ORD-002',
    customerName: 'Trần Thị B',
    totalAmount: 500000,
    status: 'confirmed',
    createdDate: '2026-04-16T14:15:00',
    lastModified: '2026-04-16T14:20:00',
  },
  {
    id: '3',
    orderCode: 'ORD-003',
    customerName: 'Phạm Minh C',
    totalAmount: 350000,
    status: 'pending',
    createdDate: '2026-04-16T16:45:00',
    lastModified: '2026-04-16T16:45:00',
  },
  {
    id: '4',
    orderCode: 'ORD-004',
    customerName: 'Hồ Thọ D',
    totalAmount: 200000,
    status: 'cancelled',
    createdDate: '2026-04-14T09:00:00',
    lastModified: '2026-04-14T11:00:00',
  },
];

@Component({
  selector: 'app-list-orders-admin',
  imports: [CommonModule, FormsModule],
  templateUrl: './list-orders-admin.html',
  styleUrl: './list-orders-admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListOrdersAdmin {
  // State - seed with mock data
  allOrders = signal<Order[]>([...MOCK_ORDERS]);
  error = signal<string | null>(null);

  // Pagination
  currentPage = signal(1);
  pageSize = signal(10);

  // Filters
  searchQuery = signal('');
  statusFilter = signal<'all' | 'pending' | 'confirmed' | 'completed' | 'cancelled'>('all');

  // Computed properties
  filteredOrders = computed(() => {
    let result = [...this.allOrders()];

    if (this.searchQuery()) {
      const query = this.searchQuery().toLowerCase();
      result = result.filter(
        o => o.orderCode.toLowerCase().includes(query) || o.customerName.toLowerCase().includes(query)
      );
    }

    if (this.statusFilter() !== 'all') {
      result = result.filter(o => o.status === this.statusFilter());
    }

    return result;
  });

  totalCount = computed(() => this.filteredOrders().length);
  totalPages = computed(() => Math.ceil(this.totalCount() / this.pageSize()));
  hasNextPage = computed(() => this.currentPage() < this.totalPages());
  hasPrevious = computed(() => this.currentPage() > 1);
  displayedOrders = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    const end = start + this.pageSize();
    return this.filteredOrders().slice(start, end);
  });
  startIndex = computed(() => (this.currentPage() - 1) * this.pageSize() + 1);

  constructor() {
    effect(() => {
      this.currentPage.set(1);
    }, { allowSignalWrites: true });
  }

  /**
   * Handle search input
   */
  onSearch(value: string) {
    this.searchQuery.set(value);
    this.currentPage.set(1);
  }

  /**
   * Handle status filter
   */
  onStatusFilterChange(status: 'all' | 'pending' | 'confirmed' | 'completed' | 'cancelled') {
    this.statusFilter.set(status);
    this.currentPage.set(1);
  }

  /**
   * Change order status
   */
  changeStatus(order: Order, newStatus: string) {
    if (order.status !== newStatus) {
      // TODO: Call API
      order.status = newStatus as any;
    }
  }

  /**
   * View order details
   */
  viewDetails(order: Order) {
    // TODO: Navigate to detail page
  }

  /**
   * Format currency
   */
  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(amount);
  }

  /**
   * Format datetime
   */
  formatDateTime(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  /**
   * Get status badge color
   */
  getStatusClass(status: string): string {
    switch (status) {
      case 'completed':
        return 'status-completed';
      case 'confirmed':
        return 'status-confirmed';
      case 'pending':
        return 'status-pending';
      case 'cancelled':
        return 'status-cancelled';
      default:
        return '';
    }
  }

  /**
   * Get status label
   */
  getStatusLabel(status: string): string {
    switch (status) {
      case 'completed':
        return 'Hoàn Thành';
      case 'confirmed':
        return 'Xác Nhận';
      case 'pending':
        return 'Đã Thảo';
      case 'cancelled':
        return 'Huỷ Bỏ';
      default:
        return '';
    }
  }

  /**
   * Reset filters
   */
  resetFilters() {
    this.searchQuery.set('');
    this.statusFilter.set('all');
    this.currentPage.set(1);
  }

  /**
   * Pagination methods
   */
  nextPage() {
    if (this.hasNextPage()) {
      this.currentPage.update(p => p + 1);
    }
  }

  previousPage() {
    if (this.hasPrevious()) {
      this.currentPage.update(p => p - 1);
    }
  }

  goToPage(page: number) {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }
}
