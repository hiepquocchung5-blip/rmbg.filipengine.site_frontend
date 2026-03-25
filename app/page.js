"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { UploadCloud, Download, Image as ImageIcon, Sparkles, RefreshCw, Layers, User, LogOut, Lock } from 'lucide-react';

// ==========================================
// CONFIGURATION
// ==========================================
// Leave DOMAIN blank to use localhost Django backend. 
// For production, change to "https://api.yourdomain.com"
const DOMAIN = "https://rmbg.filipengine.site"; 
const API_URL = DOMAIN ? `${DOMAIN}/api` : "http://localhost:8000/api";

// --- Components ---

// Ad Slot Component: Renders Adsterra scripts securely from Django
const AdBannerSlot = ({ codes, locationName }) => {
  if (!codes || codes.length === 0) {
    // Show a placeholder outline when running locally/testing without ads
    return (
      <div className="w-full bg-slate-100 border border-slate-200 border-dashed text-slate-400 py-6 text-center text-sm rounded-lg my-4">
        [ {locationName} Ad Space ]
      </div>
    );
  }

  // Inject Adsterra code safely
  return (
    <div className="w-full flex justify-center my-4 overflow-hidden min-h-[90px]">
      {codes.map((code, index) => (
        <div key={index} dangerouslySetInnerHTML={{ __html: code }} />
      ))}
    </div>
  );
};

