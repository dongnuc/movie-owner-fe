import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SeatTypeItemAdmin } from './seat-type-item-admin';

describe('SeatTypeItemAdmin', () => {
  let component: SeatTypeItemAdmin;
  let fixture: ComponentFixture<SeatTypeItemAdmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SeatTypeItemAdmin],
    }).compileComponents();

    fixture = TestBed.createComponent(SeatTypeItemAdmin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
