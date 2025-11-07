
import * as jose from 'jose';
import { SheetTarget, ProbeType } from '../types';

interface ServiceAccountCredentials {
  type: string;
  project_id: string;
  private_key_id: string;
  private_key: string;
  client_email: string;
  client_id: string;
  auth_uri: string;
  token_uri: string;
  auth_provider_x509_cert_url: string;
  client_x509_cert_url: string;
}

// Generate a JWT and exchange it for a Google API access token
async function getAccessToken(credentials: ServiceAccountCredentials): Promise<string> {
  const scope = 'https://www.googleapis.com/auth/spreadsheets.readonly';
  const aud = 'https://oauth2.googleapis.com/token';

  const privateKey = await jose.importPKCS8(credentials.private_key, 'RS256');

  const jwt = await new jose.SignJWT({})
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(credentials.client_email)
    .setSubject(credentials.client_email)
    .setAudience(aud)
    .setIssuedAt()
    .setExpirationTime('1h')
    .setAdditionalClaims({ scope })
    .sign(privateKey);
  
  const response = await fetch(aud, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error_description || 'Failed to get access token');
  }
  return data.access_token;
}

// Map string from sheet to ProbeType enum
function stringToProbeType(typeStr: string): ProbeType {
    const key = Object.keys(ProbeType).find(k => ProbeType[k as keyof typeof ProbeType].toLowerCase() === typeStr?.toLowerCase());
    return key ? ProbeType[key as keyof typeof ProbeType] : ProbeType.NONE;
}

// Fetch and parse data from the Google Sheet
export async function getSheetData(
  credentials: ServiceAccountCredentials,
  spreadsheetId: string,
  range: string
): Promise<SheetTarget[]> {
  const accessToken = await getAccessToken(credentials);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || 'Failed to fetch sheet data.');
  }

  if (!data.values) {
    return [];
  }
  
  // Assuming Col A is target, Col B is type
  const targets: SheetTarget[] = data.values
    .map((row: string[]) => ({
        target: row[0],
        type: stringToProbeType(row[1])
    }))
    .filter((item: SheetTarget) => item.target && item.type !== ProbeType.NONE);

  return targets;
}
