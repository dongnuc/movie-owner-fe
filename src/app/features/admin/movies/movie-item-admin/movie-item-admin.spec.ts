import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MovieItemAdmin } from './movie-item-admin';

describe('MovieItemAdmin', () => {
  let component: MovieItemAdmin;
  let fixture: ComponentFixture<MovieItemAdmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MovieItemAdmin],
    }).compileComponents();

    fixture = TestBed.createComponent(MovieItemAdmin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
