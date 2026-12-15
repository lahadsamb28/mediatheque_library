export const environment = {
  production: false,
  /** Local Angular proxy prefix. See proxy.conf.json for its gateway target. */
  gatewayBaseUrl: '/minio-gateway',
  /** Gateway route exposed for Minio-Service's files API. */
  minioFilesBaseUrl: '/minio-gateway/api/v1/files',
  keycloak: {
    url: 'https://refonte.seneau.sn',
    realm: 'auth2-dev',
    clientId: 'seneau-portal'
  }
};
