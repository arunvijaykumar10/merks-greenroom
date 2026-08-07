import type { RadarAddress, RadarAutocompleteAddress } from 'src/pages/common/types';

import { CONFIG } from 'src/global-config';

const ALLOWED_STATES = new Set(['NY', 'CT', 'PA', 'NJ']);
const ALLOWED_STATE_NAMES = new Set(['New York', 'Connecticut', 'Pennsylvania', 'New Jersey']);

interface RadarGeometry {
  type: 'Point';
  coordinates: [number, number];
}
interface RadarApiAddress {
  addressLabel?: string;
  number?: string;
  street?: string;
  city?: string;
  state?: string;
  stateCode?: string;
  postalCode?: string;
  county?: string;
  countryCode?: string;
  formattedAddress?: string;
  layer?: string;
  latitude?: number;
  longitude?: number;
  geometry?: RadarGeometry;
  distance?: number;
  confidence?: string;
  country?: string;
  countryFlag?: string;
}

interface RadarApiResponse {
  meta: {
    code: number;
  };
  addresses: RadarApiAddress[];
}

const makeRequest = async (endpoint: string, params: Record<string, string>) => {
  const url = new URL(endpoint, CONFIG.radar.baseUrl);
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.append(key, value);
  });

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: CONFIG.radar.apiKey,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Radar API error: ${response.status}`);
  }

  return response.json() as Promise<RadarApiResponse>;
};

export const autocomplete = async (query: string): Promise<RadarAutocompleteAddress[]> => {
  if (!query || query.length < 3) return [];

  const response = await makeRequest('/v1/search/autocomplete', {
    query,
    country: 'US',
  });

  return response.addresses
    .filter((addr) => {
      const state = addr.state || addr.stateCode || '';
      return ALLOWED_STATES.has(state) || ALLOWED_STATE_NAMES.has(state);
    })
    .map((addr) => ({
      matched_address: addr.formattedAddress || '',
    }))
    .slice(0, 10);
};

export const geocode = async (query: string): Promise<RadarAddress[]> => {
  const response = await makeRequest('/v1/geocode/forward', {
    query,
    country: 'US',
  });

  return response.addresses
    .filter((addr) => {
      const state = addr.state || addr.stateCode || '';
      return ALLOWED_STATES.has(state) || ALLOWED_STATE_NAMES.has(state);
    })
    .map((addr) => ({
      address_line_1: addr.addressLabel || addr.formattedAddress || '',
      address_line_2: '',
      city: addr.city || '',
      state: addr.stateCode || addr.state || '',
      zip_code: addr.postalCode || '',
      country: addr.country || 'US',
    }))
    .slice(0, 1);
};

export const RadarService = {
  autocomplete,
  geocode,
};
