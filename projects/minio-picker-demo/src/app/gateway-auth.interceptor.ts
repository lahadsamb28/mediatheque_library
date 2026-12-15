import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { DemoKeycloakService } from './demo-keycloak.service';
import { environment } from '../environments/environment';

/** Adds auth headers only to requests routed through this demo's gateway proxy. */
export const gatewayAuthInterceptor: HttpInterceptorFn = (request, next) => {
  const requestUrl = new URL(request.url, window.location.origin);
  const gatewayUrl = new URL(environment.gatewayBaseUrl, window.location.origin);
  const gatewayPath = gatewayUrl.pathname.replace(/\/$/, '');
  const isGatewayRequest = requestUrl.origin === gatewayUrl.origin &&
    (requestUrl.pathname === gatewayPath || requestUrl.pathname.startsWith(`${gatewayPath}/`));

  if (!isGatewayRequest) return next(request);

  const keycloak = inject(DemoKeycloakService);
  return from(keycloak.freshAccessToken()).pipe(
    switchMap((token) => {
      if (!token) return next(request);
      return next(request.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
          'X-User-email': keycloak.email() ?? ''
        }
      }));
    })
  );
};
