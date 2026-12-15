import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  MINIO_FILE_PICKER_CONFIG, MinioFilePickerConfig, MinioFilePickerService
} from './minio-file-picker.service';

describe('MinioFilePickerService', () => {
  let service: MinioFilePickerService;
  let httpTesting: HttpTestingController;
  const config: MinioFilePickerConfig = {
    baseUrl: 'https://minio.example/api/v1/files',
    pageSize: 20
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MINIO_FILE_PICKER_CONFIG, useValue: config }
      ]
    });
    service = TestBed.inject(MinioFilePickerService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('maps the real Minio-Service library response and keeps the file reference', () => {
    service.listFiles({
      serviceName: 'labeau-service',
      page: 0,
      size: 20,
      q: 'reglement',
      moduleName: 'communiques'
    }).subscribe((page) => {
      expect(page).toEqual({
        content: [{
          resourceId: '35',
          reference: '35',
          name: 'mise-a-jour-du-reglement-interieur.pdf',
          format: 'PDF',
          contentType: 'application/pdf',
          size: 1859,
          createdAt: '2026-12-09',
          moduleName: 'communiques',
          metadata: {
            resourceId: 35,
            fileName: 'mise-a-jour-du-reglement-interieur.pdf',
            contentType: 'application/pdf',
            fileSize: 1859,
            createdAt: '2026-12-09',
            module: 'communiques',
            fileUrl: 'http://10.106.99.95:9095/api/v1/files/preview/35'
          }
        }],
        page: 0,
        size: 20,
        totalElements: 1,
        totalPages: 1
      });
      expect(page.content[0].resourceId).toBe('35');
      expect(page.content[0].reference).toBe('35');
    });

    const request = httpTesting.expectOne((req) => req.url === 'https://minio.example/api/v1/files/library');
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('serviceName')).toBe('labeau-service');
    expect(request.request.params.get('page')).toBe('0');
    expect(request.request.params.get('size')).toBe('20');
    expect(request.request.params.get('q')).toBe('reglement');
    expect(request.request.params.get('moduleName')).toBe('communiques');
    request.flush({
      totalItems: 1,
      totalPages: 1,
      currentPage: 0,
      results: [{
        resourceId: 35,
        fileName: 'mise-a-jour-du-reglement-interieur.pdf',
        contentType: 'application/pdf',
        fileSize: 1859,
        createdAt: '2026-12-09',
        module: 'communiques',
        fileUrl: 'http://10.106.99.95:9095/api/v1/files/preview/35'
      }]
    });
  });

  it('accepts a valid empty page', () => {
    let mappedCount = -1;
    service.listFiles({ serviceName: 'labeau-service', page: 0, size: 20 })
      .subscribe((page) => {
        mappedCount = page.content.length;
        expect(page).toEqual({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 });
      });

    const request = httpTesting.expectOne((req) => req.url.endsWith('/library'));
    request.flush({ totalItems: 0, totalPages: 0, currentPage: 0, results: [] });
    expect(mappedCount).toBe(0);
  });

  it('requests preview for resource ID 35 through the configured base URL', () => {
    let receivedBlob: Blob | undefined;
    service.preview('35').subscribe((blob) => receivedBlob = blob);

    const request = httpTesting.expectOne('https://minio.example/api/v1/files/preview/35');
    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');
    const preview = new Blob(['pdf'], { type: 'application/pdf' });
    request.flush(preview);
    expect(receivedBlob).toBe(preview);
  });
});
