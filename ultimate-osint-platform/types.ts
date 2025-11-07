
export enum ProbeType {
  NONE = 'NONE',
  MOBILE = 'Mobile',
  AADHAAR = 'Aadhaar',
  EMAIL = 'Email',
  VEHICLE = 'Vehicle',
  TEST = 'Test',
}

export interface Stats {
  total: number;
  success: number;
  active: number;
  responseTime: number;
}

export interface SheetTarget {
  target: string;
  type: ProbeType;
}
