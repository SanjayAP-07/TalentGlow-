import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { FileText, Upload, AlertCircle, CheckCircle, Brain, LayoutGrid, Check, Sparkles } from 'lucide-react';

const ResumeAnalyzer = () => {
  const { token, API_URL } = useAuth();
  
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      if (selected.type !== 'application/pdf') {
        setError('Only PDF resumes are supported.');
        setFile(null);
        return;
      }
      setError('');
      setFile(selected);
      setReport(null);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF file first.');
      return;
    }
    
    setUploading(true);
    setError('');
    setSuccess('');
    setReport(null);

    const formData = new FormData();
    formData.append('resume', file);

    try {
      const res = await fetch(`${API_URL}/upload-resume`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.message || 'Upload failed.');
      }

      setSuccess('Resume analyzed successfully!');
      setReport(result.feedback);

    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to analyze resume. Make sure PDF contains copyable text.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          AI Resume Analyzer (ATS)
        </h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">
          Upload your PDF resume to evaluate formatting, compatibility, and missing tech skills.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Column */}
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-md">
            <h3 className="text-base font-bold text-slate-850 dark:text-white mb-4">Upload PDF</h3>
            
            <form onSubmit={handleUpload} className="space-y-4">
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-violet-400 dark:hover:border-violet-500 rounded-2xl p-6 text-center cursor-pointer transition relative bg-slate-50/20 dark:bg-slate-900/10">
                <input 
                  type="file" 
                  accept=".pdf"
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer" 
                />
                <div className="flex flex-col items-center justify-center">
                  <Upload className="h-10 w-10 text-slate-400 mb-2" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {file ? file.name : 'Choose PDF File'}
                  </p>
                  <p className="text-xs text-slate-450 mt-1">
                    Max size: 5MB. Must be copyable text.
                  </p>
                </div>
              </div>

              {error && (
                <div className="p-3 bg-rose-50 text-rose-600 text-xs rounded-xl border border-rose-100 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="p-3 bg-emerald-50 text-emerald-600 text-xs rounded-xl border border-emerald-100 flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{success}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={uploading || !file}
                className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-violet-500 transition disabled:opacity-50"
              >
                {uploading ? (
                  <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  'Analyze Resume'
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Feedback Report Column */}
        <div className="lg:col-span-2 space-y-6">
          {!report && !uploading && (
            <div className="h-80 flex flex-col justify-center items-center border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl text-center p-6 bg-white dark:bg-slate-900/10">
              <FileText className="h-12 w-12 text-slate-300 dark:text-slate-700 mb-2" />
              <h3 className="font-bold text-slate-650 dark:text-slate-300">Ready for Analysis</h3>
              <p className="text-sm text-slate-450 max-w-sm mt-1">
                Select your resume and click Analyze. We will test it against modern ATS screening criteria.
              </p>
            </div>
          )}

          {uploading && (
            <div className="h-80 flex flex-col justify-center items-center border border-slate-200 dark:border-slate-800 rounded-3xl text-center p-6 bg-white dark:bg-slate-900/10">
              <div className="h-10 w-10 border-4 border-violet-600 border-t-transparent rounded-full animate-spin mb-4" />
              <h3 className="font-bold text-slate-650 dark:text-slate-350">Scanning & Parsing Resume Content...</h3>
              <p className="text-sm text-slate-450 mt-1 max-w-xs">
                Gemini is checking formatting structure, technology matches, and syntax completeness.
              </p>
            </div>
          )}

          {report && (
            <div className="space-y-6">
              {/* ATS gauge */}
              <div className="glass-panel p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-md flex items-center justify-between gap-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">ATS Match Rating</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-450 mt-1">
                    How well your resume coordinates with standard hiring software criteria.
                  </p>
                </div>
                <div className="relative h-24 w-24 flex items-center justify-center bg-violet-50 dark:bg-violet-900/20 rounded-full border border-violet-100 dark:border-violet-900/40">
                  <span className="text-3xl font-extrabold text-violet-600 dark:text-violet-400">{report.ats_score}%</span>
                </div>
              </div>

              {/* Grid feedback: Missing skills and recommendations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Missing skills */}
                <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-md">
                  <h4 className="font-bold text-sm text-slate-450 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4 text-rose-500" />
                    <span>Missing Critical Skills</span>
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {report.missing_skills?.map((skill, idx) => (
                      <span key={idx} className="px-2.5 py-1 text-xs font-semibold bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-450 rounded-lg border border-rose-100 dark:border-rose-900/30">
                        {skill}
                      </span>
                    ))}
                    {(!report.missing_skills || report.missing_skills.length === 0) && (
                      <span className="text-slate-450 text-xs">No missing skills detected! Great job.</span>
                    )}
                  </div>
                </div>

                {/* Recommended technologies */}
                <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-md">
                  <h4 className="font-bold text-sm text-slate-450 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Brain className="h-4 w-4 text-violet-600 dark:text-violet-450" />
                    <span>Recommended Tools</span>
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {report.recommended_technologies?.map((tech, idx) => (
                      <span key={idx} className="px-2.5 py-1 text-xs font-semibold bg-violet-50 dark:bg-violet-950/20 text-violet-600 dark:text-violet-400 rounded-lg border border-violet-100 dark:border-violet-900/30">
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Formatting Feedback */}
              <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-md">
                <h4 className="font-bold text-sm text-slate-450 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <LayoutGrid className="h-4 w-4 text-amber-500" />
                  <span>Formatting & Structure Review</span>
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-305 leading-relaxed bg-slate-50 dark:bg-slate-900/20 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                  {report.formatting_feedback}
                </p>
              </div>

              {/* Suggested improvements */}
              <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-md">
                <h4 className="font-bold text-sm text-slate-450 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-emerald-500" />
                  <span>Actionable Improvements</span>
                </h4>
                <ul className="space-y-2.5">
                  {report.suggested_improvements?.map((imp, idx) => (
                    <li key={idx} className="flex gap-2 text-xs sm:text-sm text-slate-650 dark:text-slate-300">
                      <Check className="h-4.5 w-4.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{imp}</span>
                    </li>
                  ))}
                </ul>
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResumeAnalyzer;
