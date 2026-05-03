import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ShowingItemAdmin } from './showing-item-admin';

describe('ShowingItemAdmin', () => {
  let component: ShowingItemAdmin;
  let fixture: ComponentFixture<ShowingItemAdmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShowingItemAdmin],
    }).compileComponents();

    fixture = TestBed.createComponent(ShowingItemAdmin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
