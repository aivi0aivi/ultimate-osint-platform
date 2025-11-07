
import React, { useState, useCallback } from 'react';
import { getSheetData } from '../services/googleSheetService';
import { SheetTarget, ProbeType } from '../types';

interface GoogleSheetImporterProps {
  onTargetsLoaded: (targets: SheetTarget[]) => void;
}

export const GoogleSheetImporter: React.FC<GoogleSheetImporterProps> = ({ onTargetsLoaded }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [sheetId, setSheetId] = useState('');
  const [range, setRange] = useState('Sheet1!A:B');
  const [credentials, setCredentials] = useState<any | null>(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result;
          if (typeof content === 'string') {
            setCredentials(JSON.parse(content));
            setError('');
          }
        } catch (err) {
          setError('Invalid JSON credentials file.');
          setCredentials(null);
        }
      };
      reader.readAsText(file);
    }
  };

  const handleLoadTargets = useCallback(async () => {
    if (!sheetId || !range || !credentials) {
      setError('Sheet ID, Range, and Credentials file are required.');
      return;
    }
    setError('');
    setIsLoading(true);
    onTargetsLoaded([]);

    try {
      const targets = await getSheetData(credentials, sheetId, range);
      onTargetsLoaded(targets);
      setIsOpen(false);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to fetch data from Google Sheets.');
    } finally {
      setIsLoading(false);
    }
  }, [sheetId, range, credentials, onTargetsLoaded]);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-cyan-400 neon-cyan-text cursor-pointer flex justify-between items-center" onClick={() => setIsOpen(!isOpen)}>
        GOOGLE SHEETS INTEGRATION
        <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform ${isOpen ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
        </svg>
      </h2>
      {isOpen && (
        <div className="space-y-4 p-4 border border-cyan-500/30 rounded-lg bg-black/20">
            <p className="text-xs text-yellow-400/80">
                <strong>Security Note:</strong> Your credentials are processed entirely in your browser and are not uploaded. 
                Ensure you share your Google Sheet with the service account email found in your credentials file.
            </p>
          <div>
            <label className="text-sm text-cyan-300 block mb-1">SHEET ID:</label>
            <input 
              type="text" 
              value={sheetId}
              onChange={(e) => setSheetId(e.target.value)}
              placeholder="Enter Google Spreadsheet ID..."
              className="w-full bg-gray-800/70 border border-cyan-500/50 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-pink-500 focus:border-pink-500 outline-none transition"
            />
          </div>
          <div>
            <label className="text-sm text-cyan-300 block mb-1">RANGE (e.g., Sheet1!A:B):</label>
            <input 
              type="text" 
              value={range}
              onChange={(e) => setRange(e.target.value)}
              placeholder="e.g., Sheet1!A:B"
              className="w-full bg-gray-800/70 border border-cyan-500/50 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-pink-500 focus:border-pink-500 outline-none transition"
            />
            <p className="text-xs text-gray-400 mt-1">Column A should be the target, Column B should be the probe type (Mobile, Email, etc.).</p>
          </div>
          <div>
            <label className="text-sm text-cyan-300 block mb-1">SERVICE ACCOUNT CREDENTIALS (.json):</label>
            <label htmlFor="file-upload" className="w-full cursor-pointer bg-gray-800/70 border border-cyan-500/50 rounded-md px-3 py-2 text-sm text-gray-300 hover:bg-cyan-500/10 transition flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" /></svg>
              {fileName || 'Upload credentials.json'}
            </label>
            <input id="file-upload" type="file" accept=".json" onChange={handleFileChange} className="hidden" />
          </div>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button 
            onClick={handleLoadTargets}
            disabled={isLoading || !credentials}
            className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-2 px-4 rounded-lg neon-cyan-box-lite transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 text-sm"
          >
            {isLoading ? (
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path></svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z" /></svg>
            )}
            <span>{isLoading ? 'LOADING...' : 'LOAD TARGETS'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
