import Papa from 'papaparse';
import { format, parseISO, isValid } from 'date-fns';
import { LeadData, ChartDataPoint, DashboardStats, UploadedFile } from '../types';

// Common column name variations for smart mapping
const COLUMN_MAPPINGS = {
  name: ['name', 'full_name', 'fullname', 'customer_name', 'client_name', 'contact_name', 'lead_name', 'naam', 'klant'],
  email: ['email', 'email_address', 'e_mail', 'mail', 'contact_email', 'customer_email', 'e-mail'],
  phone: ['phone', 'telephone', 'tel', 'mobile', 'cell', 'contact_number', 'phone_number', 'telefoon'],
  date: ['date', 'created_at', 'timestamp', 'created_date', 'lead_date', 'datum', 'created', 'date_created'],
  value: ['value', 'deal_value', 'amount', 'price', 'cost', 'revenue', 'waarde', 'bedrag'],
  source: ['source', 'lead_source', 'channel', 'campaign', 'medium', 'bron', 'kanaal'],
  status: ['status', 'lead_status', 'stage', 'state', 'phase', 'situatie'],
  page: ['page', 'landing_page', 'url', 'webpage', 'pagina', 'landingspagina'],
  country: ['country', 'nation', 'land', 'nationality', 'region', 'location']
};

const findBestMatch = (headers: string[], targetField: string): string | null => {
  const variations = COLUMN_MAPPINGS[targetField as keyof typeof COLUMN_MAPPINGS] || [];
  
  // First try exact matches (case insensitive)
  for (const variation of variations) {
    const match = headers.find(header => 
      header.toLowerCase().trim() === variation.toLowerCase()
    );
    if (match) return match;
  }
  
  // Then try partial matches
  for (const variation of variations) {
    const match = headers.find(header => 
      header.toLowerCase().includes(variation.toLowerCase()) ||
      variation.toLowerCase().includes(header.toLowerCase())
    );
    if (match) return match;
  }
  
  return null;
};

export const parseCSV = (file: File): Promise<{ leads: LeadData[], columnMapping: Record<string, string> }> => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const data = results.data as any[];
          const headers = Object.keys(data[0] || {});
          
          // Create smart column mapping
          const columnMapping: Record<string, string> = {};
          Object.keys(COLUMN_MAPPINGS).forEach(field => {
            const match = findBestMatch(headers, field);
            if (match) {
              columnMapping[field] = match;
            }
          });
          
          const leads: LeadData[] = data.map((row, index) => ({
            id: row.id || `lead-${index}`,
            name: row[columnMapping.name] || '',
            email: row[columnMapping.email] || '',
            phone: row[columnMapping.phone] || '',
            source: row[columnMapping.source] || 'Unknown',
            status: row[columnMapping.status] || 'New',
            value: parseFloat(row[columnMapping.value] || '0') || 0,
            date: row[columnMapping.date] || new Date().toISOString(),
            fileName: file.name,
            page: row[columnMapping.page] || '',
            country: row[columnMapping.country] || ''
          }));
          
          resolve({ leads, columnMapping });
        } catch (error) {
          reject(error);
        }
      },
      error: (error) => {
        reject(error);
      }
    });
  });
};

