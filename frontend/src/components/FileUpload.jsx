import React, { useState, useRef } from 'react';
import axios from 'axios';
import { Upload, FileText, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';

const FileUpload = ({ onUploadSuccess }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState(null);
    const fileInputRef = useRef(null);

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
            validateAndSetFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            validateAndSetFile(e.target.files[0]);
        }
    };

    const validateAndSetFile = (selectedFile) => {
        if (selectedFile.type === "application/pdf") {
            setFile(selectedFile);
            setError(null);
        } else {
            setFile(null);
            setError("Please upload a PDF file.");
        }
    };

    const handleUpload = async () => {
        if (!file) return;

        setUploading(true);
        setError(null);

        const formData = new FormData();
        formData.append('file', file);

        try {
            await axios.post('http://localhost:5000/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
            onUploadSuccess();
        } catch (err) {
            console.error(err);
            setError("Failed to upload file. Please try again.");
            setUploading(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen p-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-10">
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent mb-3">
                        Knowledge Base
                    </h1>
                    <p className="text-gray-400">Upload a PDF to start chatting</p>
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={clsx(
                        "relative border-2 border-dashed rounded-2xl p-8 transition-all duration-300 bg-white/5 backdrop-blur-xl",
                        isDragging ? "border-purple-500 bg-purple-500/10" : "border-white/10 hover:border-white/20",
                        error ? "border-red-500/50" : ""
                    )}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                >
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf"
                        className="hidden"
                        onChange={handleChange}
                    />

                    <div className="flex flex-col items-center justify-center gap-4 text-center">
                        <AnimatePresence mode='wait'>
                            {file ? (
                                <motion.div
                                    key="file-selected"
                                    initial={{ scale: 0.8, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    className="p-4 bg-purple-500/20 rounded-full mb-2"
                                >
                                    <FileText size={48} className="text-purple-400" />
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="idle"
                                    initial={{ scale: 0.8, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    className="p-4 bg-gray-800 rounded-full mb-2"
                                >
                                    <Upload size={48} className="text-gray-400" />
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div>
                            {file ? (
                                <div className="space-y-1">
                                    <p className="text-lg font-medium text-white break-all line-clamp-1">{file.name}</p>
                                    <p className="text-sm text-gray-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                                </div>
                            ) : (
                                <div className="space-y-1">
                                    <p className="text-lg font-medium text-white">Drop your PDF here</p>
                                    <p className="text-sm text-gray-400">or <button onClick={() => fileInputRef.current?.click()} className="text-purple-400 hover:text-purple-300 font-medium underline-offset-2 hover:underline">browse files</button></p>
                                </div>
                            )}
                        </div>

                        {error && (
                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="flex items-center gap-2 text-red-400 text-sm mt-2">
                                <AlertCircle size={16} />
                                <span>{error}</span>
                            </motion.div>
                        )}

                        {file && !uploading && (
                            <motion.button
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                onClick={handleUpload}
                                className="mt-6 w-full py-3 px-4 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-xl font-medium shadow-lg shadow-purple-900/20 transition-all active:scale-95 flex items-center justify-center gap-2"
                            >
                                Start Analysis
                            </motion.button>
                        )}

                        {uploading && (
                            <div className="mt-6 w-full py-3 px-4 bg-white/5 text-gray-300 rounded-xl font-medium flex items-center justify-center gap-3 cursor-wait">
                                <Loader2 className="animate-spin text-purple-400" size={20} />
                                <span>Processing Document...</span>
                            </div>
                        )}
                    </div>
                </motion.div>

                <p className="text-center text-xs text-gray-600 mt-8">
                    Supported format: PDF only. Maximum file size: 10MB.
                </p>
            </div>
        </div>
    );
};

export default FileUpload;
