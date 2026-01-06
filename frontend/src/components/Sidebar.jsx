import React from 'react';
import { MessageSquare, Plus, Trash2, Menu, X } from 'lucide-react';
import clsx from 'clsx';
import { motion, AnimatePresence } from 'framer-motion';

const Sidebar = ({ sessions, currentSessionId, onSelectSession, onNewChat, onDeleteSession, isOpen, onClose, user, onLogout, documents, currentDocId, onSelectDocument }) => {
    return (
        <>
            {/* Mobile Overlay */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden"
                    />
                )}
            </AnimatePresence>

            {/* Sidebar Container */}
            <motion.div
                initial={false}
                animate={{
                    width: isOpen ? 288 : 0,
                }}
                className={clsx(
                    "fixed inset-y-0 left-0 z-50 bg-gray-900 border-r border-white/10 md:relative overflow-hidden",
                    "shadow-xl md:shadow-none"
                )}
                style={{ width: isOpen ? '18rem' : '0' }}
            >
                <div className="w-72 flex flex-col h-full p-4">
                    {/* Document List */}
                    <div className="mb-6">
                        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-2">
                            Documents
                        </h3>
                        <div className="space-y-1">
                            {documents && documents.map((doc) => (
                                <button
                                    key={doc.id}
                                    onClick={() => onSelectDocument(doc.id)}
                                    className={clsx(
                                        "w-full text-left px-3 py-2 rounded-lg text-sm transition-colors truncate flex items-center gap-2",
                                        currentDocId === doc.id
                                            ? "bg-blue-600/20 text-blue-400 border border-blue-600/20"
                                            : "text-gray-400 hover:bg-white/5 hover:text-gray-300"
                                    )}
                                >
                                    <span className="truncate">{doc.filename}</span>
                                    {currentDocId === doc.id && <div className="w-1.5 h-1.5 rounded-full bg-blue-400 ml-auto" />}
                                </button>
                            ))}
                            {(!documents || documents.length === 0) && (
                                <div className="text-xs text-gray-600 px-2 italic">No PDFs uploaded</div>
                            )}
                        </div>
                    </div>

                    <div className="h-px bg-white/10 mb-6" />

                    {/* Chat History Header */}
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                            Chat History
                        </h2>
                        {/* New Chat Button (Small) */}
                        <button
                            onClick={() => {
                                onNewChat();
                                if (window.innerWidth < 768) onClose();
                            }}
                            className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-gray-300 hover:text-white transition-colors"
                            title="New Chat"
                        >
                            <Plus size={18} />
                        </button>
                    </div>

                    {/* Session List */}
                    <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                        {sessions.map((session) => (
                            <div
                                key={session.id}
                                className={clsx(
                                    "group flex items-center gap-3 w-full px-3 py-3 rounded-lg cursor-pointer transition-all",
                                    currentSessionId === session.id
                                        ? "bg-white/10 text-white shadow-md border border-white/5"
                                        : "text-gray-400 hover:bg-white/5 hover:text-gray-200"
                                )}
                                onClick={() => {
                                    onSelectSession(session.id);
                                    if (window.innerWidth < 768) onClose();
                                }}
                            >
                                <MessageSquare size={18} />
                                <span className="flex-1 truncate text-sm">{session.title}</span>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onDeleteSession(session.id);
                                    }}
                                    className="opacity-0 group-hover:opacity-100 p-1.5 text-gray-500 hover:text-red-400 hover:bg-white/5 rounded-md transition-all"
                                    title="Delete chat"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        ))}

                        {sessions.length === 0 && (
                            <div className="text-center text-gray-600 text-sm py-10">
                                No open chats
                            </div>
                        )}
                    </div>

                    {/* User Profile / Footer */}
                    <div className="mt-4 pt-4 border-t border-white/10">
                        <div className="flex items-center gap-3 px-2">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-500 to-blue-500 flex items-center justify-center text-sm font-bold text-white uppercase">
                                {user?.username?.charAt(0) || 'U'}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-white truncate">{user?.username || 'User'}</p>
                                <button onClick={onLogout} className="text-xs text-red-400 hover:text-red-300 transition-colors">
                                    Log out
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>
        </>
    );
};

export default Sidebar;
