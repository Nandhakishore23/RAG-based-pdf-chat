import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import ChatInterface from './components/ChatInterface';
import Sidebar from './components/Sidebar';
import Login from './components/Login';
import Register from './components/Register';
import { AuthProvider, useAuth } from './context/AuthContext';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-gray-950 flex items-center justify-center text-white">Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  return children;
};

// Main Chat Layout
const ChatLayout = () => {
  const { logout, user } = useAuth();
  const [isUploaded, setIsUploaded] = useState(false);

  // Determine if there is history (more than 1 session OR 1 session with messages)
  const savedSessionsStr = localStorage.getItem('chatSessions');
  const savedSessions = savedSessionsStr ? JSON.parse(savedSessionsStr) : [];
  const hasHistory = savedSessions.length > 0;

  // Sidebar always open by default now as requested
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Session Management
  const [sessions, setSessions] = useState(() => {
    return savedSessions.length > 0 ? savedSessions : [{ id: Date.now(), title: "New Chat", messages: [] }];
  });
  const [currentSessionId, setCurrentSessionId] = useState(() => {
    return savedSessions.length > 0 ? savedSessions[0].id : Date.now();
  });
  const [isLoading, setIsLoading] = useState(false);

  // Persist sessions
  useEffect(() => {
    localStorage.setItem('chatSessions', JSON.stringify(sessions));
  }, [sessions]);

  // Document Management
  const [documents, setDocuments] = useState([]);
  const [currentDocId, setCurrentDocId] = useState(null);

  // Check backend health and fetch documents
  useEffect(() => {
    const checkBackend = async () => {
      try {
        const res = await axios.get('http://localhost:5000/health');
        if (res.data.status === 'healthy') {
          // If docs exist in response (optional, or fetch from /documents)
          if (res.data.documents && res.data.documents.length > 0) {
            setDocuments(res.data.documents);
            setIsUploaded(true);
            setCurrentDocId(res.data.documents[res.data.documents.length - 1].id);
          }
        }
      } catch (e) {
        console.error("Backend offline or not ready", e);
      }
    };
    checkBackend();
  }, []);
  const handleUploadSuccess = (data) => {
    setIsUploaded(true);
    if (data && data.doc_id) {
      setCurrentDocId(data.doc_id);
      // Add to documents list
      setDocuments(prev => [...prev, { id: data.doc_id, filename: data.filename }]);
    }
  };

  // Fetch documents if authenticated
  useEffect(() => {
    const fetchDocs = async () => {
      if (!user) return;
      try {
        const res = await axios.get('http://localhost:5000/documents', {
          headers: { 'Authorization': axios.defaults.headers.common['Authorization'] }
        });
        setDocuments(res.data);
        if (res.data.length > 0 && !currentDocId) {
          setCurrentDocId(res.data[res.data.length - 1].id);
          setIsUploaded(true);
        }
      } catch (e) {
        console.error("Error fetching docs", e);
      }
    };
    fetchDocs();
  }, [user]);

  const currentSession = sessions.find(s => s.id === currentSessionId) || sessions[0];

  const handleNewChat = () => {
    const newSession = { id: Date.now(), title: "New Chat", messages: [] };
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
  };

  const deleteSession = (sessionId) => {
    const newSessions = sessions.filter(s => s.id !== sessionId);
    if (newSessions.length === 0) {
      const newSession = { id: Date.now(), title: "New Chat", messages: [] };
      setSessions([newSession]);
      setCurrentSessionId(newSession.id);
    } else {
      setSessions(newSessions);
      if (currentSessionId === sessionId) {
        setCurrentSessionId(newSessions[0].id);
      }
    }
  };

  const handleUseGeneralAI = async (originalQuestion) => {
    setIsLoading(true);
    const currentSession = sessions.find(s => s.id === currentSessionId);
    if (!currentSession) return;

    // Prepare history (last 10 messages)
    const history = currentSession.messages
      .slice(-10)
      .map(m => ({ isAi: m.isAi, content: m.content }));

    try {
      const response = await fetch('http://localhost:5000/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': axios.defaults.headers.common['Authorization']
        },
        body: JSON.stringify({
          question: originalQuestion,
          use_general: true,
          history: history
        })
      });

      // Handle non-2xx responses
      if (!response.ok) {
        const errorData = await response.json();
        if (response.status === 401) {
          logout();
          return;
        }
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let aiMessage = { isAi: true, content: '', sources: [] };

      // Add initial empty message
      setSessions(prev => prev.map(s =>
        s.id === currentSessionId
          ? { ...s, messages: [...s.messages, aiMessage] }
          : s
      ));

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.sources) aiMessage.sources = data.sources;
              if (data.text) aiMessage.content += data.text;

              setSessions(prev => prev.map(s =>
                s.id === currentSessionId
                  ? {
                    ...s,
                    messages: s.messages.map((m, idx) =>
                      idx === s.messages.length - 1 ? { ...aiMessage } : m
                    )
                  }
                  : s
              ));
            } catch (e) {
              console.error("Error parsing stream:", e);
            }
          }
        }
      }

    } catch (error) {
      console.error("General AI Error:", error);

      // Handle 401
      if (error.message && error.message.includes('401')) {
        logout();
        return;
      }

      const errorMsg = error.message || "Sorry, connection error.";
      const errorMessage = { isAi: true, content: `Error: ${errorMsg}` };

      setSessions(prev => prev.map(s =>
        s.id === currentSessionId
          ? { ...s, messages: [...s.messages, errorMessage] }
          : s
      ));
    } finally {
      setIsLoading(false);
    }
  };

  const processAiResponse = (response, updatedMessages) => {
    const { answer, sources } = response.data;
    // Check for the specific phrase we added in rag_gemini.py
    // "I cannot find the answer in the provided document"
    const isNotFound = answer.includes("I cannot find the answer in the provided document");

    const aiMessage = {
      isAi: true,
      content: answer,
      sources: sources || [],
      canFallback: isNotFound,
      originalQuestion: updatedMessages[updatedMessages.length - 1].content // The last user message
    };
    return aiMessage;
  };

  const handleSendMessage = async (message) => {
    const updatedMessages = [...currentSession.messages, { isAi: false, content: message }];

    setSessions(prev => prev.map(s =>
      s.id === currentSessionId
        ? { ...s, messages: updatedMessages, title: s.messages.length === 0 ? message.slice(0, 30) : s.title }
        : s
    ));

    setIsLoading(true);

    try {
      // Prepare history (last 10 messages) including the new user message
      const history = [...currentSession.messages, { isAi: false, content: message }]
        .slice(-10) // Limit context window
        .map(m => ({ isAi: m.isAi, content: m.content }));

      // Use fetch instead of axios for streaming
      const response = await fetch('http://localhost:5000/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': axios.defaults.headers.common['Authorization'] // Ensure token is passed
        },
        body: JSON.stringify({
          question: message,
          history: history
        })
      });

      // Handle non-2xx responses
      if (!response.ok) {
        const errorData = await response.json();
        if (response.status === 401) {
          logout();
          return;
        }
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let aiMessage = { isAi: true, content: '', sources: [], canFallback: false, originalQuestion: message };

      // Initialize message in UI
      setSessions(prev => prev.map(s =>
        s.id === currentSessionId
          ? { ...s, messages: [...updatedMessages, aiMessage] }
          : s
      ));

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));

              if (data.error) {
                throw new Error(data.error);
              }

              if (data.sources) {
                aiMessage.sources = data.sources;
              }

              if (data.text) {
                aiMessage.content += data.text;

                // Check for fallback phrase dynamically
                if (aiMessage.content.includes("I cannot find the answer in the provided document")) {
                  aiMessage.canFallback = true;
                }
              }

              // Update UI with new chunk
              setSessions(prev => prev.map(s =>
                s.id === currentSessionId
                  ? {
                    ...s,
                    messages: s.messages.map((m, idx) =>
                      idx === s.messages.length - 1 ? { ...aiMessage } : m
                    )
                  }
                  : s
              ));
            } catch (e) {
              console.error("Error parsing stream:", e);
            }
          }
        }
      }

      if (!hasHistory && updatedMessages.length === 1) {
        setIsSidebarOpen(true);
      }

    } catch (error) {
      console.error("Chat Error:", error);

      if (error.response?.status === 401) {
        logout();
        return;
      }

      const errorMsg = error.response?.data?.error || error.message || "Sorry, connection error.";
      const errorMessage = { isAi: true, content: `Error: ${errorMsg}` };
      setSessions(prev => prev.map(s =>
        s.id === currentSessionId
          ? { ...s, messages: [...updatedMessages, errorMessage] }
          : s
      ));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-gray-950 min-h-screen flex">
      <Sidebar
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={setCurrentSessionId}
        onNewChat={handleNewChat}
        onDeleteSession={deleteSession}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        user={user}
        onLogout={logout}
        documents={documents}
        currentDocId={currentDocId}
        onSelectDocument={setCurrentDocId}
      />
      <div className="flex-1 w-full md:w-auto">
        <ChatInterface
          messages={currentSession?.messages || []}
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
          onResetUpload={() => setIsUploaded(false)}
          onUploadSuccess={handleUploadSuccess}
          onUseGeneralAI={handleUseGeneralAI}
          isPdfLoaded={isUploaded}
        />
      </div>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <ChatLayout />
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
