import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListCateAdmin } from './list-cate-admin';

describe('ListCateAdmin', () => {
  let component: ListCateAdmin;
  let fixture: ComponentFixture<ListCateAdmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListCateAdmin],
    }).compileComponents();

    fixture = TestBed.createComponent(ListCateAdmin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
