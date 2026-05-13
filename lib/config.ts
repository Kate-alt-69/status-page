import { readFileSync } from 'fs';
import path from 'path';

export interface ServiceConfig {
  id: string;
  name: string;
  url: string;
  description: string;
  expectedStatus: number;
  group: string;
  timeout: number;
}

export interface SiteConfig {
  name: string;
  tagline: string;
  description: string;
  logo: string;
}

export interface AppConfig {
  site: SiteConfig;
  services: ServiceConfig[];
  refreshInterval: number;
  historyLength: number;
}

let _config: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (_config) return _config;
  const filePath = path.join(process.cwd(), 'config.json');
  const raw = readFileSync(filePath, 'utf-8');
  _config = JSON.parse(raw) as AppConfig;
  return _config;
}
