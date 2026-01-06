import React from 'react';
import ReactMarkdown from 'react-markdown';
import { motion } from 'framer-motion';
import { Bot, User, Globe, BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import clsx from 'clsx';
import { useState } from 'react';

const Message = ({ content, isAi, canFallback, originalQuestion, onUseGeneralAI, sources }) => {
    const [showSources, setShowSources] = useState(false);

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={clsx(
                "flex w-full items-start gap-4 p-4 rounded-xl transition-colors",
                isAi ? "bg-white/5 border border-white/10 text-gray-100" : "bg-blue-600 text-white ml-auto max-w-[85%] md:max-w-[75%] flex-row-reverse"
            )}
        >
            <div className={clsx("p-2.5 rounded-full flex-shrink-0 shadow-lg", isAi ? "bg-gray-800" : "bg-blue-500")}>
                {isAi ? <Bot size={18} className="text-purple-400" /> : <User size={18} className="text-white" />}
            </div>
            <div className={clsx("flex-1 overflow-hidden", !isAi && "text-right")}>
                {isAi ? (
                    <div className="prose prose-invert max-w-none text-sm md:text-base leading-relaxed">
                        <ReactMarkdown>{content}</ReactMarkdown>
                    </div>
                ) : (
                    <p className="text-sm md:text-base leading-relaxed whitespace-pre-wrap">{content}</p>
                )}

                {/* Sources Section */}
                {isAi && sources && sources.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-purple-500/20">
                        <button
                            onClick={() => setShowSources(!showSources)}
                            className="flex items-center gap-2 text-xs font-medium text-purple-300 hover:text-purple-200 transition-colors"
                        >
                            <BookOpen size={14} />
                            {sources.length} Sources Found
                            {showSources ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>

                        {showSources && (
                            <div className="mt-3 space-y-2">
                                {sources.map((source, idx) => (
                                    <div key={idx} className="bg-black/20 rounded p-3 text-xs text-gray-300 leading-relaxed border border-white/5">
                                        <div className="font-bold text-purple-400 mb-1">Source {idx + 1}</div>
                                        {source}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Fallback Option */}
                {isAi && canFallback && (
                    <button
                        onClick={() => onUseGeneralAI(originalQuestion)}
                        className="mt-4 flex items-center gap-2 px-4 py-2 bg-purple-600/20 hover:bg-purple-600/40 text-purple-300 hover:text-white rounded-lg transition-all border border-purple-500/20 text-sm font-medium"
                    >
                        <Globe size={16} />
                        Use General Knowledge
                    </button>
                )}
            </div>
        </motion.div>
    );
};

export default Message;