export const processLeadsData = (leads: LeadData[], dateFormat: 'day' | 'month' = 'day'): ChartDataPoint[] => {
  const dateMap = new Map<string, { count: number; value: number }>();

  leads.forEach(lead => {
    let dateKey: string;
    
    try {
      // Try to parse the date in various formats
      let date: Date;
      
      if (lead.date) {
        // Try parsing as ISO date first
        date = parseISO(lead.date);
        
        // If that fails, try creating a new Date
        if (!isValid(date)) {
          date = new Date(lead.date);
        }
        
        // If still invalid, use current date
        if (!isValid(date)) {
          date = new Date();
        }
      } else {
        date = new Date();
      }
      
      dateKey = dateFormat === 'month' ? format(date, 'yyyy-MM') : format(date, 'yyyy-MM-dd');
    } catch {
      const fallbackDate = new Date();
      dateKey = dateFormat === 'month' ? format(fallbackDate, 'yyyy-MM') : format(fallbackDate, 'yyyy-MM-dd');
    }

    const existing = dateMap.get(dateKey) || { count: 0, value: 0 };
    dateMap.set(dateKey, {
      count: existing.count + 1,
      value: existing.value + (lead.value || 0)
    });
  });

  return Array.from(dateMap.entries())
    .map(([date, data]) => ({
      date: dateFormat === 'month' 
        ? format(parseISO(date + '-01'), 'MMM yyyy')
        : format(parseISO(date), 'MMM dd'),
      count: data.count,
      value: data.value
    }))
    .sort((a, b) => {
      // Sort by actual date values, not display strings
      const dateA = dateFormat === 'month' 
        ? parseISO(Array.from(dateMap.keys()).find(key => 
            format(parseISO(key + '-01'), 'MMM yyyy') === a.date
          ) + '-01')
        : parseISO(Array.from(dateMap.keys()).find(key => 
            format(parseISO(key), 'MMM dd') === a.date
          ));
      const dateB = dateFormat === 'month'
        ? parseISO(Array.from(dateMap.keys()).find(key => 
            format(parseISO(key + '-01'), 'MMM yyyy') === b.date
          ) + '-01')
        : parseISO(Array.from(dateMap.keys()).find(key => 
            format(parseISO(key), 'MMM dd') === b.date
          ));
      return dateA.getTime() - dateB.getTime();
    });
};

export const calculateStats = (leads: LeadData[], totalFiles: number): DashboardStats => {
  const totalLeads = leads.length;
  const totalValue = leads.reduce((sum, lead) => sum + (lead.value || 0), 0);
  const averageValue = totalLeads > 0 ? totalValue / totalLeads : 0;
  
  // Calculate conversion rate (assuming 'Converted' or 'Won' status means converted)
  const convertedLeads = leads.filter(lead => 
    lead.status?.toLowerCase().includes('converted') || 
    lead.status?.toLowerCase().includes('won') ||
    lead.status?.toLowerCase().includes('closed')
  ).length;
  
  const conversionRate = totalLeads > 0 ? (convertedLeads / totalLeads) * 100 : 0;

  return {
    totalLeads,
    totalValue,
    averageValue,
    conversionRate,
    totalFiles
};
};

export const processSourceData = (leads: LeadData[]) => {
  const sourceMap = new Map<string, number>();
  
  leads.forEach(lead => {
    let source = 'Unknown';
    
    // First, check if there's an explicit source field that's not a URL
    if (lead.source && lead.source !== 'Unknown' && lead.source.trim() !== '') {
      // If source doesn't look like a URL, use it directly
      if (!lead.source.includes('http://') && !lead.source.includes('https://') && !lead.source.includes('www.') && !lead.source.includes('.com') && !lead.source.includes('.nl')) {
        source = lead.source.trim();
      } else {
        // If source is a URL, try to extract utm_source from it
        try {
          const url = new URL(lead.source.startsWith('http') ? lead.source : `https://${lead.source}`);
          const utmSource = url.searchParams.get('utm_source');
          if (utmSource) {
            source = utmSource.trim();
          }
        } catch (error) {
          // If URL parsing fails, check for utm_source in the string
          const utmMatch = lead.source.match(/[?&]utm_source=([^&]+)/i);
          if (utmMatch) {
            source = decodeURIComponent(utmMatch[1]).trim();
          }
        }
      }
    }
    
    // If still no source found, try to extract UTM source from page URL
    if (source === 'Unknown' && lead.page) {
      try {
        const url = new URL(lead.page.startsWith('http') ? lead.page : `https://${lead.page}`);
        const utmSource = url.searchParams.get('utm_source');
        if (utmSource) {
          source = utmSource.trim();
        }
      } catch (error) {
        // If URL parsing fails, check for utm_source in the URL string
        const utmMatch = lead.page.match(/[?&]utm_source=([^&]+)/i);
        if (utmMatch) {
          source = decodeURIComponent(utmMatch[1]).trim();
        }
      }
    }
    
    // Capitalize first letter for better display, but only if we found a real source
    if (source !== 'Unknown' && source.length > 0) {
      source = source.charAt(0).toUpperCase() + source.slice(1);
    }
    
    sourceMap.set(source, (sourceMap.get(source) || 0) + 1);
  });

  const colors = [
    '#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', 
    '#EF4444', '#06B6D4', '#84CC16', '#F97316'
  ];

  return Array.from(sourceMap.entries())
    .map(([name, value], index) => ({
      name,
      value,
      color: colors[index % colors.length]
    }))
    .sort((a, b) => b.value - a.value);
};

