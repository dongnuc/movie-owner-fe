import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListTheaterAdmin } from './list-theater-admin';

describe('ListTheaterAdmin', () => {
  let component: ListTheaterAdmin;
  let fixture: ComponentFixture<ListTheaterAdmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListTheaterAdmin],
    }).compileComponents();

    fixture = TestBed.createComponent(ListTheaterAdmin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
