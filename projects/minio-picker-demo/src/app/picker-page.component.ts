import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MinioFilePickerComponent, MinioFileSelection, MinioLibraryFile } from 'minio-file-picker';
import { catchError, map, of, Subject, switchMap, takeUntil } from 'rxjs';
import { environment } from '../environments/environment';
import { DemoKeycloakService } from './demo-keycloak.service';

type ModulesResult =
  | { serviceName: string; modules: string[]; error: false }
  | { serviceName: string; modules: []; error: true };

@Component({
  selector: 'app-picker-page',
  standalone: true,
  imports: [CommonModule, FormsModule, MinioFilePickerComponent],
  templateUrl: './picker-page.component.html',
  styleUrl: './picker-page.component.scss'
})
export class PickerPageComponent implements OnDestroy {
  serviceNameInput = 'portail-com';
  serviceName = '';
  modules: string[] = [];
  moduleName = '';
  pickerOpen = false;
  selectedFile?: MinioLibraryFile;
  modulesLoading = false;
  modulesError = false;

  private readonly moduleRequests = new Subject<string>();
  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly http: HttpClient,
    readonly auth: DemoKeycloakService
  ) {
    this.moduleRequests.pipe(
      switchMap((serviceName) => this.http.get<string[]>(`${environment.minioFilesBaseUrl}/library/modules`, {
        params: { serviceName }
      }).pipe(
        map((modules): ModulesResult => ({ serviceName, modules, error: false })),
        catchError(() => of<ModulesResult>({ serviceName, modules: [], error: true }))
      )),
      takeUntil(this.destroy$)
    ).subscribe((result) => {
      if (result.serviceName !== this.serviceName) return;
      this.modulesLoading = false;
      this.modulesError = result.error;
      this.modules = result.modules;
      if (!result.error && this.moduleName && !this.modules.includes(this.moduleName)) {
        this.moduleName = '';
      }
    });
  }

  validateServiceName(): void {
    const serviceName = this.serviceNameInput.trim();
    if (!serviceName || !this.auth.authenticated()) return;

    this.serviceName = serviceName;
    this.moduleName = '';
    this.modules = [];
    this.modulesError = false;
    this.modulesLoading = true;
    this.moduleRequests.next(serviceName);
  }

  retryModules(): void { if (this.serviceName) this.validateCurrentService(); }

  onFileSelected(selection: MinioFileSelection): void {
    this.selectedFile = selection.file;
    this.pickerOpen = false;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.moduleRequests.complete();
  }

  private validateCurrentService(): void {
    this.serviceNameInput = this.serviceName;
    this.modules = [];
    this.moduleName = '';
    this.modulesError = false;
    this.modulesLoading = true;
    this.moduleRequests.next(this.serviceName);
  }
}
