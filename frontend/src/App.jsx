import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FileText, Briefcase, Loader2, Sparkles, CheckCircle, XCircle, Copy, AlertTriangle, Zap, Layout, User, History, Trash2 } from 'lucide-react';
import FileUpload from './components/FileUpload';
import ScoreGauge from './components/ScoreGauge';
import KeywordList from './components/KeywordList';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://smart-ai-resume-matcher-backend.onrender.com';

function App() {
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/history`);
      setHistory(response.data);
    } catch (err) {
      console.error("Failed to fetch history:", err);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
  };

  const handleAnalyze = async () => {
    if (!file || !jobDescription) {
      setError("Please upload a resume and provide a job description.");
      return;
    }

    setLoading(true);
    setError(null);
    const formData = new FormData();
    formData.append('resume', file);
    formData.append('job_description', jobDescription);

    try {
      const response = await axios.post(`${API_BASE_URL}/analyze`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(response.data);
      fetchHistory(); // Refresh history
    } catch (err) {
      console.error(err);
      setError("Failed to analyze. Backend might be down or misconfigured.");
    } finally {
      setLoading(false);
    }
  };

  const deleteHistoryItem = async (id, e) => {
    e.stopPropagation();
    try {
      await axios.delete(`${API_BASE_URL}/history/${id}`);
      fetchHistory();
    } catch (err) {
      console.error("Failed to delete history item:", err);
    }
  };

  const loadFromHistory = (item) => {
    setResult(item.result);
    setJobDescription(item.job_description_snippet); // Rough approximation
    setShowHistory(false);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans selection:bg-indigo-500 selection:text-white pb-20">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold">LMatcher <span className="text-gray-400 font-light">| Ultimate</span></h1>
          </div>
          <button 
            onClick={() => setShowHistory(!showHistory)}
            className="flex items-center gap-2 bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded-lg transition-colors"
          >
            <History size={18} />
            History
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 relative">
        
        {/* History Overlay */}
        {showHistory && (
          <div className="absolute top-0 right-6 w-80 bg-gray-800 border border-gray-700 rounded-xl shadow-2xl z-40 max-h-[600px] overflow-y-auto p-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold flex items-center gap-2"><History size={18} className="text-indigo-400" /> Recent Analysis</h3>
              <button onClick={() => setShowHistory(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            {history.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-8">No history yet</p>
            ) : (
              <div className="space-y-3">
                {history.map((item) => (
                  <div 
                    key={item._id} 
                    onClick={() => loadFromHistory(item)}
                    className="p-3 bg-gray-900 rounded-lg border border-gray-700 hover:border-indigo-500 cursor-pointer transition-all group"
                  >
                    <div className="flex justify-between items-start">
                      <div className="text-xs font-bold text-indigo-400 truncate w-40">{item.filename}</div>
                      <button 
                        onClick={(e) => deleteHistoryItem(item._id, e)}
                        className="text-gray-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="text-[10px] text-gray-500 mt-1">{new Date(item.timestamp).toLocaleString()}</div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-gray-400">Score:</span>
                      <span className={`text-xs font-bold ${item.score > 70 ? 'text-green-400' : 'text-yellow-400'}`}>{item.score}%</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Left Column: Inputs */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><FileText className="text-indigo-400" /> Resume</h2>
            <FileUpload onFileSelect={setFile} selectedFile={file} />
          </div>

          <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><Briefcase className="text-purple-400" /> Job Description</h2>
            <textarea
              className="w-full h-40 p-4 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm text-gray-300"
              placeholder="Paste job description..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
            />
          </div>

          <button
            onClick={handleAnalyze}
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="animate-spin" /> : "Run Deep Analysis"}
          </button>

          {error && <div className="p-4 bg-red-900/50 text-red-200 rounded-xl border border-red-500/50 text-sm">{error}</div>}
        </div>

        {/* Right Column: Results */}
        <div className="lg:col-span-8">
          {!result ? (
            <div className="h-full flex flex-col items-center justify-center bg-gray-800/50 rounded-2xl border-2 border-dashed border-gray-700 min-h-[400px]">
              <Sparkles className="w-12 h-12 text-gray-600 mb-4" />
              <p className="text-gray-500">Ready to analyze</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-500">

              {/* Score */}
              <div className="col-span-1 md:col-span-2 bg-gray-800 p-6 rounded-xl border border-gray-700 flex flex-col items-center">
                <h3 className="text-gray-400 uppercase tracking-wider font-bold mb-4">Match Score</h3>
                <ScoreGauge score={result.score} />
              </div>

              {/* Structure */}
              <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                <h3 className="font-bold mb-4 flex items-center gap-2"><Layout className="text-green-400" /> Structure</h3>
                <div className="space-y-2">
                  {Object.entries(result.section_status || {}).map(([key, val]) => (
                    <div key={key} className="flex justify-between text-sm">
                      <span className="text-gray-400">{key}</span>
                      {val ? <CheckCircle size={16} className="text-green-500" /> : <XCircle size={16} className="text-red-500" />}
                    </div>
                  ))}
                </div>
              </div>

              {/* Essentials */}
              <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                <h3 className="font-bold mb-4 flex items-center gap-2"><User className="text-blue-400" /> Essentials</h3>
                <div className="space-y-2">
                  {Object.entries(result.contact_checks || {}).map(([key, val]) => (
                    <div key={key} className="flex justify-between text-sm">
                      <span className="text-gray-400">{key}</span>
                      <span className={val ? "text-green-400" : "text-red-400"}>{val ? "Found" : "Missing"}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Keywords */}
              <div className="col-span-1 md:col-span-2 bg-gray-800 p-6 rounded-xl border border-gray-700">
                <KeywordList title="Missing Keywords" keywords={result.missing_keywords} type="missing" />
                <KeywordList title="Matching Keywords" keywords={result.present_keywords} type="present" />
              </div>

              {/* Deep Insights */}
              <div className="col-span-1 md:col-span-2 bg-gray-800 p-6 rounded-xl border border-gray-700">
                <h3 className="font-bold mb-4 flex items-center gap-2"><Zap className="text-yellow-400" /> Deep Insights</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-gray-900 rounded-lg border border-gray-700">
                    <span className="text-xs text-gray-500 uppercase">Readability</span>
                    <div className="text-lg font-bold text-indigo-400">{result.readability || "Good"}</div>
                    <div className="text-[10px] text-gray-500">{result.word_count} words</div>
                  </div>
                  <div className="p-4 bg-gray-900 rounded-lg border border-gray-700">
                    <span className="text-xs text-gray-500 uppercase">Action Verbs</span>
                    <div className="text-lg font-bold text-green-400">{result.action_verbs?.length || 0}</div>
                    <div className="text-[10px] text-gray-500">Strong impact words</div>
                  </div>
                  <div className="p-4 bg-gray-900 rounded-lg border border-gray-700">
                    <span className="text-xs text-gray-500 uppercase">Quantifiable Metrics</span>
                    <div className="text-lg font-bold text-purple-400">{result.metrics_found?.length || 0}</div>
                    <div className="text-[10px] text-gray-500">Numbers & percentages</div>
                  </div>
                </div>
                {result.metrics_found?.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {result.metrics_found.map((m, i) => (
                      <span key={i} className="px-2 py-1 bg-purple-900/30 text-purple-300 text-[10px] rounded border border-purple-500/20">{m}</span>
                    ))}
                  </div>
                )}
              </div>

              {/* Suggestions */}
              <div className="col-span-1 md:col-span-2 bg-indigo-900/20 p-6 rounded-xl border border-indigo-500/30">
                <div className="flex justify-between mb-2">
                  <h3 className="font-bold text-indigo-300">Recommended Summary</h3>
                  <button onClick={() => copyToClipboard(result.recommended_summary)} title="Copy to clipboard"><Copy size={16} className="text-indigo-400" /></button>
                </div>
                <p className="text-sm text-indigo-200 font-mono">{result.recommended_summary}</p>
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
