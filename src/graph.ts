import axios from 'axios';
import { ClientSecretCredential } from '@azure/identity';
import type { Config } from './config';

interface GraphCredential {
  keyId: string;
  displayName: string | null;
  endDateTime: string | null;
}

interface GraphApp {
  id: string;
  appId: string;
  displayName: string;
  passwordCredentials: GraphCredential[];
  keyCredentials: GraphCredential[];
}

export interface AppCredential {
  keyId: string;
  displayName: string | null;
  endDateTime: string | null;
  type: 'secret' | 'certificate';
}

export interface AppRegistration {
  id: string;
  appId: string;
  displayName: string;
  credentials: AppCredential[];
  owners: string[];
}

async function getAccessToken(config: Config): Promise<string> {
  const credential = new ClientSecretCredential(
    config.azure.tenantId,
    config.azure.clientId,
    config.azure.clientSecret
  );
  const tokenResponse = await credential.getToken('https://graph.microsoft.com/.default');
  return tokenResponse.token;
}

async function getAppOwners(
  appId: string,
  headers: Record<string, string>
): Promise<string[]> {
  try {
    const ownerResponse: { data: { value: { displayName?: string; mail?: string }[] } } =
      await axios.get(
        `https://graph.microsoft.com/v1.0/applications/${appId}/owners?$select=displayName,mail`,
        { headers }
      );
    return ownerResponse.data.value.map(
      (owner) => owner.displayName || owner.mail || 'Ukjent'
    );
  } catch {
    return [];
  }
}

export async function getAppRegistrations(config: Config): Promise<AppRegistration[]> {
  const accessToken = await getAccessToken(config);
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  const apps: AppRegistration[] = [];
  let url: string | undefined =
    'https://graph.microsoft.com/v1.0/applications' +
    '?$select=id,displayName,appId,passwordCredentials,keyCredentials' +
    '&$top=999';

  while (url) {
    const response: { data: { value: GraphApp[]; '@odata.nextLink'?: string } } =
      await axios.get(url, { headers });
    const data = response.data;

    for (const app of data.value) {
      if (config.excludeAppIds.includes(app.appId)) {
        console.log(`Skipping excluded app: ${app.displayName}`);
        continue;
      }

      const credentials: AppCredential[] = [
        ...app.passwordCredentials.map((c: GraphCredential) => ({
          keyId: c.keyId,
          displayName: c.displayName,
          endDateTime: c.endDateTime,
          type: 'secret' as const,
        })),
        ...app.keyCredentials.map((c: GraphCredential) => ({
          keyId: c.keyId,
          displayName: c.displayName,
          endDateTime: c.endDateTime,
          type: 'certificate' as const,
        })),
      ].filter((c) => c.endDateTime);

      if (credentials.length === 0) continue;

      const owners = await getAppOwners(app.id, headers);

      apps.push({
        id: app.id,
        appId: app.appId,
        displayName: app.displayName,
        credentials,
        owners,
      });
    }

    url = data['@odata.nextLink'];
  }

  return apps;
}
