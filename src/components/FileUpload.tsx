import React, { useCallback } from 'react';
import { Upload, FileText, X, Plus } from 'lucide-react';

interface FileUploadProps {
  onFileUpload: (file: File) => void;
  uploadedFiles: File[];
  onRemoveFile: (index: number) => void;
  isLoading: boolean;
}

const FileUpload: React.FC<FileUploadProps> = ({
  onFileUpload,
  uploadedFiles,
  onRemoveFile,
  isLoading
}) => {
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const files = Array.from(e.dataTransfer.files);
    const csvFiles = files.filter(file => file.type === 'text/csv' || file.name.endsWith('.csv'));
    
    console.log('Dropped files:', csvFiles.length);
    csvFiles.forEach(file => {
      console.log('Processing dropped file:', file.name);
      onFileUpload(file);
    });
  }, [onFileUpload]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const csvFiles = files.filter(file => file.type === 'text/csv' || file.name.endsWith('.csv'));
    
    console.log('Selected files:', csvFiles.length);
    csvFiles.forEach(file => {
      console.log('Processing file:', file.name);
      onFileUpload(file);
    });
    // Reset input
    e.target.value = '';
  }, [onFileUpload]);

  if (uploadedFiles.length > 0) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">
            Uploaded Files ({uploadedFiles.length})
          </h3>
          <button
            onClick={() => document.getElementById('file-input')?.click()}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            disabled={isLoading}
          >
            <Plus className="h-4 w-4" />
            <span>Add More</span>
          </button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {uploadedFiles.map((file, index) => (
            <div key={`${file.name}-${index}`} className="bg-white rounded-lg border-2 border-gray-200 p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  <FileText className="h-6 w-6 text-blue-600 flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900 truncate" title={file.name}>
                      {file.name}
                    </p>
                    <p className="text-sm text-gray-500">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onRemoveFile(index)}
                  className="p-1 hover:bg-gray-100 rounded transition-colors flex-shrink-0"
                  disabled={isLoading}
                >
                  <X className="h-4 w-4 text-gray-500" />
                </button>
              </div>
            </div>
          ))}
        </div>
        
        <input
          id="file-input"
          type="file"
          accept=".csv"
          multiple
          onChange={handleFileInput}
          className="hidden"
        />
      </div>
    );
    }

  return (
    <div
      className="bg-white rounded-lg border-2 border-dashed border-gray-300 p-8 text-center hover:border-blue-400 transition-colors cursor-pointer"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onClick={() => document.getElementById('file-input')?.click()}
    >
      <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-2">
        Upload CSV File
      </h3>
      <p className="text-gray-600 mb-4">
        Drag and drop your CSV file here, or click to browse
      </p>
      <input
        id="file-input"
        type="file"
        accept=".csv"
        multiple
        onChange={handleFileInput}
        className="hidden"
      />
      <div className="text-sm text-gray-500 space-y-1">
        <p>• Supports multiple CSV files with various column structures</p>
        <p>• Automatically maps columns like date, email, name, value</p>
        <p>• Generates comprehensive analytics and visualizations</p>
      </div>
    </div>
  );
};

export default FileUpload;