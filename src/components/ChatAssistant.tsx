import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Send, 
  Sparkles, 
  Bot, 
  User, 
  ArrowRight, 
  ShieldAlert, 
  Terminal, 
  HelpCircle,
  CheckCircle,
  AlertTriangle,
  RotateCcw,
  RefreshCw,
  Copy
} from "lucide-react";
import Markdown from "react-markdown";
import { Message, UserSkillLevel } from "../types";

interface ChatAssistantProps {
  userLevel: UserSkillLevel;
  setUserLevel: (level: UserSkillLevel) => void;
}

const STARTER_PROMPTS: Record<UserSkillLevel, { label: string; text: string }[]> = {
  beginner: [
    { label: "Password Strength", text: "How do hackers crack passwords step-by-step, and what makes a password truly secure?" },
    { label: "Explain SQL Injection", text: "Explain SQL Injection in simple terms with an everyday analogy." },
    { label: "Phishing Prevention", text: "What is phishing and social engineering, and what are the key red flags to look for?" },
  ],
  intermediate: [
    { label: "Secure Express Backend", text: "Show me how to secure an Express JS backend using helmet headers and write a brief guide." },
    { label: "Bcrypt Hashing", text: "Write a safe function to hash and verify passwords in Node.js using bcrypt with comments." },
    { label: "CORS Protection", text: "How does Cross-Origin Resource Sharing (CORS) work and what are secure configurations for Express?" },
  ],
  advanced: [
    { label: "JWT Review Checklist", text: "Draft a secure code review checklist for JWT-based authentication in modern web apps." },
    { label: "Prototype Pollution", text: "What are the security implications of Prototype Pollution in JavaScript and how do we prevent it?" },
    { label: "Secure Parameterization", text: "Explain how a SQL Injection exploit works at the database query execution level and write a secure parameterized query in Postgres." },
  ],
};

// --- Custom Markdown Subcomponents for Premium Presentation ---

