import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RoomWithSeats } from './room-with-seats';

describe('RoomWithSeats', () => {
  let component: RoomWithSeats;
  let fixture: ComponentFixture<RoomWithSeats>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoomWithSeats],
    }).compileComponents();

    fixture = TestBed.createComponent(RoomWithSeats);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
