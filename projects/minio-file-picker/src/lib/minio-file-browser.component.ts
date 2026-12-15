import { CommonModule, DatePipe } from '@angular/common';
import {
  Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { catchError, map, of, Subject, switchMap, takeUntil, timer } from 'rxjs';
import {
  MinioFilePickerService, MinioFileSelection, MinioLibraryFile, MinioLibraryPage
} from './minio-file-picker.service';

interface ListRequest { page: number; search: string; immediate?: boolean; }
type ModulesResult = { serviceName: string; modules: string[]; error: boolean };

/** Reusable file browser with search, module filtering, pagination and preview. */
@Component({
  selector: 'lib-minio-file-browser',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './minio-file-browser.component.html',
  styleUrls: ['./minio-file-browser.component.scss']
})
export class MinioFileBrowserComponent implements OnInit, OnChanges, OnDestroy {
  @Input({ required: true }) serviceName!: string;
  @Input() applicationLabel = '';
  @Input() moduleName?: string;
  @Input() showModuleFilter = true;
  @Input() loadModules = true;
  @Input() mode: 'embedded' | 'modal' = 'embedded';
  @Output() readonly moduleNameChange = new EventEmitter<string>();
  @Output() readonly fileSelected = new EventEmitter<MinioFileSelection>();
  @Output() readonly selectionChange = new EventEmitter<MinioFileSelection | null>();

  pageData?: MinioLibraryPage;
  selected?: MinioLibraryFile;
  searchTerm = '';
  selectedModuleName = '';
  modules: string[] = [];
  modulesLoading = false;
  modulesError = false;
  loading = false;
  error = false;
  previewLoading = false;
  previewError = false;
  previewUrl?: string;
  safePreviewUrl?: SafeResourceUrl;
  mobilePreview = false;

  private readonly requests = new Subject<ListRequest>();
  private readonly moduleRequests = new Subject<string>();
  private readonly previewRequests = new Subject<MinioLibraryFile | undefined>();
  private readonly stop$ = new Subject<void>();
  private initialized = false;

  constructor(private readonly api: MinioFilePickerService, private readonly sanitizer: DomSanitizer) {
    this.requests.pipe(
      switchMap((request) => timer(request.immediate ? 0 : this.api.config.searchDebounceMs ?? 250).pipe(
        switchMap(() => {
          this.loading = true;
          this.error = false;
          return this.api.listFiles({
            serviceName: this.serviceName,
            page: request.page,
            size: this.api.config.pageSize ?? 10,
            q: request.search,
            moduleName: this.selectedModuleName
          }).pipe(
            map((result) => ({ result })),
            catchError(() => of({ failure: true as const }))
          );
        })
      )),
      takeUntil(this.stop$)
    ).subscribe((outcome) => {
      this.loading = false;
      if ('failure' in outcome) {
        this.error = true;
        this.pageData = undefined;
      } else {
        this.pageData = outcome.result;
        if (!outcome.result.content.some((file) => file.resourceId === this.selected?.resourceId)) {
          this.setSelected(undefined);
        }
      }
    });

    this.moduleRequests.pipe(
      switchMap((serviceName) => this.api.listModules(serviceName).pipe(
        map((modules): ModulesResult => ({ serviceName, modules, error: false })),
        catchError(() => of<ModulesResult>({ serviceName, modules: [], error: true }))
      )),
      takeUntil(this.stop$)
    ).subscribe((result) => {
      if (result.serviceName !== this.serviceName) return;
      this.modulesLoading = false;
      this.modulesError = result.error;
      this.modules = result.modules;
      if (!result.error && this.selectedModuleName && !this.modules.includes(this.selectedModuleName)) {
        this.selectedModuleName = '';
        this.moduleNameChange.emit('');
        this.loadPage(0, true);
      }
    });

    this.previewRequests.pipe(
      switchMap((file) => {
        if (!file || (!this.isImage(file) && !this.isPdf(file))) return of({ unavailable: true as const });
        this.previewLoading = true;
        this.previewError = false;
        return this.api.preview(file.resourceId).pipe(
          map((blob) => ({ blob })),
          catchError(() => of({ unavailable: true as const, failed: true as const }))
        );
      }),
      takeUntil(this.stop$)
    ).subscribe((outcome) => {
      this.previewLoading = false;
      if ('blob' in outcome) {
        this.previewUrl = URL.createObjectURL(outcome.blob);
        this.safePreviewUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.previewUrl);
      } else {
        this.previewUrl = undefined;
        this.safePreviewUrl = undefined;
        this.previewError = 'failed' in outcome;
      }
    });
  }

  ngOnInit(): void {
    this.initialized = true;
    this.selectedModuleName = this.moduleName?.trim() ?? '';
    this.reloadModules();
    this.loadPage(0, true);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.initialized) return;
    if (changes['serviceName']) {
      this.searchTerm = '';
      this.selectedModuleName = this.moduleName?.trim() ?? '';
      this.setSelected(undefined);
      this.reloadModules();
      this.loadPage(0, true);
    } else if (changes['moduleName']) {
      this.selectedModuleName = this.moduleName?.trim() ?? '';
      this.loadPage(0, true);
    }
  }

  onSearch(event: Event): void {
    this.searchTerm = (event.target as HTMLInputElement).value;
    this.loadPage(0, false);
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.loadPage(0, true);
  }

  onModuleChange(moduleName: string): void {
    this.selectedModuleName = moduleName;
    this.moduleNameChange.emit(this.selectedModuleName);
    this.loadPage(0, true);
  }

  changePage(page: number): void {
    if (page < 0 || (this.pageData && page >= this.pageData.totalPages)) return;
    this.loadPage(page, true);
  }

  retry(): void { this.loadPage(0, true); }
  retryModules(): void { this.reloadModules(); }
  retryPreview(): void {
    if (!this.selected) return;
    this.revokePreview();
    this.previewRequests.next(this.selected);
  }

  useSelectedFile(): void {
    if (!this.selected) return;
    this.fileSelected.emit({ reference: this.selected.reference, file: this.selected });
  }

  select(file: MinioLibraryFile): void {
    this.mobilePreview = true;
    this.setSelected(file);
    const selection = { reference: file.reference, file };
    this.fileSelected.emit(selection);
    this.selectionChange.emit(selection);
  }

  showMobilePreview(file: MinioLibraryFile): void {
    this.select(file);
    this.mobilePreview = true;
  }

  hideMobilePreview(): void { this.mobilePreview = false; }

  trackFile(_index: number, file: MinioLibraryFile): string { return file.resourceId; }
  isPdf(file: MinioLibraryFile): boolean { return file.contentType === 'application/pdf' || file.format?.toLowerCase() === 'pdf'; }
  isImage(file: MinioLibraryFile): boolean { return !!file.contentType?.startsWith('image/') || /^(jpg|jpeg|png|gif|webp|bmp|svg)$/i.test(file.format ?? ''); }
  iconFor(file: MinioLibraryFile): string { return this.isPdf(file) ? 'PDF' : this.isImage(file) ? 'IMG' : (file.format || 'FILE').slice(0, 4).toUpperCase(); }

  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} o`;
    const units = ['Ko', 'Mo', 'Go', 'To'];
    let value = bytes / 1024, unit = 0;
    while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit++; }
    return `${value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} ${units[unit]}`;
  }

  ngOnDestroy(): void {
    this.stop$.next();
    this.stop$.complete();
    this.revokePreview();
  }

  private loadPage(page: number, immediate: boolean): void {
    this.requests.next({ page, search: this.searchTerm, immediate });
  }

  private reloadModules(): void {
    if (!this.loadModules || !this.serviceName?.trim()) return;
    this.modules = [];
    this.modulesLoading = true;
    this.modulesError = false;
    this.moduleRequests.next(this.serviceName.trim());
  }

  private setSelected(file?: MinioLibraryFile): void {
    if (this.selected?.resourceId === file?.resourceId) return;
    const hadSelection = !!this.selected;
    this.revokePreview();
    this.selected = file;
    this.previewLoading = false;
    this.previewError = false;
    this.previewRequests.next(file);
    if (!file && hadSelection) this.selectionChange.emit(null);
  }

  private revokePreview(): void {
    if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
    this.previewUrl = undefined;
    this.safePreviewUrl = undefined;
  }
}