function CodeBlock({ children, className, ...props }: any) {
  const match = /language-(\w+)/.exec(className || "");
  const codeString = String(children).replace(/\n$/, "");
  const [copied, setCopied] = useState(false);
  
  const handleCopy = () => {
    navigator.clipboard.writeText(codeString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return match ? (
    <div className="relative my-4 rounded-lg overflow-hidden border border-[#222] bg-[#050505] font-mono text-xs shadow-lg">
      <div className="flex items-center justify-between px-4 py-2 bg-[#0A0A0A] border-b border-[#222] text-gray-400 select-none">
        <span className="text-[10px] font-mono tracking-wider uppercase text-[#00FF41]">
          {match[1]}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-[10px] hover:text-[#00FF41] transition-colors cursor-pointer"
        >
          <Copy className="h-3 w-3" />
          <span>{copied ? "COPIED" : "COPY"}</span>
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-cyan-400 max-w-full font-mono">
        <code className={className} {...props}>
          {children}
        </code>
      </pre>
    </div>
  ) : (
    <code className="px-1.5 py-0.5 bg-[#111] text-[#00FF41] rounded font-mono text-xs border border-[#222]" {...props}>
      {children}
    </code>
  );
}

function TableComponent({ children }: any) {
  return (
    <div className="overflow-x-auto my-4 rounded-lg border border-[#222]">
      <table className="min-w-full divide-y divide-[#222] text-xs text-gray-300 font-sans">
        {children}
      </table>
    </div>
  );
}

function TableHeaderComponent({ children }: any) {
  return <thead className="bg-[#0A0A0A] font-mono text-[10px] text-[#00FF41] tracking-wider text-left uppercase">{children}</thead>;
}

function TableBodyComponent({ children }: any) {
  return <tbody className="divide-y divide-[#222] bg-[#050505]/40">{children}</tbody>;
}

function TableRowComponent({ children }: any) {
  return <tr className="hover:bg-[#111]/30 transition-colors">{children}</tr>;
}

function TableCellComponent({ children }: any) {
  return <td className="px-4 py-2.5 text-left align-middle">{children}</td>;
}

function Heading1Component({ children }: any) {
  return <h1 className="text-sm font-mono font-bold text-white uppercase tracking-wider mt-5 mb-2.5 border-b border-[#222] pb-1">{children}</h1>;
}

function Heading2Component({ children }: any) {
  return <h2 className="text-xs font-mono font-semibold text-[#00FF41] uppercase tracking-wider mt-4 mb-2">{children}</h2>;
}

function Heading3Component({ children }: any) {
  return <h3 className="text-[11px] font-mono font-semibold text-cyan-400 uppercase tracking-wide mt-3.5 mb-1.5">{children}</h3>;
}

function BulletListComponent({ children }: any) {
  return <ul className="list-disc pl-5 my-2.5 space-y-1.5 text-gray-300 font-sans text-xs">{children}</ul>;
}

function NumberedListComponent({ children }: any) {
  return <ol className="list-decimal pl-5 my-2.5 space-y-1.5 text-gray-300 font-sans text-xs">{children}</ol>;
}

function LinkComponent({ href, children }: any) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-[#00FF41] hover:underline underline-offset-2 hover:text-cyan-400 transition-colors">
      {children}
    </a>
  );
}

// --- End Custom Markdown Subcomponents ---

export default function ChatAssistant({ userLevel, setUserLevel }: ChatAssistantProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "model",
      text: "Greetings. I am **BLACK_WOLF AI**. \n\nI am configured as an advanced security-conscious SOC assistant. How can I assist with your software engineering, defensive cyber security, or general technology questions today?\n\n*Think Secure. Learn Smart. Build Better.*",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isConfigError, setIsConfigError] = useState(false);
  const [retryCount, setRetryCount] = useState<number>(0);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Unified Request Dispatcher supporting Automatic Exponential Retry and abort mechanics
  const executeChatRequest = async (conversationHistory: { role: string; text: string }[]) => {
    setErrorMsg(null);
    setIsLoading(true);

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let attempts = 0;
    const maxRetries = 5;
    let success = false;
    let finalBotResponseText = "";

    setRetryCount(0);

    while (attempts < maxRetries && !success) {
      if (controller.signal.aborted) {
        return;
      }

      attempts++;
      if (attempts > 1) {
        setRetryCount(attempts);
        const delay = Math.pow(2, attempts - 2) * 1000 + Math.random() * 200;
        
        try {
          await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(resolve, delay);
            controller.signal.addEventListener("abort", () => {
              clearTimeout(timer);
              reject(new DOMException("Aborted", "AbortError"));
            });
          });
        } catch (abortErr) {
          return;
        }
      }

      if (controller.signal.aborted) {
        return;
      }

      let timeoutId: any;
      try {
        const fetchPromise = fetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messages: conversationHistory,
            userLevel,
          }),
          signal: controller.signal,
        });

        const timeoutPromise = new Promise<never>((_, reject) => {
          timeoutId = setTimeout(() => {
            reject(new Error("TimeoutError"));
          }, 25000);
        });

        const res = await Promise.race([fetchPromise, timeoutPromise]);
        clearTimeout(timeoutId);

        if (controller.signal.aborted) {
          return;
        }

        if (!res) {
          throw new Error("InvalidResponse");
        }

        const data = await res.json().catch(() => {
          throw new Error("InvalidJSON");
        });

        if (controller.signal.aborted) {
          return;
        }

        if (!res.ok) {
          if (res.status === 429 || res.status === 503) {
            throw new Error(`StatusError_${res.status}`);
          } else {
            const rawMsg = data?.error || "Server responded with an error.";
            const customErr: any = new Error(rawMsg);
            customErr.isConfigError = !!(data?.isConfigError || rawMsg.includes("GEMINI_API_KEY") || rawMsg.includes("Settings > Secrets"));
            throw customErr;
          }
        }

        if (!data || typeof data.text !== "string") {
          throw new Error("InvalidResponseStructure");
        }

        finalBotResponseText = data.text;
        success = true;

      } catch (err: any) {
        clearTimeout(timeoutId);

        if (controller.signal.aborted || err.name === "AbortError" || err.message === "Aborted") {
          console.log("BLACK_WOLF AI request aborted (newer message sent or user cancelled).");
          return;
        }

        console.error(`BLACK_WOLF AI Core Request Attempt ${attempts} failed:`, err);

        const isRetryable = 
          err.message === "TimeoutError" || 
          err.message === "InvalidResponse" ||
          err.message === "InvalidJSON" ||
          err.message === "InvalidResponseStructure" ||
          err.message?.includes("StatusError_429") || 
          err.message?.includes("StatusError_503") ||
          err.message?.includes("fetch") || 
          err.message?.includes("Failed to fetch") || 
          err.message?.includes("NetworkError");

        if (isRetryable && attempts < maxRetries) {
          console.warn(`Encountered retryable issue. Reconnecting in next backoff...`);
          continue;
        } else {
          if (err.isConfigError) {
            setErrorMsg("Authentication config error detected. Please verify your GEMINI_API_KEY in Settings > Secrets.");
            setIsConfigError(true);
          } else if (attempts >= maxRetries) {
            setErrorMsg("The AI service is temporarily unavailable. Please try again in a few moments.");
          } else {
            setErrorMsg("An unexpected connection issue occurred. Please check your network and try again.");
          }
          break;
        }
      }
    }

    if (success && finalBotResponseText) {
      const botMsg: Message = {
        id: crypto.randomUUID(),
        role: "model",
        text: finalBotResponseText,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, botMsg]);
    }

    setIsLoading(false);
    setRetryCount(0);
    if (abortControllerRef.current === controller) {
      abortControllerRef.current = null;
    }
  };

  const handleSendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;

    setInputText("");

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);

    const conversationHistory = nextMessages.map((msg) => ({
      role: msg.role,
      text: msg.text,
    }));

    await executeChatRequest(conversationHistory);
  };

  const handleNewChat = () => {
    setMessages([
      {
        id: "welcome-new",
        role: "model",
        text: "Greetings. I am **BLACK_WOLF AI**. \n\nI am configured as an advanced security-conscious SOC assistant. How can I assist with your software engineering, defensive cyber security, or general technology questions today?\n\n*Think Secure. Learn Smart. Build Better.*",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
    setErrorMsg(null);
    setInputText("");
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setRetryCount(0);
  };

  const handleClearChat = () => {
    setMessages([]);
    setErrorMsg(null);
    setInputText("");
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setRetryCount(0);
  };

  const handleRegenerateResponse = async () => {
    if (isLoading) return;

    // Locate the latest user message index
    let lastUserIdx = -1;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "user") {
        lastUserIdx = i;
        break;
      }
    }

    if (lastUserIdx === -1) return;

    // Reset messages back to the point of that latest user message (inclusive)
    const cutHistory = messages.slice(0, lastUserIdx + 1);
    setMessages(cutHistory);

    const conversationHistory = cutHistory.map((msg) => ({
      role: msg.role,
      text: msg.text,
    }));

    await executeChatRequest(conversationHistory);
  };

  const handleRegenerateFromMessage = async (msgId: string) => {
    if (isLoading) return;

    const idx = messages.findIndex((m) => m.id === msgId);
    if (idx === -1) return;

    // Find the user message immediately preceding this assistant message
    let lastUserIdx = -1;
    for (let i = idx - 1; i >= 0; i--) {
      if (messages[i].role === "user") {
        lastUserIdx = i;
        break;
      }
    }

    if (lastUserIdx === -1) return;

    // Cut conversation thread back to this exact user message
    const cutHistory = messages.slice(0, lastUserIdx + 1);
    setMessages(cutHistory);

    const conversationHistory = cutHistory.map((msg) => ({
      role: msg.role,
      text: msg.text,
    }));

    await executeChatRequest(conversationHistory);
  };

  return (
    <div className="flex flex-col h-[650px] bg-[#0A0A0A] rounded-xl border border-[#1A1A1A] shadow-2xl overflow-hidden" id="chat-assistant-container">
      {/* Top Controller Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between px-5 py-3.5 bg-[#0E0E0E] border-b border-[#1A1A1A] gap-3" id="chat-header">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#111] border border-[#222] text-[#00FF41]">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-display font-semibold text-white tracking-wide flex items-center gap-2">
              BLACK_WOLF TERMINAL
            </h2>
            <p className="text-[10px] font-mono text-[#00FF41] tracking-wider">ACTIVE THREAD: SECURE_CORE_S1</p>
          </div>
        </div>

        {/* Skill Level Selection */}
        <div className="flex items-center gap-2 bg-[#050505] border border-[#1A1A1A] p-1 rounded-lg">
          <span className="text-[10px] font-mono text-[#555] px-2 uppercase tracking-widest">ASSAY:</span>
          {(["beginner", "intermediate", "advanced"] as UserSkillLevel[]).map((level) => (
            <button
              key={level}
              id={`btn-level-${level}`}
              onClick={() => setUserLevel(level)}
              className={`text-[10px] font-mono px-2.5 py-1 rounded tracking-wider transition-all uppercase cursor-pointer ${
                userLevel === level
                  ? "bg-[#111] text-[#00FF41] border border-[#222]"
                  : "text-[#555] hover:text-[#AAA]"
              }`}
            >
              {level.substring(0, 3)}
            </button>
          ))}
        </div>
      </div>

      {/* Messages Window */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-[#050505]/40 custom-scrollbar" id="chat-messages-window">
        {messages.map((message) => {
          const isBot = message.role === "model";
          return (
            <div
              key={message.id}
              className={`flex gap-3.5 ${isBot ? "justify-start" : "justify-end"}`}
            >
              {isBot && (
                <div className="h-8 w-8 rounded-full bg-[#111] border border-[#222] text-[#00FF41] flex items-center justify-center flex-shrink-0 self-start mt-0.5 shadow">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              
              <div className={`flex flex-col max-w-[85%] ${isBot ? "items-start" : "items-end"}`}>
                <div
                  className={`px-4 py-3 rounded-lg text-[13px] border leading-relaxed relative group/msg ${
                    isBot
                      ? "bg-[#0A0A0A] text-[#BBB] border-[#1A1A1A]"
                      : "bg-[#0F1410]/60 text-white border-[#00FF41]/20 font-mono"
                  }`}
                >
                  {isBot ? (
                    <div className="markdown-body pr-4">
                      <Markdown
                        components={{
                          code: CodeBlock,
                          table: TableComponent,
                          thead: TableHeaderComponent,
                          tbody: TableBodyComponent,
                          tr: TableRowComponent,
                          td: TableCellComponent,
                          h1: Heading1Component,
                          h2: Heading2Component,
                          h3: Heading3Component,
                          ul: BulletListComponent,
                          ol: NumberedListComponent,
                          a: LinkComponent
                        }}
                      >
                        {message.text}
                      </Markdown>

                      {/* Floating Regeneration Controls on Hover (Except Welcome Greetings) */}
                      {message.id !== "welcome" && message.id !== "welcome-reset" && message.id !== "welcome-new" && (
                        <div className="absolute right-2 bottom-2 opacity-0 group-hover/msg:opacity-100 transition-opacity flex gap-1 bg-[#050505] p-1 rounded border border-[#222] select-none shadow">
                          <button
                            onClick={() => handleRegenerateFromMessage(message.id)}
                            disabled={isLoading}
                            title="Regenerate from this message"
                            className="p-1 hover:bg-[#111] text-[#AAA] hover:text-[#00FF41] rounded transition-colors cursor-pointer disabled:opacity-30"
                          >
                            <RefreshCw className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap">{message.text}</p>
                  )}
                </div>
                <span className="text-[9px] font-mono text-[#444] mt-1 px-1">{message.timestamp}</span>
              </div>

              {!isBot && (
                <div className="h-8 w-8 rounded-full bg-[#111] border border-[#222] text-[#AAA] flex items-center justify-center flex-shrink-0 self-start mt-0.5 shadow">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex gap-3.5 justify-start">
            <div className="h-8 w-8 rounded-full bg-[#111] border border-[#222] text-[#00FF41] flex items-center justify-center flex-shrink-0 self-start animate-pulse">
              <Bot className="h-4 w-4" />
            </div>
            <div className="flex flex-col items-start max-w-[85%]">
              {retryCount > 0 ? (
                <div className="bg-[#191102]/60 text-[#F59E0B] border border-[#F59E0B]/30 px-4 py-3.5 rounded-lg text-xs flex flex-col gap-2 shadow-lg max-w-md animate-pulse">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
                    <span className="font-mono font-bold text-[#F59E0B] uppercase tracking-wider text-[10px]">
                      RECONNECTING_CORE
                    </span>
                  </div>
                  <div className="space-y-1 font-mono text-[11px]">
                    <p className="font-semibold text-white">⚠ BLACK_WOLF AI is temporarily busy.</p>
                    <p className="text-gray-400">Automatically reconnecting...</p>
                    <p className="text-[#00FF41] font-bold">Attempt {retryCount} of 5...</p>
                  </div>
                  <div className="w-full bg-[#222] rounded-full h-1 mt-1 overflow-hidden">
                    <div 
                      className="bg-[#F59E0B] h-1 transition-all duration-500"
                      style={{ width: `${(retryCount / 5) * 100}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="bg-[#0A0A0A] text-[#888] border border-[#1A1A1A] px-4 py-3 rounded-lg text-xs flex items-center gap-3">
                  <span className="flex space-x-1">
                    <span className="h-1.5 w-1.5 bg-[#00FF41] rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="h-1.5 w-1.5 bg-[#00FF41] rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="h-1.5 w-1.5 bg-[#00FF41] rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </span>
                  <span className="text-[11px] font-mono tracking-wider">AI core processing...</span>
                </div>
              )}
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="flex gap-3 justify-center p-4 bg-red-950/20 border border-red-900/50 rounded-lg max-w-2xl mx-auto">
            <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <h4 className="text-xs font-semibold text-red-200">CORE OPERATION FAILURE</h4>
              <p className="text-xs text-red-300/90 leading-relaxed">{errorMsg}</p>
              {isConfigError && (
                <div className="mt-2 text-xs bg-slate-950/60 p-2.5 rounded border border-slate-800 text-slate-300 leading-relaxed font-sans">
                  <strong>How to configure API Key:</strong>
                  <ol className="list-decimal pl-4.5 mt-1 space-y-1">
                    <li>Go to the top header / settings menu in AI Studio.</li>
                    <li>Click <strong>Secrets</strong> or <strong>Environment Variables</strong>.</li>
                    <li>Add <strong>GEMINI_API_KEY</strong> with your Google AI Studio API Key.</li>
                  </ol>
                </div>
              )}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Starters Panel */}
      <div className="px-5 py-2.5 bg-[#0E0E0E] border-t border-[#1A1A1A]" id="prompt-starters">
        <p className="text-[9px] font-mono text-[#555] uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Terminal className="h-3 w-3" /> Recommended Prompts ({userLevel}):
        </p>
        <div className="flex flex-wrap gap-2">
          {STARTER_PROMPTS[userLevel].map((prompt, index) => (
            <button
              key={index}
              id={`starter-prompt-${index}`}
              onClick={() => handleSendMessage(prompt.text)}
              disabled={isLoading}
              className="text-[11px] bg-[#111] hover:bg-[#1A1A1A] text-[#AAA] hover:text-[#00FF41] border border-[#222] hover:border-[#00FF41]/30 px-3 py-1.5 rounded transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <span>{prompt.label}</span>
              <ArrowRight className="h-3 w-3 opacity-40" />
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Message Input Bar */}
      <div className="p-4 bg-[#0E0E0E] border-t border-[#1A1A1A] flex flex-col gap-3.5" id="input-container">
        <div className="flex flex-wrap justify-between items-center gap-2 w-full">
          {/* Thread Actions */}
          <div className="flex gap-2">
            <button
              onClick={handleNewChat}
              title="Start New Thread"
              id="btn-new-chat"
              className="px-3 py-1.5 rounded bg-[#111] border border-[#222] text-[#AAA] hover:text-[#00FF41] hover:border-[#00FF41]/30 transition-all flex items-center gap-1.5 text-xs font-mono cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>NEW_CHAT</span>
            </button>

            <button
              onClick={handleClearChat}
              title="Clear Message History Completely"
              id="btn-clear-chat"
              className="px-3 py-1.5 rounded bg-[#111] border border-[#222] text-[#AAA] hover:text-red-400 hover:border-red-500/20 transition-all flex items-center gap-1.5 text-xs font-mono cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>CLEAR_CHAT</span>
            </button>

            <button
              onClick={handleRegenerateResponse}
              disabled={isLoading || !messages.some(m => m.role === "user")}
              title="Regenerate latest response"
              id="btn-regenerate-chat"
              className="px-3 py-1.5 rounded bg-[#111] border border-[#222] text-[#AAA] hover:text-cyan-400 hover:border-cyan-500/20 disabled:opacity-30 transition-all flex items-center gap-1.5 text-xs font-mono cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>REGENERATE</span>
            </button>
          </div>

          <div className="text-[10px] font-mono text-gray-600 uppercase tracking-widest hidden sm:block">
            Secure Core Operational
          </div>
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputText);
          }}
          className="flex gap-2 w-full"
        >
          <input
            type="text"
            value={inputText}
            id="chat-input-text"
            onChange={(e) => setInputText(e.target.value)}
            disabled={isLoading}
            placeholder={`Ask BLACK_WOLF AI a technical question (${userLevel} level)...`}
            className="flex-1 bg-[#050505] text-[#E0E0E0] border border-[#222] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#00FF41] placeholder-[#444] disabled:opacity-50"
          />
          <button
            type="submit"
            id="btn-send-chat"
            disabled={!inputText.trim() || isLoading}
            className="bg-[#111] border border-[#222] px-4 py-2.5 rounded font-mono text-xs font-bold text-[#00FF41] hover:bg-[#1A1A1A] transition-all flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <span className="hidden sm:inline">SEND_CMD</span>
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
