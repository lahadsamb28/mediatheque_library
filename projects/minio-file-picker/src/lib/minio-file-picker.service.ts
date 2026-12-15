import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Inject, Injectable, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import { map, Observable } from 'rxjs';

/** Configure baseUrl with the API prefix, for example https://host/api/v1/files. */
export interface MinioFilePickerConfig {
  baseUrl: string;
  pageSize?: number;
  searchDebounceMs?: number;
}

export const MINIO_FILE_PICKER_CONFIG = new InjectionToken<MinioFilePickerConfig>(
  'MINIO_FILE_PICKER_CONFIG',
  { providedIn: 'root', factory: () => ({ baseUrl: '/api/v1/files' }) }
);

export function provideMinioFilePickerConfig(config: MinioFilePickerConfig) {
  return makeEnvironmentProviders([{ provide: MINIO_FILE_PICKER_CONFIG, useValue: config }]);
}

/** Normalized file exposed by the library to the host application. */
export interface MinioLibraryFile {
  /** Stable identifier used by GET /preview/{resourceId}. */
  resourceId: string;
  /** Reference sent to the host when the user confirms the selection. */
  reference: string;
  name: string;
  format?: string;
  contentType?: string;
  /** Backend fileSize value, retained as received; its unit needs backend confirmation. */
  size?: number;
  createdAt?: string;
  moduleName?: string;
  /** Original backend fields are retained for host-specific display needs. */
  metadata: Readonly<Record<string, unknown>>;
}

export interface MinioLibraryPage {
  content: MinioLibraryFile[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface MinioFileSelection {
  reference: string;
  file: MinioLibraryFile;
}

/** Actual GET /library response envelope returned by Minio-Service. */
interface LibraryPageDto {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  results: LibraryFileDto[];
}

/** Actual file object returned inside `results`. */
interface LibraryFileDto {
  resourceId: number;
  fileName: string;
  contentType: string;
  fileSize: number;
  createdAt: string;
  module: string;
  fileUrl: string;
}

@Injectable({ providedIn: 'root' })
export class MinioFilePickerService {
  constructor(
    private readonly http: HttpClient,
    @Inject(MINIO_FILE_PICKER_CONFIG) readonly config: MinioFilePickerConfig
  ) {}

  listFiles(query: {
    serviceName: string;
    page: number;
    size: number;
    q?: string;
    moduleName?: string;
  }): Observable<MinioLibraryPage> {
    let params = new HttpParams()
      .set('serviceName', query.serviceName)
      .set('page', query.page)
      .set('size', query.size);
    if (query.q?.trim()) params = params.set('q', query.q.trim());
    if (query.moduleName?.trim()) params = params.set('moduleName', query.moduleName.trim());

    return this.http.get<LibraryPageDto>(`${this.baseUrl}/library`, { params }).pipe(
      map((response) => this.mapPage(response, query.page, query.size))
    );
  }

  listModules(serviceName: string): Observable<string[]> {
    const params = new HttpParams().set('serviceName', serviceName);
    return this.http.get<string[]>(`${this.baseUrl}/library/modules`, { params });
  }

  preview(resourceId: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/preview/${encodeURIComponent(resourceId)}`, {
      responseType: 'blob'
    });
  }

  download(resourceId: string): Observable<HttpResponse<Blob>> {
    return this.http.get(`${this.baseUrl}/download/${encodeURIComponent(resourceId)}`, {
      responseType: 'blob',
      observe: 'response'
    });
  }

  private get baseUrl(): string {
    return this.config.baseUrl.replace(/\/+$/, '');
  }

  private mapPage(dto: LibraryPageDto, requestedPage: number, requestedSize: number): MinioLibraryPage {
    if (!dto || !Array.isArray(dto.results)) {
      throw new Error('Réponse /library invalide : le tableau results est absent.');
    }
    const content = dto.results.map((entry) => this.mapFile(entry));
    return {
      content,
      page: dto.currentPage ?? requestedPage,
      size: requestedSize,
      totalElements: dto.totalItems ?? content.length,
      totalPages: dto.totalPages ?? (content.length ? requestedPage + 1 : 0)
    };
  }

  private mapFile(dto: LibraryFileDto): MinioLibraryFile {
    const resourceId = String(dto.resourceId);
    return {
      resourceId,
      reference: resourceId,
      name: dto.fileName,
      format: this.extension(dto.fileName)?.toUpperCase(),
      contentType: dto.contentType,
      size: dto.fileSize,
      createdAt: dto.createdAt,
      moduleName: dto.module,
      metadata: { ...dto }
    };
  }

  private extension(name: string): string | undefined {
    return name.includes('.') ? name.split('.').pop() : undefined;
  }
}
