/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, Component, ReactNode } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Upload, 
  Youtube, 
  FileText, 
  Brain, 
  Zap, 
  CheckCircle, 
  ArrowRight, 
  GraduationCap, 
  Clock, 
  BookOpen, 
  Play, 
  ChevronDown,
  Menu,
  X,
  Video,
  Mic,
  MicOff,
  VideoOff,
  MessageSquare,
  Sparkles,
  Loader2,
  AlertCircle,
  Volume2,
  VolumeX,
  PhoneOff,
  Download,
  FileDown,
  Plus,
  History,
  Settings,
  Share2,
  MoreVertical,
  Send,
  User as UserIcon,
  Search,
  File,
  HardDrive
} from "lucide-react";
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  Timestamp, 
  addDoc, 
  deleteDoc, 
  serverTimestamp,
  onAuthStateChanged,
  auth,
  db,
  loginWithGoogle,
  logout,
  User,
  OperationType,
  handleFirestoreError
} from "./firebase";
import { GoogleGenAI, Modality, LiveServerMessage } from "@google/genai";
import { jsPDF } from "jspdf";

// --- Error Boundary ---

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: any;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let errorMessage = "Something went wrong.";
      try {
        const parsedError = JSON.parse(this.state.error.message);
        if (parsedError.error) {
          errorMessage = `Firestore Error: ${parsedError.error} during ${parsedError.operationType} on ${parsedError.path}`;
        }
      } catch (e) {
        errorMessage = this.state.error.message || errorMessage;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
          <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center border border-gray-100">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Application Error</h2>
            <p className="text-gray-600 mb-8">{errorMessage}</p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full bg-black text-white py-4 rounded-2xl font-bold hover:bg-gray-800 transition-all"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// --- Navbar ---

const Navbar = ({ user }: { user: User | null }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${isScrolled ? "bg-white/80 backdrop-blur-md border-b border-gray-100 py-4" : "bg-transparent py-6"}`}>
      <div className="max-w-7xl mx-auto px-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
            <GraduationCap className="text-white w-5 h-5" />
          </div>
          <span className="text-xl font-bold tracking-tight">Lecture Lab</span>
        </div>

        <div className="hidden md:flex items-center gap-8 text-sm font-medium">
          <a href="#workspace" className="hover:text-purple-600 transition-colors">Workspace</a>
          <a href="#live-lab" className="hover:text-purple-600 transition-colors">Live Lab</a>
          <a href="#features" className="hover:text-purple-600 transition-colors">Features</a>
          {user ? (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                {user.photoURL && <img src={user.photoURL} alt={user.displayName || ""} className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />}
                <span className="text-gray-600">{user.displayName || user.email}</span>
              </div>
              <button onClick={logout} className="bg-gray-100 text-gray-900 px-4 py-2 rounded-full hover:bg-gray-200 transition-all">
                Logout
              </button>
            </div>
          ) : (
            <button onClick={loginWithGoogle} className="bg-black text-white px-6 py-2 rounded-full hover:bg-gray-800 transition-all">
              Sign In
            </button>
          )}
        </div>

        <button className="md:hidden" onClick={() => setIsMenuOpen(!isMenuOpen)}>
          {isMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-full left-0 w-full bg-white border-b border-gray-100 p-4 md:hidden flex flex-col gap-4 shadow-xl"
          >
            <a href="#workspace" onClick={() => setIsMenuOpen(false)} className="text-lg font-medium p-2">Workspace</a>
            <a href="#live-lab" onClick={() => setIsMenuOpen(false)} className="text-lg font-medium p-2">Live Lab</a>
            <a href="#features" onClick={() => setIsMenuOpen(false)} className="text-lg font-medium p-2">Features</a>
            {user ? (
              <button onClick={() => { logout(); setIsMenuOpen(false); }} className="bg-black text-white p-4 rounded-2xl font-bold">Logout</button>
            ) : (
              <button onClick={() => { loginWithGoogle(); setIsMenuOpen(false); }} className="bg-black text-white p-4 rounded-2xl font-bold">Sign In</button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

// --- Notebook Interface Components ---

const Sidebar = ({ 
  history, 
  results, 
  setResults, 
  setSharedNotes, 
  onAddSource,
  user 
}: { 
  history: any[], 
  results: any, 
  setResults: (r: any) => void, 
  setSharedNotes: (n: string) => void,
  onAddSource: () => void,
  user: User | null
}) => {
  return (
    <aside className="w-72 bg-[#F5F5F4] border-r border-gray-200 flex flex-col h-screen sticky top-0">
      <div className="p-6 flex flex-col h-full">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center shadow-lg shadow-black/10">
            <GraduationCap className="text-white w-6 h-6" />
          </div>
          <span className="text-xl font-bold tracking-tight font-serif italic">Lecture Lab</span>
        </div>

        <button 
          onClick={onAddSource}
          className="w-full flex items-center justify-center gap-3 px-4 py-4 bg-black text-white rounded-2xl text-sm font-bold hover:bg-gray-800 transition-all shadow-xl shadow-black/10 mb-10 group"
        >
          <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
          Add Source
        </button>

        <div className="flex-1 overflow-y-auto custom-scrollbar -mx-4 px-4">
          <div className="flex items-center justify-between mb-4 px-2">
            <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Sources</h3>
            <span className="text-[10px] font-bold text-gray-300">{history.length}</span>
          </div>
          <div className="space-y-2">
            {history.length > 0 ? history.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setResults(item);
                  if (item.notes) setSharedNotes(item.notes);
                }}
                className={`w-full flex items-center gap-3 p-3.5 rounded-2xl text-sm transition-all group relative ${results?.id === item.id ? 'bg-white border border-gray-200 shadow-sm text-black' : 'text-gray-500 hover:bg-white/50'}`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${results?.id === item.id ? 'bg-black text-white' : 'bg-gray-100 text-gray-400 group-hover:bg-gray-200'}`}>
                  {item.sourceType === 'url' ? <Youtube className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                </div>
                <span className="truncate flex-1 text-left font-medium">{item.sourceType === 'url' ? 'YouTube Video' : (item.source || 'Lecture Transcript')}</span>
                {results?.id === item.id && (
                  <motion.div layoutId="active-source" className="absolute left-0 w-1 h-6 bg-black rounded-r-full" />
                )}
              </button>
            )) : (
              <div className="py-12 text-center">
                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <BookOpen className="w-6 h-6 text-gray-300" />
                </div>
                <p className="text-xs text-gray-400 italic">No sources added yet.</p>
              </div>
            )}
          </div>
        </div>

        <div className="pt-6 border-t border-gray-200 mt-auto">
          {user && (
            <div className="flex items-center gap-3 p-3 rounded-2xl hover:bg-white/50 transition-colors cursor-pointer group">
              <div className="relative">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="" className="w-9 h-9 rounded-full border-2 border-white shadow-sm" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-9 h-9 bg-gray-200 rounded-full flex items-center justify-center border-2 border-white shadow-sm">
                    <UserIcon className="w-4 h-4 text-gray-500" />
                  </div>
                )}
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold truncate text-gray-900">{user.displayName || user.email}</p>
                <p className="text-[10px] text-gray-500 truncate font-medium">Personal Workspace</p>
              </div>
              <Settings className="w-4 h-4 text-gray-400 group-hover:rotate-45 transition-transform" />
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};