export default function Home() {
  // --- State ---
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [ads, setAds] = useState({ header: [], footer: [] });

  // Tool State
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  // --- Initialization ---
  useEffect(() => {
    // Fetch active Ads from Django Backend on load
    const fetchAds = async () => {
      try {
        const response = await fetch(`${API_URL}/ads/`);
        if (response.ok) {
          const data = await response.json();
          setAds(data);
        }
      } catch (err) {
        console.log("Django Ad server offline or running locally.");
      }
    };
    fetchAds();
  }, []);

  // --- Auth Handlers ---
  const handleLogin = (e) => {
    e.preventDefault();
    // In production, send credentials to Django's Token/JWT endpoint here
    setIsAuthenticated(true);
    setShowLogin(false);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    resetState();
  };

  // --- File Handlers ---
  const handleDragOver = useCallback((e) => { 
    e.preventDefault(); 
    e.stopPropagation(); 
  }, []);
  
  const handleDrop = useCallback((e) => {
    e.preventDefault(); 
    e.stopPropagation();
    validateAndSetFile(e.dataTransfer.files[0]);
  }, []);
  
  const handleFileChange = (e) => validateAndSetFile(e.target.files[0]);

  const validateAndSetFile = (selectedFile) => {
    if (!isAuthenticated) {
      setShowLogin(true);
      return;
    }
    if (selectedFile && selectedFile.type === 'image/png') {
      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
      setResult(null);
      setError(null);
    } else {
      setError('Please upload a valid .png image.');
    }
  };

  const processImage = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      // Call Django Backend (Uses 1 CPU Core + Alpha Matting)
      const response = await fetch(`${API_URL}/process-image/`, {
        method: 'POST',
        body: formData,
        // headers: { 'Authorization': `Bearer ${token}` } // Add token here in prod
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to process image. Check Django backend connection.');
      }

      const data = await response.json();
      setResult({ pngBase64: data.png_base64, svgContent: data.svg_content });

    } catch (err) {
      setError(err.message);
    }
    setIsProcessing(false);
  };

  const downloadFile = (content, filename, type) => {
    const link = document.createElement('a');
    if (type === 'png') {
      link.href = content;
    } else {
      const blob = new Blob([content], { type: 'image/svg+xml' });
      link.href = URL.createObjectURL(blob);
    }
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetState = () => {
    setFile(null); 
    setPreviewUrl(null); 
    setResult(null); 
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col selection:bg-indigo-100">
      
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-2 text-indigo-600 font-bold text-xl tracking-tight">
          <Sparkles className="w-6 h-6" />
          <span>VectorAI Pro</span>
        </div>
        <div>
          {isAuthenticated ? (
            <button onClick={handleLogout} className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          ) : (
            <button onClick={() => setShowLogin(true)} className="flex items-center gap-2 bg-indigo-50 text-indigo-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-100 transition-colors">
              <User className="w-4 h-4" /> Login
            </button>
          )}
        </div>
      </nav>

      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-8 flex flex-col">
        
        {/* HEADER AD SLOT */}
        <AdBannerSlot codes={ads.header} locationName="Header Banner" />

        {/* Login Modal Overlay */}
        {showLogin && !isAuthenticated && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8 relative animate-in fade-in zoom-in duration-200">
              <button onClick={() => setShowLogin(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors">✕</button>
              <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mb-6 mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-center mb-2">Welcome Back</h2>
              <p className="text-slate-500 text-center text-sm mb-6">Sign in to access premium background removal and vectorization.</p>
              
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                  <input type="email" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all" placeholder="you@company.com" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                  <input type="password" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all" placeholder="••••••••" />
                </div>
                <button type="submit" className="w-full bg-indigo-600 text-white font-medium py-2.5 rounded-lg hover:bg-indigo-700 transition-colors mt-2">
                  Sign In
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Header Text */}
        <div className="text-center mb-8 mt-4">
          <h1 className="text-4xl font-extrabold text-slate-900 mb-4 tracking-tight">
            Perfect Background Removal
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Upload a <span className="font-semibold text-slate-800">.png</span>. Our engine uses Alpha Matting for flawless edge cuts, and generates clean, scalable SVGs instantly.
          </p>
        </div>

        {/* Application UI */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden mb-8">
          
          {!previewUrl && (
            <div 
              className="p-16 flex flex-col items-center justify-center border-2 border-dashed border-slate-300 m-6 rounded-2xl hover:border-indigo-400 hover:bg-indigo-50/50 transition-colors cursor-pointer group"
              onClick={() => isAuthenticated ? fileInputRef.current?.click() : setShowLogin(true)}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
            >
              <div className="bg-indigo-100 p-4 rounded-full mb-4 group-hover:scale-110 transition-transform">
                <UploadCloud className="w-8 h-8 text-indigo-600" />
              </div>
              <h3 className="text-lg font-semibold mb-1">Click or drag your PNG here</h3>
              <p className="text-slate-500 text-sm mb-4">Requires Login to use 1 CPU Core processing</p>
              
              <button className="bg-indigo-600 text-white px-6 py-2.5 rounded-full font-medium hover:bg-indigo-700 transition-colors">
                Select Image
              </button>
              <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/png" className="hidden" />
            </div>
          )}

          {error && (
            <div className="m-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-xl text-sm flex items-center gap-2">
              <span className="font-semibold">Error:</span> {error}
            </div>
          )}

          {previewUrl && !result && (
            <div className="p-8 flex flex-col items-center">
              <div className="relative w-full max-w-md aspect-square rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 mb-8 shadow-inner">
                <img src={previewUrl} alt="Preview" className="w-full h-full object-contain" />
              </div>
              
              <div className="flex gap-4">
                <button onClick={resetState} disabled={isProcessing} className="px-6 py-3 rounded-xl font-medium text-slate-600 hover:bg-slate-100 transition-colors">
                  Cancel
                </button>
                <button onClick={processImage} disabled={isProcessing} className="px-8 py-3 rounded-xl font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md transition-all flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed">
                  {isProcessing ? <><RefreshCw className="w-5 h-5 animate-spin" /> Processing AI...</> : <><Sparkles className="w-5 h-5" /> Vectorize Now</>}
                </button>
              </div>
            </div>
          )}

          {result && (
            <div className="p-8">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-slate-800">Ready to Download</h2>
                <button onClick={resetState} className="text-sm font-medium text-indigo-600 hover:text-indigo-800 transition-colors">
                  Process Another Image
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                {/* PNG Card */}
                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 flex flex-col">
                  <div className="flex items-center gap-2 mb-4 text-slate-700 font-semibold">
                    <ImageIcon className="w-5 h-5 text-blue-500" /> Perfect Cut PNG
                  </div>
                  <div className="flex-1 w-full aspect-square rounded-xl mb-6 relative overflow-hidden bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+CjxyZWN0IHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCIgZmlsbD0iI2ZmZiI+PC9yZWN0Pgo8cmVjdCB3aWR0aD0iMTAiIGhlaWdodD0iMTAiIGZpbGw9IiNlZWVlZWUiPjwvcmVjdD4KPHJlY3QgeD0iMTAiIHk9IjEwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTAiIGZpbGw9IiNlZWVlZWUiPjwvcmVjdD4KPC9zdmc+')] border border-slate-200">
                    <img src={result.pngBase64} alt="Result" className="w-full h-full object-contain p-4" />
                  </div>
                  <button onClick={() => downloadFile(result.pngBase64, 'cutout.png', 'png')} className="w-full py-3 rounded-xl bg-white border-2 border-slate-200 hover:border-blue-500 hover:text-blue-600 font-semibold flex items-center justify-center gap-2 transition-colors">
                    <Download className="w-5 h-5" /> Download PNG
                  </button>
                </div>

                {/* SVG Card */}
                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 flex flex-col">
                  <div className="flex items-center gap-2 mb-4 text-slate-700 font-semibold">
                    <Layers className="w-5 h-5 text-indigo-500" /> Clean Vector SVG
                  </div>
                  <div className="flex-1 w-full aspect-square rounded-xl mb-6 relative overflow-hidden bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+CjxyZWN0IHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCIgZmlsbD0iI2ZmZiI+PC9yZWN0Pgo8cmVjdCB3aWR0aD0iMTAiIGhlaWdodD0iMTAiIGZpbGw9IiNlZWVlZWUiPjwvcmVjdD4KPHJlY3QgeD0iMTAiIHk9IjEwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTAiIGZpbGw9IiNlZWVlZWUiPjwvcmVjdD4KPC9zdmc+')] border border-slate-200 flex items-center justify-center p-4">
                     {/* We use dangerouslySetInnerHTML to render the actual SVG code returned from the Python script */}
                     <div className="w-full h-full flex items-center justify-center" dangerouslySetInnerHTML={{ __html: result.svgContent }} />
                  </div>
                  <button onClick={() => downloadFile(result.svgContent, 'vector.svg', 'svg')} className="w-full py-3 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm">
                    <Download className="w-5 h-5" /> Download SVG
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* FOOTER AD SLOT */}
        <AdBannerSlot codes={ads.footer} locationName="Footer Banner" />

      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-slate-500 text-sm mt-auto">
        © {new Date().getFullYear()} VectorAI Pro. Built for Business.
      </footer>
    </div>
  );
}