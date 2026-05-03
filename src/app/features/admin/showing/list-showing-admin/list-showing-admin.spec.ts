import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListShowingAdmin } from './list-showing-admin';

describe('ListShowingAdmin', () => {
  let component: ListShowingAdmin;
  let fixture: ComponentFixture<ListShowingAdmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListShowingAdmin],
    }).compileComponents();

    fixture = TestBed.createComponent(ListShowingAdmin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