const NotebookGuide = ({ results, activeTab, setActiveTab, downloadAsText, downloadAsPDF }: any) => {
  if (!results) return null;

  const guideItems = [
    { id: 'notes', title: 'Study Guide', icon: BookOpen, description: 'Comprehensive notes from your source.' },
    { id: 'concepts', title: 'Table of Contents', icon: Menu, description: 'Key concepts and structural overview.' },
    { id: 'exam', title: 'FAQ / Practice Exam', icon: GraduationCap, description: 'Test your knowledge with AI questions.' },
    { id: 'summary', title: 'Visual Summary', icon: Sparkles, description: 'Concise overview for quick review.' },
  ];

  return (
    <div className="max-w-5xl mx-auto py-12 px-8">
      <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="px-2.5 py-0.5 bg-black text-white text-[10px] font-bold rounded-full uppercase tracking-widest">Notebook Guide</span>
            <span className="text-gray-300">•</span>
            <span className="text-xs font-medium text-gray-500">{results.sourceType === 'url' ? 'YouTube' : 'Document'}</span>
          </div>
          <h2 className="text-4xl font-bold tracking-tight mb-4 font-serif italic">Study Intelligence</h2>
          <p className="text-gray-500 max-w-xl text-lg font-light leading-relaxed">
            Your AI-generated study suite is ready. Explore different perspectives of your source material.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={downloadAsText} className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold hover:bg-gray-50 transition-all shadow-sm">
            <FileDown className="w-4 h-4" />
            Export TXT
          </button>
          <button onClick={downloadAsPDF} className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold hover:bg-gray-50 transition-all shadow-sm">
            <Download className="w-4 h-4" />
            Export PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
        {guideItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`group p-6 rounded-[2rem] border text-left transition-all relative overflow-hidden ${
              activeTab === item.id 
                ? 'bg-white border-black shadow-xl shadow-black/5 ring-1 ring-black' 
                : 'bg-white border-gray-100 hover:border-gray-300 hover:shadow-lg'
            }`}
          >
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 transition-all ${
              activeTab === item.id ? 'bg-black text-white' : 'bg-gray-50 text-gray-400 group-hover:bg-gray-100'
            }`}>
              <item.icon className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-sm mb-2 group-hover:translate-x-1 transition-transform">{item.title}</h3>
            <p className="text-[11px] text-gray-400 leading-relaxed">{item.description}</p>
            {activeTab === item.id && (
              <motion.div layoutId="tab-indicator" className="absolute top-0 right-0 p-4">
                <div className="w-2 h-2 bg-black rounded-full" />
              </motion.div>
            )}
          </button>
        ))}
      </div>

      <motion.div 
        key={activeTab}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-[2.5rem] border border-gray-100 shadow-2xl shadow-black/5 overflow-hidden min-h-[600px] flex flex-col"
      >
        <div className="p-8 border-b border-gray-50 flex items-center justify-between bg-gray-50/30">
          <div className="flex items-center gap-3">
            <div className="w-2 h-8 bg-black rounded-full" />
            <h3 className="text-xl font-bold capitalize font-serif italic">{activeTab.replace(/([A-Z])/g, ' $1')}</h3>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
            <Clock className="w-3 h-3" />
            Generated {new Date(results.createdAt?.seconds * 1000).toLocaleDateString()}
          </div>
        </div>
        
        <div className="p-10 flex-1">
          {activeTab === 'flashcards' ? (
            <div className="grid sm:grid-cols-2 gap-6">
              {results.flashcards?.map((card: any, i: number) => (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  key={i} 
                  className="p-8 bg-[#FDFDFD] border border-gray-100 rounded-[2rem] hover:shadow-xl transition-all group"
                >
                  <div className="text-[10px] font-bold text-purple-600 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-purple-600 rounded-full" />
                    Question
                  </div>
                  <div className="text-lg font-bold mb-6 group-hover:text-purple-900 transition-colors">{card.front}</div>
                  <div className="h-px bg-gray-100 mb-6" />
                  <div className="text-[10px] font-bold text-green-600 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-green-600 rounded-full" />
                    Answer
                  </div>
                  <div className="text-gray-600 leading-relaxed font-medium">{card.back}</div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="whitespace-pre-wrap text-gray-700 leading-relaxed font-medium max-w-3xl mx-auto text-lg">
              {results[activeTab]}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

const NotebookApp = ({ user, sharedNotes, setSharedNotes }: { user: User | null, sharedNotes: string, setSharedNotes: (n: string) => void }) => {
  const [history, setHistory] = useState<any[]>([]);
  const [results, setResults] = useState<any>(null);
  const [activeView, setActiveView] = useState<'guide' | 'chat'>('guide');
  const [activeTab, setActiveTab] = useState('notes');
  const [isAddingSource, setIsAddingSource] = useState(false);
  const [input, setInput] = useState("");
  const [inputType, setInputType] = useState<'url' | 'text' | 'file' | 'drive'>('url');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDriveConnected, setIsDriveConnected] = useState(false);
  const [driveFiles, setDriveFiles] = useState<any[]>([]);
  const [selectedFile, setSelectedFile] = useState<{ name: string, content: string, mimeType: string } | null>(null);

  useEffect(() => {
    const checkDriveStatus = async () => {
      try {
        const res = await fetch('/api/auth/status');
        const data = await res.json();
        setIsDriveConnected(data.isAuthenticated);
        if (data.isAuthenticated) fetchDriveFiles();
      } catch (err) {
        console.error("Failed to check drive status", err);
      }
    };
    checkDriveStatus();

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        setIsDriveConnected(true);
        fetchDriveFiles();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const fetchDriveFiles = async () => {
    try {
      const res = await fetch('/api/drive/files');
      if (res.ok) {
        const data = await res.json();
        setDriveFiles(data);
      }
    } catch (err) {
      console.error("Failed to fetch drive files", err);
    }
  };

  const connectDrive = async () => {
    try {
      const res = await fetch('/api/auth/google/url');
      const { url } = await res.json();
      window.open(url, 'google_oauth', 'width=600,height=700');
    } catch (err) {
      setError("Failed to connect to Google Drive");
    }
  };

  const selectDriveFile = async (fileId: string) => {
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/drive/file/${fileId}`);
      const data = await res.json();
      setSelectedFile(data);
      setInput(data.name);
    } catch (err) {
      setError("Failed to fetch file from Drive");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const base64 = content.split(',')[1];
      setSelectedFile({
        name: file.name,
        content: base64,
        mimeType: file.type
      });
      setInput(file.name);
    };
    
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "studyMaterials"), where("userId", "==", user.uid), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const materials = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setHistory(materials);
      if (materials.length > 0 && !results) {
        setResults(materials[0]);
        if ((materials[0] as any).notes) setSharedNotes((materials[0] as any).notes);
      }
    });
    return () => unsubscribe();
  }, [user]);

  const processMaterial = async () => {
    if (!input.trim() && !selectedFile) return;
    setIsProcessing(true);
    setError(null);
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      const ai = new GoogleGenAI({ apiKey: apiKey! });
      
      let contents: any;
      let tools: any[] = [];

      if (inputType === 'url') {
        contents = `Analyze this video URL: ${input}. Generate a study suite: Notes, Key Concepts, 5 Flashcards, 5-question Practice Exam, and a Visual Summary. Return JSON: { "notes": "...", "concepts": "...", "flashcards": [...], "exam": "...", "summary": "..." }`;
        tools = [{ urlContext: {} }];
      } else if (inputType === 'text') {
        contents = `Analyze this transcript: ${input}. Generate a study suite: Notes, Key Concepts, 5 Flashcards, 5-question Practice Exam, and a Visual Summary. Return JSON: { "notes": "...", "concepts": "...", "flashcards": [...], "exam": "...", "summary": "..." }`;
      } else if (selectedFile) {
        contents = {
          parts: [
            { text: `Analyze this file named "${selectedFile.name}". Generate a study suite: Notes, Key Concepts, 5 Flashcards, 5-question Practice Exam, and a Visual Summary. Return JSON: { "notes": "...", "concepts": "...", "flashcards": [...], "exam": "...", "summary": "..." }` },
            { inlineData: { data: selectedFile.content, mimeType: selectedFile.mimeType } }
          ]
        };
      }

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents,
        config: { responseMimeType: "application/json", tools }
      });

      const data = JSON.parse(response.text);
      await addDoc(collection(db, "studyMaterials"), { 
        userId: user?.uid, 
        source: selectedFile ? selectedFile.name : input, 
        sourceType: inputType, 
        ...data, 
        createdAt: serverTimestamp() 
      });
      setIsAddingSource(false);
      setInput("");
      setSelectedFile(null);
    } catch (err: any) {
      console.error(err);
      setError("Failed to process source. " + (err.message || ""));
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadAsText = () => {
    if (!results) return;
    const content = activeTab === 'flashcards' 
      ? results.flashcards?.map((f: any) => `Q: ${f.front}\nA: ${f.back}\n`).join('\n') 
      : results[activeTab];
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lecture_lab_${activeTab}.txt`;
    a.click();
  };

  const downloadAsPDF = () => {
    if (!results) return;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(activeTab.toUpperCase(), 20, 20);
    doc.setFontSize(10);
    const content = activeTab === 'flashcards' 
      ? results.flashcards?.map((f: any) => `Q: ${f.front}\nA: ${f.back}\n`).join('\n') 
      : results[activeTab];
    const splitText = doc.splitTextToSize(content, 170);
    doc.text(splitText, 20, 30);
    doc.save(`lecture_lab_${activeTab}.pdf`);
  };

  return (
    <div className="flex min-h-screen bg-white">
      <Sidebar 
        history={history} 
        results={results} 
        setResults={setResults} 
        setSharedNotes={setSharedNotes} 
        onAddSource={() => setIsAddingSource(true)}
        user={user}
      />

      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        {/* Header */}
        <header className="h-20 border-b border-gray-100 flex items-center justify-between px-10 bg-white sticky top-0 z-10">
          <div className="flex items-center gap-6">
            <div className="flex flex-col">
              <h2 className="font-bold text-lg truncate max-w-[300px] font-serif italic">
                {results ? (results.source || (results.sourceType === 'url' ? 'YouTube Video' : 'Lecture Transcript')) : 'Untitled Notebook'}
              </h2>
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Active Workspace</span>
              </div>
            </div>
            <div className="h-8 w-px bg-gray-100"></div>
            <div className="flex bg-gray-50 p-1 rounded-2xl border border-gray-100">
              <button 
                onClick={() => setActiveView('guide')}
                className={`px-6 py-2 text-[11px] font-bold rounded-xl transition-all ${activeView === 'guide' ? 'bg-white shadow-md text-black' : 'text-gray-400 hover:text-gray-600'}`}
              >
                Notebook Guide
              </button>
              <button 
                onClick={() => setActiveView('chat')}
                className={`px-6 py-2 text-[11px] font-bold rounded-xl transition-all ${activeView === 'chat' ? 'bg-white shadow-md text-black' : 'text-gray-400 hover:text-gray-600'}`}
              >
                AI Partner
              </button>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex -space-x-2">
              <div className="w-8 h-8 rounded-full border-2 border-white bg-gray-100 flex items-center justify-center text-[10px] font-bold">AI</div>
              <div className="w-8 h-8 rounded-full border-2 border-white bg-black text-white flex items-center justify-center text-[10px] font-bold">ME</div>
            </div>
            <button className="p-2.5 hover:bg-gray-50 rounded-xl border border-gray-100 transition-colors">
              <Share2 className="w-4 h-4 text-gray-500" />
            </button>
            <button onClick={logout} className="px-4 py-2 bg-gray-50 hover:bg-gray-100 text-[11px] font-bold text-gray-600 rounded-xl transition-colors border border-gray-100">Logout</button>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar bg-white">
          {results ? (
            activeView === 'guide' ? (
              <NotebookGuide 
                results={results} 
                activeTab={activeTab} 
                setActiveTab={setActiveTab} 
                downloadAsText={downloadAsText}
                downloadAsPDF={downloadAsPDF}
              />
            ) : (
              <div className="h-full flex flex-col max-w-5xl mx-auto w-full">
                <div className="flex-1 p-10">
                  <AIStudyPartner sharedNotes={sharedNotes} setSharedNotes={setSharedNotes} isEmbedded={true} />
                </div>
              </div>
            )
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-12">
              <div className="w-32 h-32 bg-gray-50 rounded-[2.5rem] flex items-center justify-center mb-10 shadow-inner">
                <BookOpen className="w-14 h-14 text-gray-200" />
              </div>
              <h2 className="text-4xl font-bold mb-6 font-serif italic tracking-tight">Your Knowledge Hub</h2>
              <p className="text-gray-400 max-w-md mb-10 text-lg font-light leading-relaxed">
                Transform your lectures and documents into interactive study materials. Add your first source to begin.
              </p>
              <button 
                onClick={() => setIsAddingSource(true)}
                className="bg-black text-white px-10 py-5 rounded-[2rem] font-bold hover:bg-gray-800 transition-all flex items-center gap-3 shadow-2xl shadow-black/20 group"
              >
                <Plus className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" />
                Add First Source
              </button>
            </div>
          )}
        </div>

        {/* Add Source Modal */}
        <AnimatePresence>
          {isAddingSource && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsAddingSource(false)}
                className="absolute inset-0 bg-black/20 backdrop-blur-sm"
              ></motion.div>
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative bg-white w-full max-w-xl rounded-[2.5rem] shadow-2xl border border-gray-100 overflow-hidden"
              >
                <div className="p-8">
                  <div className="flex justify-between items-center mb-8">
                    <h3 className="text-2xl font-bold">Add Source</h3>
                    <button onClick={() => setIsAddingSource(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-6">
                    <div className="flex gap-2 p-1 bg-gray-100 rounded-xl overflow-x-auto custom-scrollbar">
                      <button 
                        onClick={() => setInputType('url')}
                        className={`flex-1 min-w-[100px] py-2 text-xs font-bold rounded-lg transition-all ${inputType === 'url' ? 'bg-white shadow-sm text-black' : 'text-gray-500'}`}
                      >
                        YouTube URL
                      </button>
                      <button 
                        onClick={() => setInputType('text')}
                        className={`flex-1 min-w-[100px] py-2 text-xs font-bold rounded-lg transition-all ${inputType === 'text' ? 'bg-white shadow-sm text-black' : 'text-gray-500'}`}
                      >
                        Transcript
                      </button>
                      <button 
                        onClick={() => setInputType('file')}
                        className={`flex-1 min-w-[100px] py-2 text-xs font-bold rounded-lg transition-all ${inputType === 'file' ? 'bg-white shadow-sm text-black' : 'text-gray-500'}`}
                      >
                        File Upload
                      </button>
                      <button 
                        onClick={() => setInputType('drive')}
                        className={`flex-1 min-w-[100px] py-2 text-xs font-bold rounded-lg transition-all ${inputType === 'drive' ? 'bg-white shadow-sm text-black' : 'text-gray-500'}`}
                      >
                        Google Drive
                      </button>
                    </div>

                    {inputType === 'url' && (
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Video URL</label>
                        <div className="relative">
                          <Youtube className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input 
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="https://www.youtube.com/watch?v=..."
                            className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-black outline-none transition-all"
                          />
                        </div>
                      </div>
                    )}

                    {inputType === 'text' && (
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Lecture Transcript</label>
                        <textarea 
                          value={input}
                          onChange={(e) => setInput(e.target.value)}
                          placeholder="Paste your transcript here..."
                          className="w-full h-48 p-4 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-black outline-none transition-all resize-none custom-scrollbar"
                        />
                      </div>
                    )}

                    {inputType === 'file' && (
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Upload File</label>
                        <div className="border-2 border-dashed border-gray-200 rounded-2xl p-8 text-center hover:border-black transition-all group relative">
                          <input 
                            type="file"
                            onChange={handleFileUpload}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                          <div className="flex flex-col items-center gap-4">
                            <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center group-hover:bg-black group-hover:text-white transition-all">
                              <Upload className="w-6 h-6" />
                            </div>
                            <div>
                              <p className="text-sm font-bold">{selectedFile ? selectedFile.name : "Click or drag file to upload"}</p>
                              <p className="text-xs text-gray-400 mt-1">PDF, Audio, Video, or Text files</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {inputType === 'drive' && (
                      <div className="space-y-4">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Google Drive</label>
                        {!isDriveConnected ? (
                          <button 
                            onClick={connectDrive}
                            className="w-full flex items-center justify-center gap-3 py-4 bg-white border border-gray-200 rounded-2xl font-bold hover:bg-gray-50 transition-all"
                          >
                            <HardDrive className="w-5 h-5 text-blue-500" />
                            Connect Google Drive
                          </button>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <p className="text-xs font-bold text-gray-400">Select a file</p>
                              <button 
                                onClick={fetchDriveFiles}
                                className="text-[10px] font-bold text-purple-600 uppercase tracking-widest"
                              >
                                Refresh
                              </button>
                            </div>
                            <div className="max-h-48 overflow-y-auto border border-gray-100 rounded-2xl divide-y divide-gray-50 custom-scrollbar">
                              {driveFiles.length === 0 ? (
                                <p className="p-4 text-sm text-gray-400 text-center">No files found</p>
                              ) : (
                                driveFiles.map((file) => (
                                  <button 
                                    key={file.id}
                                    onClick={() => selectDriveFile(file.id)}
                                    className={`w-full text-left p-4 hover:bg-gray-50 transition-all flex items-center gap-3 ${input === file.name ? 'bg-purple-50' : ''}`}
                                  >
                                    <File className="w-4 h-4 text-gray-400" />
                                    <span className="text-sm font-medium truncate">{file.name}</span>
                                  </button>
                                ))
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {error && <p className="text-red-500 text-xs font-medium">{error}</p>}

                    <button 
                      onClick={processMaterial}
                      disabled={isProcessing || (!input.trim() && !selectedFile)}
                      className="w-full bg-black text-white py-4 rounded-2xl font-bold hover:bg-gray-800 transition-all disabled:bg-gray-100 disabled:text-gray-400 flex items-center justify-center gap-2"
                    >
                      {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                      {isProcessing ? "Processing Source..." : "Add to Notebook"}
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

// --- AI Study Partner (Live AI Lab) ---

const AIStudyPartner = ({ sharedNotes, setSharedNotes, isEmbedded = false }: { sharedNotes: string, setSharedNotes: (n: string) => void, isEmbedded?: boolean }) => {
  const [isLive, setIsLive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(false);
  const [status, setStatus] = useState("Ready to start");
  const [transcript, setTranscript] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hasKey, setHasKey] = useState(false);
  const [chatInput, setChatInput] = useState("");
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nextStartTimeRef = useRef<number>(0);

  useEffect(() => {
    const checkKey = async () => {
      // @ts-ignore
      if (window.aistudio?.hasSelectedApiKey) {
        // @ts-ignore
        const selected = await window.aistudio.hasSelectedApiKey();
        setHasKey(selected);
      }
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    // @ts-ignore
    if (window.aistudio?.openSelectKey) {
      // @ts-ignore
      await window.aistudio.openSelectKey();
      setHasKey(true);
    }
  };

  const startSession = async () => {
    if (!hasKey) {
      handleSelectKey();
      return;
    }

    try {
      setIsLive(true);
      setStatus("Connecting...");
      setError(null);

      // Initialize Audio Context
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      nextStartTimeRef.current = audioContextRef.current.currentTime;

      const apiKey = (process.env as any).API_KEY || process.env.GEMINI_API_KEY;
      const ai = new GoogleGenAI({ apiKey: apiKey! });

      const session = await ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction: `You are a helpful AI Study Partner. You help students understand complex topics through natural conversation. 
          Be encouraging, clear, and academic but accessible. You can see the student if they enable their camera.
          ${sharedNotes ? `The student is currently studying the following context: "${sharedNotes}". Use this context to guide the conversation, answer questions, or quiz the student.` : "The student hasn't provided specific notes yet, so help them with any topic they bring up."}`,
          outputAudioTranscription: {},
        },
        callbacks: {
          onopen: async () => {
            setStatus("Live");
            // Start Microphone
            const stream = await navigator.mediaDevices.getUserMedia({ 
              audio: {
                sampleRate: 16000,
                channelCount: 1,
                echoCancellation: true,
                noiseSuppression: true
              },
              video: isVideoOn 
            });
            streamRef.current = stream;
            
            if (videoRef.current && isVideoOn) {
              videoRef.current.srcObject = stream;
            }

            const audioContext = new AudioContext({ sampleRate: 16000 });
            const source = audioContext.createMediaStreamSource(stream);
            const processor = audioContext.createScriptProcessor(4096, 1, 1);

            source.connect(processor);
            processor.connect(audioContext.destination);

            processor.onaudioprocess = (e) => {
              if (isMuted) return;
              const inputData = e.inputBuffer.getChannelData(0);
              // Convert to 16-bit PCM
              const pcmData = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) {
                pcmData[i] = Math.max(-1, Math.min(1, inputData[i])) * 0x7FFF;
              }
              const base64Data = btoa(String.fromCharCode(...new Uint8Array(pcmData.buffer)));
              session.sendRealtimeInput({
                audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
              });
            };

            // Video streaming loop if enabled
            if (isVideoOn) {
              const sendVideoFrame = () => {
                if (!isLive || !isVideoOn || !canvasRef.current || !videoRef.current) return;
                const ctx = canvasRef.current.getContext('2d');
                if (ctx) {
                  ctx.drawImage(videoRef.current, 0, 0, 320, 240);
                  const base64Data = canvasRef.current.toDataURL('image/jpeg', 0.5).split(',')[1];
                  session.sendRealtimeInput({
                    video: { data: base64Data, mimeType: 'image/jpeg' }
                  });
                }
                setTimeout(sendVideoFrame, 500); // 2 FPS for stability
              };
              sendVideoFrame();
            }
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle Audio Output
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio && audioContextRef.current) {
              const binary = atob(base64Audio);
              const bytes = new Uint8Array(binary.length);
              for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
              const pcmData = new Int16Array(bytes.buffer);
              const floatData = new Float32Array(pcmData.length);
              for (let i = 0; i < pcmData.length; i++) floatData[i] = pcmData[i] / 0x7FFF;

              const buffer = audioContextRef.current.createBuffer(1, floatData.length, 24000);
              buffer.getChannelData(0).set(floatData);
              const source = audioContextRef.current.createBufferSource();
              source.buffer = buffer;
              source.connect(audioContextRef.current.destination);
              
              const startTime = Math.max(audioContextRef.current.currentTime, nextStartTimeRef.current);
              source.start(startTime);
              nextStartTimeRef.current = startTime + buffer.duration;
            }

            // Handle Transcription
            const transcription = message.serverContent?.modelTurn?.parts?.[0]?.text;
            if (transcription) {
              setTranscript(prev => [...prev.slice(-10), `AI: ${transcription}`]);
            }
            
            if (message.serverContent?.interrupted) {
              // Stop current playback
              nextStartTimeRef.current = audioContextRef.current?.currentTime || 0;
            }
          },
          onerror: (err) => {
            console.error(err);
            setError("Connection error. Please try again.");
            stopSession();
          },
          onclose: () => {
            stopSession();
          }
        }
      });
      sessionRef.current = session;
    } catch (err: any) {
      console.error(err);
      setError("Failed to start session. " + err.message);
      setIsLive(false);
    }
  };

  const stopSession = () => {
    setIsLive(false);
    setStatus("Ready to start");
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
  };

  const toggleMute = () => setIsMuted(!isMuted);
  const toggleVideo = () => {
    if (isLive) {
      setError("Please restart the session to toggle video.");
      return;
    }
    setIsVideoOn(!isVideoOn);
  };

  const handleSendMessage = () => {
    if (!chatInput.trim()) return;
    setTranscript(prev => [...prev, `You: ${chatInput}`]);
    // In a real app, you'd send this to the AI session
    // For now, we'll just simulate a response if not live
    if (!isLive) {
      setTimeout(() => {
        setTranscript(prev => [...prev, `AI: I've received your message: "${chatInput}". Start a live session to discuss this further!`]);
      }, 1000);
    } else if (sessionRef.current) {
      sessionRef.current.sendRealtimeInput({
        text: chatInput
      });
    }
    setChatInput("");
  };

  if (isEmbedded) {
    return (
      <div className="flex flex-col h-full bg-white rounded-[2.5rem] border border-gray-100 shadow-2xl shadow-black/5 overflow-hidden">
        {/* Chat Transcript Area */}
        <div className="flex-1 overflow-y-auto p-10 space-y-6 custom-scrollbar bg-[#FDFDFD]">
          {transcript.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8">
              <div className="w-20 h-20 bg-gray-50 rounded-[2rem] flex items-center justify-center mb-6 shadow-inner">
                <Sparkles className="w-10 h-10 text-gray-300" />
              </div>
              <h3 className="text-2xl font-bold mb-3 font-serif italic tracking-tight">AI Study Partner</h3>
              <p className="text-gray-400 text-sm max-w-xs font-medium leading-relaxed">
                Ask questions about your sources, or start a live session for voice-first interaction.
              </p>
            </div>
          ) : (
            transcript.map((line, i) => (
              <motion.div 
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                key={i} 
                className={`flex ${line.startsWith('AI:') ? 'justify-start' : 'justify-end'}`}
              >
                <div className={`max-w-[85%] p-5 rounded-[1.5rem] text-sm font-medium leading-relaxed shadow-sm ${
                  line.startsWith('AI:') 
                    ? 'bg-white border border-gray-100 text-gray-800 rounded-tl-none' 
                    : 'bg-black text-white rounded-tr-none shadow-xl shadow-black/10'
                }`}>
                  {line.replace(/^(AI:|You:)\s*/, '')}
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Controls and Input */}
        <div className="p-8 border-t border-gray-50 space-y-6 bg-white">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-4">
              <button 
                onClick={isLive ? stopSession : startSession}
                className={`flex items-center gap-3 px-6 py-2.5 rounded-full text-xs font-bold transition-all shadow-sm ${
                  isLive ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-gray-50 text-gray-600 border border-gray-100 hover:bg-gray-100'
                }`}
              >
                {isLive ? <PhoneOff className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isLive ? 'End Live' : 'Start Live Session'}
              </button>
              {isLive && (
                <div className="flex items-center gap-2 p-1 bg-gray-50 rounded-full border border-gray-100">
                  <button onClick={toggleMute} className={`p-2 rounded-full transition-colors ${isMuted ? 'text-red-500 bg-white shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>
                    {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                  <button onClick={toggleVideo} className={`p-2 rounded-full transition-colors ${isVideoOn ? 'text-purple-500 bg-white shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>
                    {isVideoOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                  </button>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full ${isLive ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`}></span>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{status}</span>
            </div>
          </div>

          <div className="relative group">
            <input 
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Ask a question about your notes..."
              className="w-full bg-gray-50 border border-gray-100 rounded-[1.5rem] py-5 pl-8 pr-16 text-sm font-medium focus:outline-none focus:ring-4 focus:ring-black/5 focus:bg-white focus:border-gray-200 transition-all"
            />
            <button 
              onClick={handleSendMessage}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 bg-black text-white rounded-2xl flex items-center justify-center hover:bg-gray-800 transition-all shadow-xl shadow-black/10 group-hover:scale-105 active:scale-95"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[2.5rem] border border-gray-200 p-8 shadow-2xl max-w-5xl mx-auto overflow-hidden relative">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${isLive ? 'bg-green-100' : 'bg-purple-100'}`}>
            {isLive ? <Volume2 className="text-green-600 w-6 h-6 animate-pulse" /> : <Sparkles className="text-purple-600 w-6 h-6" />}
          </div>
          <div>
            <h3 className="text-2xl font-bold">Live AI Study Partner</h3>
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-green-500 animate-ping' : 'bg-gray-300'}`}></span>
              <p className="text-gray-500 text-sm font-medium uppercase tracking-wider">{status}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={toggleVideo}
            className={`p-4 rounded-2xl transition-all ${isVideoOn ? 'bg-purple-50 text-purple-600' : 'bg-gray-50 text-gray-400'}`}
            title="Toggle Camera"
          >
            {isVideoOn ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
          </button>
          <button 
            onClick={toggleMute}
            className={`p-4 rounded-2xl transition-all ${isMuted ? 'bg-red-50 text-red-600' : 'bg-gray-50 text-gray-400'}`}
            title="Toggle Microphone"
          >
            {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="aspect-video bg-gray-900 rounded-[2rem] overflow-hidden relative group shadow-inner">
            {isVideoOn ? (
              <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover mirror" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-gray-600 gap-4">
                <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center">
                  <GraduationCap className="w-10 h-10 text-gray-500" />
                </div>
                <p className="text-sm font-medium">Camera is off</p>
              </div>
            )}
            <canvas ref={canvasRef} width="320" height="240" className="hidden" />
            
            {isLive && (
              <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-md px-3 py-1 rounded-full flex items-center gap-2">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                <span className="text-[10px] font-bold text-white uppercase tracking-widest">Live Session</span>
              </div>
            )}
          </div>

          <div className="bg-gray-50 rounded-[2rem] p-6 border border-gray-100 h-48 flex flex-col">
            <div className="flex items-center gap-2 mb-4 text-gray-400">
              <MessageSquare className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase tracking-widest">Live Transcript</span>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar">
              {transcript.length === 0 ? (
                <p className="text-gray-400 text-sm italic">Conversation will appear here...</p>
              ) : (
                transcript.map((line, i) => (
                  <motion.p 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={i} 
                    className={`text-sm ${line.startsWith('AI:') ? 'text-purple-600 font-bold' : 'text-gray-600'}`}
                  >
                    {line}
                  </motion.p>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-center gap-8">
          <div className="space-y-4">
            <div className="bg-purple-50 rounded-[2rem] p-6 border border-purple-100">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-purple-600">
                  <FileText className="w-4 h-4" />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Study Materials (Optional)</span>
                </div>
                {sharedNotes && (
                  <button 
                    onClick={() => setSharedNotes("")}
                    className="text-[10px] font-bold text-purple-400 hover:text-purple-600 uppercase tracking-widest transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>
              <textarea
                value={sharedNotes}
                onChange={(e) => setSharedNotes(e.target.value)}
                placeholder="Paste your lecture notes, a specific topic, or questions you want to discuss here..."
                className="w-full h-32 bg-white/50 rounded-2xl p-4 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-200 transition-all resize-none custom-scrollbar"
                disabled={isLive}
              />
              <p className="text-[10px] text-purple-400 mt-2 italic">
                {isLive ? "Notes are locked during live session" : "Provide context to help the AI tailor its responses"}
              </p>
            </div>

            <h4 className="text-xl font-bold">Study with AI in Real-Time</h4>
            <p className="text-gray-500 leading-relaxed">
              Start a voice-first conversation with your AI Study Partner. Ask questions, explain concepts to test your knowledge, or have the AI quiz you on your lecture notes.
            </p>
            <ul className="space-y-3">
              {[
                "Natural voice conversation",
                "Optional visual context (Camera)",
                "Real-time feedback & explanations",
                "Interactive quiz sessions"
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-3 text-sm font-medium text-gray-700">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {!hasKey && (
            <div className="bg-purple-50 rounded-3xl p-6 border border-purple-100">
              <p className="text-purple-900 text-sm font-medium mb-4">Live AI features require a paid Gemini API key for real-time processing.</p>
              <button 
                onClick={handleSelectKey}
                className="w-full bg-purple-600 text-white py-3 rounded-full font-bold hover:bg-purple-700 transition-all shadow-lg shadow-purple-200"
              >
                Select Paid Key
              </button>
            </div>
          )}

          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-2xl flex items-center gap-3 text-sm font-medium border border-red-100">
              <AlertCircle className="w-5 h-5" />
              {error}
            </div>
          )}

          <button 
            onClick={isLive ? stopSession : startSession}
            className={`w-full py-6 rounded-full text-xl font-bold flex items-center justify-center gap-3 transition-all shadow-xl ${
              isLive 
              ? 'bg-red-500 text-white hover:bg-red-600 shadow-red-100' 
              : 'bg-black text-white hover:bg-gray-800 shadow-gray-200'
            }`}
          >
            {isLive ? (
              <>
                <PhoneOff className="w-6 h-6" />
                End Session
              </>
            ) : (
              <>
                <Play className="w-6 h-6" />
                Start Live Study
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

// --- Landing Page Components ---

const Hero = () => {
  return (
    <section className="pt-32 pb-20 px-4">
      <div className="max-w-4xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-block px-4 py-1.5 mb-6 text-xs font-bold tracking-widest uppercase bg-gray-100 rounded-full">
            Study Smarter, Not Harder
          </span>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 leading-[1.1]">
            Turn any lecture into <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-gray-900 via-gray-600 to-gray-900">
              study materials.
            </span>
          </h1>
          <p className="text-lg md:text-xl text-gray-600 mb-10 max-w-2xl mx-auto leading-relaxed">
            Upload a lecture recording or YouTube URL and instantly generate structured notes, flashcards, and now—<strong>Live AI Study Partner</strong>.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a href="#workspace" className="w-full sm:w-auto bg-black text-white px-8 py-4 rounded-full text-lg font-semibold hover:bg-gray-800 transition-all flex items-center justify-center gap-2 group">
              Start Studying for Free
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </a>
            <a href="#live-lab" className="w-full sm:w-auto bg-white border border-gray-200 text-black px-8 py-4 rounded-full text-lg font-semibold hover:bg-gray-50 transition-all flex items-center justify-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-600" />
              Try Live Lab
            </a>
          </div>

          <div className="mt-16 relative">
            <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent z-10 h-32 bottom-0"></div>
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3, duration: 0.8 }}
              className="rounded-2xl border border-gray-200 shadow-2xl overflow-hidden bg-gray-50"
            >
              <img 
                src="https://picsum.photos/seed/digital-learning-book/1200/800" 
                alt="Digital class access and study books" 
                className="w-full h-auto"
                referrerPolicy="no-referrer"
              />
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

const Features = () => {
  const tools = [
    {
      icon: FileText,
      title: "Smart Notes",
      description: "Hierarchical, structured notes that capture every detail from your lecture.",
      color: "bg-blue-50",
      iconColor: "text-blue-600"
    },
    {
      icon: Brain,
      title: "Key Concepts",
      description: "Automatic extraction of core academic terms and complex ideas.",
      color: "bg-green-50",
      iconColor: "text-green-600"
    },
    {
      icon: BookOpen,
      title: "AI Flashcards",
      description: "Interactive cards designed for active recall and spaced repetition.",
      color: "bg-orange-50",
      iconColor: "text-orange-600"
    },
    {
      icon: GraduationCap,
      title: "Practice Exams",
      description: "Simulated tests that mimic your professor's questioning style.",
      color: "bg-red-50",
      iconColor: "text-red-600"
    },
    {
      icon: Sparkles,
      title: "Visual Summaries",
      description: "Infographic-style visual anchors for quick information retention.",
      color: "bg-purple-50",
      iconColor: "text-purple-600"
    },
    {
      icon: Video,
      title: "Video Presentations",
      description: "Cinematic video overviews with AI narration and visuals.",
      color: "bg-indigo-50",
      iconColor: "text-indigo-600"
    },
    {
      icon: Youtube,
      title: "YouTube Processor",
      description: "Instant study materials from any YouTube URL or educational video.",
      color: "bg-rose-50",
      iconColor: "text-rose-600"
    },
    {
      icon: Clock,
      title: "Transcript Search",
      description: "Searchable, timestamped transcripts to find specific moments instantly.",
      color: "bg-teal-50",
      iconColor: "text-teal-600"
    }
  ];

  return (
    <section id="features" className="py-24 px-4 bg-white">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-16">
          <div className="max-w-2xl">
            <span className="text-purple-600 font-bold text-sm tracking-widest uppercase mb-4 block">The Suite</span>
            <h2 className="text-4xl md:text-5xl font-bold mb-6">Hours of Study Prep in Seconds</h2>
            <p className="text-gray-600 text-lg">
              Classroom AI handles the tedious work so you can focus on what actually matters: learning. A comprehensive set of AI-powered tools designed to transform how you interact with lecture content.
            </p>
          </div>
          <button className="bg-black text-white px-8 py-4 rounded-full font-bold hover:bg-gray-800 transition-all shadow-lg">
            Explore All Tools
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {tools.map((tool, index) => (
            <motion.div 
              key={index}
              whileHover={{ y: -8, scale: 1.02 }}
              className="p-8 rounded-[2.5rem] border border-gray-100 bg-white shadow-sm hover:shadow-xl transition-all group cursor-pointer"
            >
              <div className={`w-14 h-14 ${tool.color} rounded-2xl flex items-center justify-center mb-6 group-hover:rotate-6 transition-transform`}>
                <tool.icon className={`w-7 h-7 ${tool.iconColor}`} />
              </div>
              <h3 className="text-xl font-bold mb-3">{tool.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{tool.description}</p>
              <div className="mt-6 flex items-center gap-2 text-xs font-bold text-gray-400 group-hover:text-black transition-colors">
                LEARN MORE <ArrowRight className="w-3 h-3" />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

const LiveLab = ({ sharedNotes, setSharedNotes }: { sharedNotes: string, setSharedNotes: (n: string) => void }) => {
  return (
    <section id="live-lab" className="py-24 px-4 bg-purple-50/30">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <span className="text-purple-600 font-bold text-sm tracking-widest uppercase mb-4 block">Experimental</span>
          <h2 className="text-4xl md:text-5xl font-bold mb-6">The Live AI Lab</h2>
          <p className="text-gray-600 max-w-2xl mx-auto text-lg">
            Experience the future of learning. Have a real-time conversation with your AI Study Partner using voice and optional video context.
          </p>
        </div>
        <AIStudyPartner sharedNotes={sharedNotes} setSharedNotes={setSharedNotes} />
      </div>
    </section>
  );
};

const Step = ({ number, title, description }: { number: string, title: string, description: string }) => (
  <div className="flex gap-6">
    <div className="flex-shrink-0 w-12 h-12 bg-black text-white rounded-full flex items-center justify-center font-bold text-xl">
      {number}
    </div>
    <div>
      <h3 className="text-2xl font-bold mb-2">{title}</h3>
      <p className="text-gray-600 text-lg leading-relaxed">{description}</p>
    </div>
  </div>
);

const HowItWorks = () => {
  return (
    <section id="how-it-works" className="py-24 px-4">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
        <div>
          <h2 className="text-4xl md:text-5xl font-bold mb-12">How Classroom AI Works</h2>
          <div className="space-y-12">
            <Step 
              number="01"
              title="Upload Your Lecture"
              description="Upload an audio recording, video file, or simply paste a YouTube URL. We support all major formats."
            />
            <Step 
              number="02"
              title="AI Analyzes Everything"
              description="Our AI processes the lecture, identifying key themes, complex concepts, and potential exam questions."
            />
            <Step 
              number="03"
              title="Study & Ace Your Exams"
              description="Access your generated materials in a clean, interactive dashboard designed for active recall."
            />
          </div>
        </div>
        <div className="relative">
          <div className="aspect-square rounded-3xl bg-gray-100 overflow-hidden border border-gray-200 shadow-xl">
            <img 
              src="https://picsum.photos/seed/online-education-access/800/800" 
              alt="Digital access to classroom materials" 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="absolute -bottom-6 -left-6 bg-white p-6 rounded-2xl shadow-2xl border border-gray-100 max-w-[240px]">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="text-green-600 w-6 h-6" />
              </div>
              <span className="font-bold">Notes Ready</span>
            </div>
            <p className="text-sm text-gray-500">Your lecture has been processed into 5 study formats.</p>
          </div>
        </div>
      </div>
    </section>
  );
};

const UseCase = ({ title, description, icon: Icon }: { title: string, description: string, icon: any }) => (
  <div className="p-8 rounded-3xl border border-gray-200 hover:border-black transition-colors group">
    <Icon className="w-8 h-8 mb-6 group-hover:scale-110 transition-transform" />
    <h3 className="text-2xl font-bold mb-4">{title}</h3>
    <p className="text-gray-600 leading-relaxed">{description}</p>
  </div>
);

const UseCases = () => {
  return (
    <section className="py-24 bg-black text-white px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-16">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">Perfect for Every Lecture Scenario</h2>
          <p className="text-gray-400 text-lg max-w-2xl">
            Whether you're prepping for finals or catching up on missed classes, we've got you covered.
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8">
          <UseCase 
            icon={GraduationCap}
            title="Exam Prep"
            description="Generate practice exams that mimic the style of your professor's questions based on actual lecture content."
          />
          <UseCase 
            icon={Clock}
            title="Missed a Lecture"
            description="Get the full context of a missed class in minutes. Read the summary and notes to stay on track."
          />
          <UseCase 
            icon={BookOpen}
            title="Active Recall"
            description="Use our AI-generated flashcards to test your knowledge and identify gaps in your understanding."
          />
        </div>
      </div>
    </section>
  );
};

const FAQItem = ({ question, answer }: { question: string, answer: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="border-b border-gray-200 py-6">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex justify-between items-center text-left"
      >
        <span className="text-xl font-bold">{question}</span>
        <ChevronDown className={`w-5 h-5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <motion.div 
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          className="mt-4 text-gray-600 leading-relaxed"
        >
          {answer}
        </motion.div>
      )}
    </div>
  );
};

const FAQ = () => {
  return (
    <section className="py-24 px-4 bg-white">
      <div className="max-w-3xl mx-auto">
        <h2 className="text-4xl font-bold mb-12 text-center">Questions About Classroom AI</h2>
        <div className="space-y-2">
          <FAQItem 
            question="What file formats do you support?"
            answer="We support MP3, WAV, MP4, MOV, and direct YouTube links. If you have a different format, our system can usually handle it too!"
          />
          <FAQItem 
            question="How accurate is the AI?"
            answer="Our AI is specifically tuned for academic contexts. It achieves over 95% accuracy in identifying key concepts and generating relevant study materials."
          />
          <FAQItem 
            question="Is there a limit to lecture length?"
            answer="Free users can process lectures up to 60 minutes. Pro users can upload recordings up to 4 hours long."
          />
        </div>
      </div>
    </section>
  );
};

const CTA = () => {
  return (
    <section className="py-24 px-4">
      <div className="max-w-5xl mx-auto bg-gray-900 rounded-[3rem] p-12 md:p-20 text-center text-white relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_120%,rgba(120,119,198,0.3),rgba(255,255,255,0))]"></div>
        <div className="relative z-10">
          <h2 className="text-4xl md:text-6xl font-bold mb-8 leading-tight">Your next exam starts <br />with one upload.</h2>
          <p className="text-gray-400 text-xl mb-12 max-w-2xl mx-auto">
            Join thousands of students who are acing their classes with AI-powered study materials.
          </p>
          <button className="bg-white text-black px-10 py-5 rounded-full text-xl font-bold hover:bg-gray-100 transition-all shadow-xl hover:shadow-2xl">
            Get Started for Free
          </button>
        </div>
      </div>
    </section>
  );
};

const Footer = () => {
  return (
    <footer className="bg-white border-t border-gray-100 py-12 px-4">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
            <GraduationCap className="text-white w-5 h-5" />
          </div>
          <span className="text-xl font-bold tracking-tight">Lecture Lab</span>
        </div>
        
        <div className="flex gap-8 text-sm text-gray-500 font-medium">
          <a href="#" className="hover:text-black transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-black transition-colors">Terms of Service</a>
          <a href="#" className="hover:text-black transition-colors">Contact Us</a>
        </div>
        
        <div className="text-sm text-gray-400">
          © 2026 Classroom AI. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default function App() {
  const [sharedNotes, setSharedNotes] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [showNotebook, setShowNotebook] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) setShowNotebook(true);
    });
    return () => unsubscribe();
  }, []);

  if (showNotebook && user) {
    return (
      <ErrorBoundary>
        <NotebookApp user={user} sharedNotes={sharedNotes} setSharedNotes={setSharedNotes} />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-white font-sans text-gray-900 selection:bg-black selection:text-white scroll-smooth">
        <Navbar user={user} />
        <main>
          <Hero />
          <section id="workspace" className="py-24 px-4 bg-gray-50/50">
            <div className="max-w-4xl mx-auto text-center">
              <h2 className="text-4xl font-bold mb-8">Ready to transform your learning?</h2>
              <button 
                onClick={() => user ? setShowNotebook(true) : loginWithGoogle()}
                className="bg-black text-white px-10 py-5 rounded-full text-xl font-bold hover:bg-gray-800 transition-all shadow-xl"
              >
                {user ? "Open Your Notebook" : "Sign in to Get Started"}
              </button>
            </div>
          </section>
          <Features />
          <HowItWorks />
          <UseCases />
          <FAQ />
          <CTA />
        </main>
        <Footer />
      </div>
    </ErrorBoundary>
  );
}