export const processCountryData = (leads: LeadData[]) => {
  const countryMap = new Map<string, number>();
  
  leads.forEach(lead => {
    const country = lead.country || 'Unknown';
    countryMap.set(country, (countryMap.get(country) || 0) + 1);
  });

  const colors = [
    '#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', 
    '#EF4444', '#06B6D4', '#84CC16', '#F97316'
  ];

  return Array.from(countryMap.entries())
    .map(([country, count], index) => ({
      country,
      count,
      color: colors[index % colors.length]
    }))
    .sort((a, b) => b.count - a.count);
};

export const processFilenameData = (leads: LeadData[]) => {
  const filenameMap = new Map<string, number>();
  
  leads.forEach(lead => {
    const filename = lead.fileName || 'Unknown';
    filenameMap.set(filename, (filenameMap.get(filename) || 0) + 1);
  });

  const colors = [
    '#8B5CF6', '#F59E0B', '#EF4444', '#06B6D4', 
    '#84CC16', '#F97316', '#3B82F6', '#10B981'
  ];

  return Array.from(filenameMap.entries())
    .map(([name, value], index) => ({
      name: name.replace('.csv', ''), // Remove .csv extension for cleaner display
      value,
      color: colors[index % colors.length]
    }))
    .sort((a, b) => b.value - a.value);
};
export const processUrlData = (leads: LeadData[]) => {
  const urlMap = new Map<string, number>();
  
  console.log('=== URL Data Processing Debug ===');
  console.log('Sample leads for URL processing:');
  leads.slice(0, 5).forEach((lead, index) => {
    console.log(`Lead ${index + 1}:`, {
      page: lead.page,
      source: lead.source,
      fileName: lead.fileName
    });
  });
  
  leads.forEach(lead => {
    let url = lead.page || 'Unknown';
    let displayUrl = url;
    console.log('Processing URL:', { original: lead.page, processed: url });
    
    // Clean and normalize URLs
    if (url !== 'Unknown') {
      try {
        // Parse the URL to extract meaningful parts
        const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`);
        const domain = urlObj.hostname.replace(/^www\./, '');
        const path = urlObj.pathname;
        
        // Create a meaningful display URL
        if (path && path !== '/' && path.length > 1) {
          // Keep the full path but limit length for display
          const pathParts = path.split('/').filter(part => part.length > 0);
          if (pathParts.length > 0) {
            // Take first 2-3 path segments for meaningful grouping
            const significantPath = '/' + pathParts.slice(0, 2).join('/');
            displayUrl = domain + significantPath;
            if (pathParts.length > 2) {
              displayUrl += '/...';
            }
          } else {
            displayUrl = domain;
          }
        } else {
          displayUrl = domain;
        }
      } catch (error) {
        // If URL parsing fails, clean it manually
        displayUrl = url.replace(/^https?:\/\//, '').replace(/^www\./, '');
      }
    }
    
    urlMap.set(displayUrl, (urlMap.get(displayUrl) || 0) + 1);
  });

  const colors = [
    '#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', 
    '#EF4444', '#06B6D4', '#84CC16', '#F97316'
  ];

  return Array.from(urlMap.entries())
    .map(([displayUrl, count], index) => ({
      url: displayUrl,
      fullUrl: leads.find(lead => lead.page && 
        lead.page.includes(displayUrl.replace('/...', '').replace('infralia.com', ''))
      )?.page || displayUrl,
      count,
      color: colors[index % colors.length]
    }))
    .sort((a, b) => b.count - a.count);
};