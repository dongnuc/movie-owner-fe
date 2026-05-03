import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OrderItemAdmin } from './order-item-admin';

describe('OrderItemAdmin', () => {
  let component: OrderItemAdmin;
  let fixture: ComponentFixture<OrderItemAdmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrderItemAdmin],
    }).compileComponents();

    fixture = TestBed.createComponent(OrderItemAdmin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
