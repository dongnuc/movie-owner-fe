import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListOrdersAdmin } from './list-orders-admin';

describe('ListOrdersAdmin', () => {
  let component: ListOrdersAdmin;
  let fixture: ComponentFixture<ListOrdersAdmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListOrdersAdmin],
    }).compileComponents();

    fixture = TestBed.createComponent(ListOrdersAdmin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
