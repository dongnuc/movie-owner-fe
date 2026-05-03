import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TheaterItemAdmin } from './theater-item-admin';

describe('TheaterItemAdmin', () => {
  let component: TheaterItemAdmin;
  let fixture: ComponentFixture<TheaterItemAdmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TheaterItemAdmin],
    }).compileComponents();

    fixture = TestBed.createComponent(TheaterItemAdmin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
