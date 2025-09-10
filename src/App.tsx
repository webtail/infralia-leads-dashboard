import React, { useState, useCallback } from 'react';
import { BarChart3, TrendingUp, Upload, FileText, Layers, ChevronRight, X, Globe, Link } from 'lucide-react';
import FileUpload from './components/FileUpload';
import StatsCards from './components/StatsCards';
import LeadsChart from './components/LeadsChart';
import UrlPieChart from './components/SourcePieChart';
import UtmSourcePieChart from './components/UtmSourcePieChart';
import FilenamePieChart from './components/FilenamePieChart';
import CountryChart from './components/FileSourceChart';
import { LeadData, ChartDataPoint, DashboardStats, UploadedFile } from './types';
import { parseCSV, processLeadsData, calculateStats, processUrlData, processCountryData, processSourceData, processFilenameData } from './utils/csvParser';

function App() {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [leads, setLeads] = useState<LeadData[]>([]);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalLeads: 0,
    totalValue: 0,
    averageValue: 0,
    conversionRate: 0,
    totalFiles: 0
  });
  const [urlData, setUrlData] = useState<any[]>([]);
  const [countryData, setCountryData] = useState<any[]>([]);
  const [utmSourceData, setUtmSourceData] = useState<any[]>([]);
  const [filenameData, setFilenameData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [dateFormat, setDateFormat] = useState<'day' | 'month'>('day');
  const [expandedPanel, setExpandedPanel] = useState<'country' | 'url' | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const handleFileUpload = useCallback(async (file: File) => {
    setIsLoading(true);
    try {
      const { leads: parsedLeads, columnMapping } = await parseCSV(file);
      
      const newUploadedFile: UploadedFile = {
        file,
        leads: parsedLeads,
        uploadedAt: new Date(),
        columnMapping
      };
      
      // Check if file already exists (prevent duplicates)
      const existingFileIndex = uploadedFiles.findIndex(uf => 
        uf.file.name === file.name && 
        uf.file.size === file.size && 
        uf.file.lastModified === file.lastModified
      );
      let updatedFiles: UploadedFile[];
      
      if (existingFileIndex >= 0) {
        // Replace existing file
        updatedFiles = [...uploadedFiles];
        updatedFiles[existingFileIndex] = newUploadedFile;
        console.log('Replaced existing file:', file.name);
      } else {
        // Add new file
        updatedFiles = [...uploadedFiles, newUploadedFile];
        console.log('Added new file:', file.name, 'Total files:', updatedFiles.length);
      }
      
      setUploadedFiles(updatedFiles);
      
      // Combine leads from all files
      const allLeads = updatedFiles.flatMap(uf => uf.leads);
      console.log('Total leads from all files:', allLeads.length);
      setLeads(allLeads);
      
      const processedData = processLeadsData(allLeads, dateFormat);
      setChartData(processedData);
      
      const calculatedStats = calculateStats(allLeads, updatedFiles.length);
      setStats(calculatedStats);
      
      const urls = processUrlData(allLeads);
      setUrlData(urls);
      
      const countries = processCountryData(allLeads);
      setCountryData(countries);
      
      const utmSources = processSourceData(allLeads);
      setUtmSourceData(utmSources);
      
      const filenames = processFilenameData(allLeads);
      setFilenameData(filenames);
    } catch (error) {
      console.error('Error parsing CSV:', error);
      alert('Error parsing CSV file. Please check the format and try again.');
    }
    setIsLoading(false);
  }, [uploadedFiles, dateFormat]);

  const handleRemoveFile = useCallback((index: number) => {
    const updatedFiles = uploadedFiles.filter((_, i) => i !== index);
    setUploadedFiles(updatedFiles);
    
    if (updatedFiles.length === 0) {
      setLeads([]);
      setChartData([]);
      setStats({ totalLeads: 0, totalValue: 0, averageValue: 0, conversionRate: 0, totalFiles: 0 });
      setUrlData([]);
      setCountryData([]);
      setUtmSourceData([]);
      setFilenameData([]);
    } else {
      // Recalculate with remaining files
      const allLeads = updatedFiles.flatMap(uf => uf.leads);
      setLeads(allLeads);
      
      const processedData = processLeadsData(allLeads, dateFormat);
      setChartData(processedData);
      
      const calculatedStats = calculateStats(allLeads, updatedFiles.length);
      setStats(calculatedStats);
      
      const urls = processUrlData(allLeads);
      setUrlData(urls);
      
      const countries = processCountryData(allLeads);
      setCountryData(countries);
      
      const utmSources = processSourceData(allLeads);
      setUtmSourceData(utmSources);
      
      const filenames = processFilenameData(allLeads);
      setFilenameData(filenames);
    }
  }, [uploadedFiles, dateFormat]);

  // Update chart data when date format changes
  const handleDateFormatChange = useCallback((newFormat: 'day' | 'month') => {
    setDateFormat(newFormat);
    if (leads.length > 0) {
      const processedData = processLeadsData(leads, newFormat);
      setChartData(processedData);
    }
  }, [leads]);

  // Filter leads based on search term
  const filteredLeads = leads.filter(lead => {
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    return (
      (lead.name?.toLowerCase().includes(searchLower)) ||
      (lead.email?.toLowerCase().includes(searchLower)) ||
      (lead.phone?.toLowerCase().includes(searchLower)) ||
      (lead.source?.toLowerCase().includes(searchLower)) ||
      (lead.status?.toLowerCase().includes(searchLower)) ||
      (lead.page?.toLowerCase().includes(searchLower)) ||
      (lead.country?.toLowerCase().includes(searchLower)) ||
      (lead.fileName?.toLowerCase().includes(searchLower)) ||
      (lead.date && new Date(lead.date).toLocaleDateString().toLowerCase().includes(searchLower)) ||
      (lead.value && lead.value.toString().includes(searchTerm))
    );
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <Layers className="h-8 w-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">
                CSV Lead Analytics Dashboard
              </h1>
            </div>
            {uploadedFiles.length > 0 && (
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">Date Format:</span>
                  <select
                    value={dateFormat}
                    onChange={(e) => handleDateFormatChange(e.target.value as 'day' | 'month')}
                    className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="day">By Day</option>
                    <option value="month">By Month</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {uploadedFiles.length === 0 ? (
          <div className="text-center">
            <div className="max-w-md mx-auto">
              <FileUpload
                onFileUpload={handleFileUpload}
                uploadedFiles={uploadedFiles.map(uf => uf.file)}
                onRemoveFile={handleRemoveFile}
                isLoading={isLoading}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* File Upload Component */}
            <FileUpload
              onFileUpload={handleFileUpload}
              uploadedFiles={uploadedFiles.map(uf => uf.file)}
              onRemoveFile={handleRemoveFile}
              isLoading={isLoading}
            />

            {/* Stats Cards */}
            <StatsCards stats={stats} />

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="lg:col-span-2 lg:col-start-1 lg:col-end-3">
                <LeadsChart
                  data={chartData}
                  chartType="bar"
                  title="Leads Over Time"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {utmSourceData.length > 0 && (
                <div>
                  <UtmSourcePieChart data={utmSourceData} />
                </div>
              )}
              {filenameData.length > 0 && (
                <div>
                  <FilenamePieChart data={filenameData} />
                </div>
              )}
            </div>

            {/* Data Table Preview */}
            {(countryData.length > 0 || urlData.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Top 10 Countries Table */}
                {countryData.length > 0 && (
                  <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Globe className="h-5 w-5 text-blue-600" />
                        <h3 className="text-lg font-semibold text-gray-900">
                          Top 10 Countries
                        </h3>
                      </div>
                      {countryData.length > 10 && (
                        <button
                          onClick={() => setExpandedPanel('country')}
                          className="flex items-center space-x-1 text-blue-600 hover:text-blue-800 text-sm font-medium"
                        >
                          <span>View All ({countryData.length})</span>
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Rank
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Country
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Leads
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Percentage
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {countryData.slice(0, 10).map((country, index) => {
                            const percentage = ((country.count / leads.length) * 100).toFixed(1);
                            return (
                              <tr key={country.country} className="hover:bg-gray-50">
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                  #{index + 1}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                  <span className="inline-flex px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                                    {country.country}
                                  </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                  {country.count.toLocaleString()}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                  <div className="flex items-center">
                                    <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                                      <div 
                                        className="bg-blue-600 h-2 rounded-full" 
                                        style={{ width: `${percentage}%` }}
                                      ></div>
                                    </div>
                                    <span>{percentage}%</span>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Top 10 URLs Table */}
                {urlData.length > 0 && (
                  <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Link className="h-5 w-5 text-emerald-600" />
                        <h3 className="text-lg font-semibold text-gray-900">
                          Top 10 URLs
                        </h3>
                      </div>
                      {urlData.length > 10 && (
                        <button
                          onClick={() => setExpandedPanel('url')}
                          className="flex items-center space-x-1 text-emerald-600 hover:text-emerald-800 text-sm font-medium"
                        >
                          <span>View All ({urlData.length})</span>
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Rank
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              URL
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Leads
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Percentage
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {urlData.slice(0, 10).map((url, index) => {
                            const percentage = ((url.count / leads.length) * 100).toFixed(1);
                            return (
                              <tr key={url.url} className="hover:bg-gray-50">
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                  #{index + 1}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                  <span 
                                    className="inline-flex px-2 py-1 text-xs font-medium bg-emerald-100 text-emerald-800 rounded-full cursor-help"
                                    title={url.fullUrl}
                                  >
                                    {url.url}
                                  </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                  {url.count.toLocaleString()}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                  <div className="flex items-center">
                                    <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                                      <div 
                                        className="bg-emerald-600 h-2 rounded-full" 
                                        style={{ width: `${percentage}%` }}
                                      ></div>
                                    </div>
                                    <span>{percentage}%</span>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {leads.length > 0 && (
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Recent Leads Preview
                    </h3>
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        placeholder="Search leads..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-64"
                      />
                      {searchTerm && (
                        <button
                          onClick={() => setSearchTerm('')}
                          className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                          title="Clear search"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  {searchTerm && (
                    <p className="text-sm text-gray-600">
                      Showing {filteredLeads.length} of {leads.length} leads
                    </p>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Date
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Email
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Source
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Value
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Page
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Country
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          File
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {filteredLeads.slice(0, 10).map((lead, index) => (
                        <tr key={lead.id || index} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {lead.date ? new Date(lead.date).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {lead.email || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            <span className="inline-flex px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                              {lead.source || 'Unknown'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            <span className="inline-flex px-2 py-1 text-xs font-medium bg-emerald-100 text-emerald-800 rounded-full">
                              {lead.status || 'New'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            €{(lead.value || 0).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            <span className="truncate max-w-32" title={lead.page}>
                              {lead.page || 'N/A'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            <span className="inline-flex px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full">
                              {lead.country || 'N/A'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            <div className="flex items-center space-x-1">
                              <FileText className="h-3 w-3" />
                              <span className="truncate max-w-20" title={lead.fileName}>
                                {lead.fileName?.replace('.csv', '') || 'Unknown'}
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredLeads.length > 10 && (
                  <div className="px-6 py-3 bg-gray-50 text-center">
                    <p className="text-sm text-gray-600">
                      Showing first 10 of {filteredLeads.length} {searchTerm ? 'filtered' : ''} leads from {uploadedFiles.length} files
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Slide-in Panels */}
        {expandedPanel && (
          <div className="fixed inset-0 z-50 overflow-hidden">
            <div className="absolute inset-0 bg-black bg-opacity-50" onClick={() => setExpandedPanel(null)}></div>
            <div className="absolute right-0 top-0 h-full w-full max-w-2xl bg-white shadow-xl transform transition-transform duration-300 ease-in-out">
              <div className="flex flex-col h-full">
                <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
                  <div className="flex items-center space-x-2">
                    {expandedPanel === 'country' ? (
                      <>
                        <Globe className="h-5 w-5 text-blue-600" />
                        <h2 className="text-xl font-semibold text-gray-900">
                          All Countries ({countryData.length})
                        </h2>
                      </>
                    ) : (
                      <>
                        <Link className="h-5 w-5 text-emerald-600" />
                        <h2 className="text-xl font-semibold text-gray-900">
                          All URLs ({urlData.length})
                        </h2>
                      </>
                    )}
                  </div>
                  <button
                    onClick={() => setExpandedPanel(null)}
                    className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
                  >
                    <X className="h-5 w-5 text-gray-500" />
                  </button>
                </div>
                
                <div className="flex-1 overflow-y-auto">
                  <div className="p-6">
                    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50 sticky top-0">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Rank
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              {expandedPanel === 'country' ? 'Country' : 'URL'}
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Leads
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Percentage
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {(expandedPanel === 'country' ? countryData : urlData).map((item, index) => {
                            const count = expandedPanel === 'country' ? item.count : item.count;
                            const name = expandedPanel === 'country' ? item.country : item.url;
                            const fullName = expandedPanel === 'country' ? item.country : item.fullUrl;
                            const percentage = ((count / leads.length) * 100).toFixed(1);
                            const colorClass = expandedPanel === 'country' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800';
                            const barColor = expandedPanel === 'country' ? 'bg-blue-600' : 'bg-emerald-600';
                            
                            return (
                              <tr key={name} className="hover:bg-gray-50">
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                  #{index + 1}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                  <span 
                                    className={`inline-flex px-2 py-1 text-xs font-medium rounded-full cursor-help ${colorClass}`}
                                    title={fullName}
                                  >
                                    {name}
                                  </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                  {count.toLocaleString()}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                  <div className="flex items-center">
                                    <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                                      <div 
                                        className={`h-2 rounded-full ${barColor}`}
                                        style={{ width: `${percentage}%` }}
                                      ></div>
                                    </div>
                                    <span>{percentage}%</span>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;