import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { APP_INITIALIZER, ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideMinioFilePickerConfig } from 'minio-file-picker';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { DemoKeycloakService } from './demo-keycloak.service';
import { gatewayAuthInterceptor } from './gateway-auth.interceptor';
import { environment } from '../environments/environment';

export function initializeKeycloak(keycloak: DemoKeycloakService) {
  return () => keycloak.init();
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withInterceptors([gatewayAuthInterceptor])),
    provideMinioFilePickerConfig({
      baseUrl: environment.minioFilesBaseUrl,
      pageSize: 10,
      searchDebounceMs: 250
    }),
    {
      provide: APP_INITIALIZER,
      useFactory: initializeKeycloak,
      multi: true,
      deps: [DemoKeycloakService]
    }
  ]
};
