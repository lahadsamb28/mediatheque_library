import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MinioFilePickerComponent } from './minio-file-picker.component';

describe('MinioFilePickerComponent', () => {
  let component: MinioFilePickerComponent;
  let fixture: ComponentFixture<MinioFilePickerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MinioFilePickerComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MinioFilePickerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
