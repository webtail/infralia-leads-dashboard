export interface LeadData {
  id?: string;
  name?: string;
  email?: string;
  phone?: string;
  source?: string;
  status?: string;
  value?: number;
  date?: string;
  created_at?: string;
  timestamp?: string;
  fileName?: string;
  page?: string;
  country?: string;
}

export interface ChartDataPoint {
  date: string;
  count: number;
  value?: number;
}

export interface DashboardStats {
  totalLeads: number;
  totalValue: number;
  averageValue: number;
  conversionRate: number;
  totalFiles: number;
}

export interface UploadedFile {
  file: File;
  leads: LeadData[];
  uploadedAt: Date;
  columnMapping: Record<string, string>;
}