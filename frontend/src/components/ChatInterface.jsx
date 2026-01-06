import React, { useState, useRef, useEffect } from 'react';
import Message from './Message';
import { Send, Loader2, Sparkles, Menu, FileUp, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import clsx from 'clsx';

const ChatInterface = ({ messages, onSendMessage, isLoading, onToggleSidebar, onResetUpload, onUploadSuccess, onUseGeneralAI, isPdfLoaded }) => {
    const [input, setInput] = useState("");
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const messagesEndRef = useRef(null);
    const fileInputRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setIsDragging(true);
        } else if (e.type === "dragleave") {
            setIsDragging(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleUpload(e.dataTransfer.files[0]);
        }
    };

    const handleFileSelect = (e) => {
        if (e.target.files && e.target.files[0]) {
            handleUpload(e.target.files[0]);
        }
    };

    const [uploadStatus, setUploadStatus] = useState(null); // { type: 'success' | 'error', message: '' }

    const clearStatus = () => {
        if (uploadStatus) setUploadStatus(null);
    };

    useEffect(() => {
        if (uploadStatus?.type === 'success') {
            const timer = setTimeout(() => {
                setUploadStatus(null);
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [uploadStatus]);

    const handleUpload = async (file) => {
        if (file.type !== "application/pdf") {
            setUploadStatus({ type: 'error', message: "Please upload a valid PDF file." });
            return;
        }

        setIsUploading(true);
        setUploadStatus(null);

        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await axios.post('http://localhost:5000/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setUploadStatus({ type: 'success', message: "PDF uploaded successfully!" });
            if (onResetUpload) onResetUpload();
            if (onUploadSuccess) onUploadSuccess(response.data);
            // window.location.reload(); // Removed reload to show message
        } catch (error) {
            console.error("Upload failed", error);
            setUploadStatus({ type: 'error', message: "Upload failed. Please try again." });
        } finally {
            setIsUploading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!input.trim() || isLoading || isUploading) return;

        const message = input.trim();
        setInput("");
        onSendMessage(message);
    };

    // Determine if we should show the empty state (New Chat)
    const showEmptyState = messages.length === 0;

    return (
        <div
            className="flex flex-col h-screen bg-gray-950 text-gray-100 font-sans selection:bg-purple-500/30 relative"
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
        >
            {/* Drag Overlay */}
            <AnimatePresence>
                {isDragging && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 z-50 bg-purple-900/90 backdrop-blur-sm flex flex-col items-center justify-center border-2 border-dashed border-white/20 m-4 rounded-3xl"
                    >
                        <FileUp size={64} className="text-white mb-4 animate-bounce" />
                        <h2 className="text-3xl font-bold text-white">Drop PDF to Upload</h2>
                        <p className="text-gray-300 mt-2">This will replace the current document</p>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Upload Status Overlay */}
            <AnimatePresence>
                {uploadStatus && (
                    <motion.div
                        initial={{ opacity: 0, y: -20, x: '-50%' }}
                        animate={{ opacity: 1, y: 0, x: '-50%' }}
                        exit={{ opacity: 0, y: -20, x: '-50%' }}
                        className={clsx(
                            "absolute top-24 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl shadow-2xl backdrop-blur-md border flex items-center gap-3",
                            uploadStatus.type === 'success'
                                ? "bg-green-500/10 border-green-500/20 text-green-400"
                                : "bg-red-500/10 border-red-500/20 text-red-400"
                        )}
                    >
                        {uploadStatus.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                        <span className="font-medium">{uploadStatus.message}</span>
                        <button onClick={clearStatus} className="ml-2 opacity-50 hover:opacity-100">×</button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Uploading Overlay */}
            <AnimatePresence>
                {isUploading && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center"
                    >
                        <Loader2 size={64} className="text-purple-400 animate-spin mb-4" />
                        <h2 className="text-2xl font-bold text-white">Processing Document...</h2>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Header */}
            <header className="flex-none p-6 border-b border-white/10 bg-gray-900/50 backdrop-blur-md sticky top-0 z-10">
                <div className="max-w-4xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button onClick={onToggleSidebar} className="p-2 text-gray-400 hover:text-white transition-colors">
                            <Menu size={20} />
                        </button>
                        <div className="p-2 bg-gradient-to-tr from-purple-600 to-blue-600 rounded-lg shadow-lg shadow-purple-900/20">
                            <Sparkles className="text-white" size={24} />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                                PDF Chat Assistant
                            </h1>
                            <p className="text-xs text-gray-500 font-medium tracking-wide uppercase">RAG Powered</p>
                        </div>
                    </div>

                    {/* Header Upload Button (Hidden in Empty State or if loading) */}
                    <div>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileSelect}
                            accept=".pdf"
                            className="hidden"
                        />
                        {(!showEmptyState || isPdfLoaded) && (
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white rounded-lg transition-colors border border-white/5 text-sm font-medium"
                            >
                                <FileUp size={16} />
                                <span className="hidden sm:inline">Upload PDF</span>
                            </button>
                        )}
                    </div>
                </div>
            </header>

            {/* Chat Area */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scroll-smooth relative">
                {showEmptyState ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="max-w-md w-full"
                        >
                            <div className="w-20 h-20 bg-gradient-to-tr from-purple-600 to-blue-600 rounded-3xl mx-auto flex items-center justify-center shadow-2xl shadow-purple-900/30 mb-8">
                                <Sparkles className="text-white" size={40} />
                            </div>
                            <h2 className="text-3xl font-bold text-white mb-4">
                                {isPdfLoaded ? "Analysis Ready" : "Welcome to PDF Chat"}
                            </h2>
                            <p className="text-gray-400 mb-10 text-lg">
                                {isPdfLoaded
                                    ? "Ask a question below to start chatting about your document."
                                    : "Upload a PDF document to get started."}
                            </p>

                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="group relative w-full flex flex-col items-center justify-center gap-4 p-8 rounded-3xl border-2 border-dashed border-white/10 hover:border-purple-500/50 hover:bg-white/5 transition-all duration-300 cursor-pointer"
                            >
                                <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                                    <FileUp size={32} className="text-purple-400" />
                                </div>
                                <div>
                                    <span className="text-lg font-semibold text-white block mb-1">Upload a PDF</span>
                                    <span className="text-sm text-gray-500">Click or drag & drop here</span>
                                </div>
                            </button>
                        </motion.div>
                    </div>
                ) : (
                    <div className="max-w-4xl mx-auto space-y-6 pb-4">
                        <AnimatePresence mode='popLayout'>
                            {messages.map((msg, idx) => (
                                <Message key={idx} {...msg} onUseGeneralAI={onUseGeneralAI} />
                            ))}
                        </AnimatePresence>

                        {/* Loading Indicator */}
                        {isLoading && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                className="flex items-center gap-3 text-gray-400 text-sm p-4 bg-white/5 rounded-xl w-fit border border-white/5"
                            >
                                <Loader2 className="animate-spin text-purple-400" size={18} />
                                <span className="animate-pulse">Analyzing document...</span>
                            </motion.div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                )}
            </div>

            {/* Input Area */}
            <div className="flex-none p-4 md:p-6 bg-gray-900/80 backdrop-blur-lg border-t border-white/10">
                <div className="max-w-4xl mx-auto">
                    <form onSubmit={handleSubmit} className="relative group">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder={isPdfLoaded ? "Ask a question about your PDF..." : "Upload a PDF to start chatting..."}
                            className="w-full bg-black/40 border border-white/10 rounded-2xl py-4 pl-6 pr-16 text-white focus:outline-none focus:border-purple-500/50 focus:ring-2 focus:ring-purple-500/20 transition-all placeholder:text-gray-600 shadow-xl"
                            disabled={isLoading || !isPdfLoaded}
                        />
                        <button
                            type="submit"
                            disabled={!input.trim() || isLoading || !isPdfLoaded}
                            className="absolute right-2 top-2 bottom-2 aspect-square flex items-center justify-center bg-gradient-to-tr from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all text-white shadow-lg shadow-purple-900/20 group-focus-within:shadow-purple-500/20"
                        >
                            <Send size={20} />
                        </button>
                    </form>
                    <p className="text-center text-xs text-gray-600 mt-3">
                        AI can make mistakes. Please verify important information.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ChatInterface;
