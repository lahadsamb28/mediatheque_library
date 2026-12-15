import { Injectable, signal } from '@angular/core';
import Keycloak from 'keycloak-js';
import { environment } from '../environments/environment';

@Injectable({ providedIn: 'root' })
export class DemoKeycloakService {
  private keycloakClient?: Keycloak;
  readonly authenticated = signal(false);
  readonly email = signal<string | null>(null);

  private get client(): Keycloak {
    if (!this.keycloakClient) {
      this.keycloakClient = new Keycloak({
        url: environment.keycloak.url,
        realm: environment.keycloak.realm,
        clientId: environment.keycloak.clientId
      });
    }
    return this.keycloakClient;
  }

  async init(): Promise<boolean> {
    const client = this.client;
    client.onAuthSuccess = () => this.refreshState();
    client.onAuthRefreshSuccess = () => this.refreshState();
    client.onAuthLogout = () => this.refreshState();

    const authenticated = await client.init({
      onLoad: 'login-required',
      silentCheckSsoRedirectUri: `${window.location.origin}/assets/silent-check-sso.html`,
      checkLoginIframe: false,
      pkceMethod: 'S256'
    });
    this.refreshState();
    return authenticated;
  }

  login(): Promise<void> {
    return this.client.login({ redirectUri: window.location.href });
  }

  logout(): Promise<void> {
    return this.client.logout({ redirectUri: window.location.origin });
  }

  async freshAccessToken(): Promise<string | null> {
    if (!this.client.authenticated) return null;
    try {
      await this.client.updateToken(30);
      this.refreshState();
      return this.client.token ?? null;
    } catch (error) {
      this.client.clearToken();
      this.refreshState();
      throw error;
    }
  }

  private refreshState(): void {
    this.authenticated.set(!!this.client.authenticated);
    const email = this.client.tokenParsed?.['email'];
    this.email.set(typeof email === 'string' ? email : null);
  }
}
