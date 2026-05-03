import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListMoviesAdmin } from './list-movies-admin';

describe('ListMoviesAdmin', () => {
  let component: ListMoviesAdmin;
  let fixture: ComponentFixture<ListMoviesAdmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListMoviesAdmin],
    }).compileComponents();

    fixture = TestBed.createComponent(ListMoviesAdmin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
