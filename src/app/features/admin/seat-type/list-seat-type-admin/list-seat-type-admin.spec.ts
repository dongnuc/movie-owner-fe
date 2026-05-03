import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListSeatTypeAdmin } from './list-seat-type-admin';

describe('ListSeatTypeAdmin', () => {
  let component: ListSeatTypeAdmin;
  let fixture: ComponentFixture<ListSeatTypeAdmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListSeatTypeAdmin],
    }).compileComponents();

    fixture = TestBed.createComponent(ListSeatTypeAdmin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
