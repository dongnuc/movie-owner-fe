import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CateItemAdmin } from './cate-item-admin';

describe('CateItemAdmin', () => {
  let component: CateItemAdmin;
  let fixture: ComponentFixture<CateItemAdmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CateItemAdmin],
    }).compileComponents();

    fixture = TestBed.createComponent(CateItemAdmin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
