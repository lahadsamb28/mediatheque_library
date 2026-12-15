# Minio File Picker demo

This host-style app imports `MinioFilePickerComponent` and `provideMinioFilePickerConfig` from the public `minio-file-picker` package. It calls the real Minio-Service endpoints through a development proxy and does not contain mocked file or module data.

## Run locally

From the workspace root:

```sh
npx ng build minio-file-picker
npx ng serve minio-picker-demo
```

Open the URL printed by Angular CLI, normally `http://localhost:4200`. The demo validates a service name, loads its modules, then passes the chosen service and module to the picker. Choose “Tous les modules” to omit `moduleName`. On confirmation the page displays the file name, resource ID, and module; cancellation leaves the previous confirmed file intact.

## Gateway and authentication

`src/environments/environment.ts` holds the configured `minioFilesBaseUrl` and Keycloak public client settings copied from the read-only notification front reference: Keycloak URL `https://refonte.seneau.sn`, realm `auth2-dev`, client ID `seneau-portal`. The session uses Keycloak `check-sso`, silent SSO, and PKCE S256. The gateway interceptor refreshes a near-expiry token with `updateToken(30)` and sends `Authorization: Bearer …` plus `X-User-email` only for requests under the configured gateway proxy prefix.

The reference front has no Minio gateway route. The demo's `proxy.conf.json` therefore uses the candidate gateway root selected for this test, `http://10.106.99.95:9095`, and rewrites `/minio-gateway` away before forwarding. The expected gateway route is `/api/v1/files`. Confirm that this host is the gateway and that it routes `/api/v1/files/**` to Minio-Service. If it does not, change the proxy target or route as appropriate.

The configured calls are:

- `GET /api/v1/files/library/modules?serviceName=...`
- `GET /api/v1/files/library?serviceName=...&page=...&size=...` with optional `q` and `moduleName`
- `GET /api/v1/files/preview/{resourceId}` as a Blob

For Keycloak's local login callback, the `seneau-portal` client must allow the demo origin `http://localhost:4200/*` as a valid redirect URI and `http://localhost:4200` as a web origin. The existing front configuration does not establish whether these local origins are already allowed.
