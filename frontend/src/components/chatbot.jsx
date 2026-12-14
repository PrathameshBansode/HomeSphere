import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

const STARTER_PROMPTS = [
  "What cleaning services do you offer?",
  "How much is AC repair?",
  "Which cities and time slots are available?",
  "How do I cancel a booking?",
];

export default function Chatbot() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hi! I'm the HomeSphere AI Concierge. Ask me about services, pricing, time slots, or bookings.",
      recommendedService: null,
    },
  ]);

  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, isOpen]);

  const sendMessage = async (textOverride) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || loading) return;

    const updatedHistory = messages
      .slice(1)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: updatedHistory,
        }),
      });

      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply || "Sorry, I couldn't process that right now.",
          recommendedService: data.recommendedService || null,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Network error — if our free server just woke up, please try again in a few seconds.",
          recommendedService: null,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans">
      {isOpen && (
        <div className="mb-4 w-[350px] sm:w-[390px] h-[520px] bg-white rounded-3xl shadow-2xl border border-stone-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-teal-950 text-white px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-lg">
                ✨
              </div>
              <div>
                <h3 className="font-bold text-sm leading-tight">HomeSphere Assistant</h3>
                <p className="text-[11px] text-emerald-300">Powered by Live Catalog AI</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-teal-200 hover:text-white p-1 rounded-lg transition-colors"
              aria-label="Close chat"
            >
              ✕
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-stone-50">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-teal-950 text-white rounded-br-sm"
                      : "bg-white text-stone-800 border border-stone-200 rounded-bl-sm shadow-sm"
                  }`}
                >
                  {msg.text}
                </div>

                {/* Grounded Service Card */}
                {msg.recommendedService && (
                  <div className="mt-2 w-[85%] bg-white border border-emerald-200 rounded-2xl p-3.5 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-teal-950 text-sm">
                        {msg.recommendedService.title}
                      </h4>
                      <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg whitespace-nowrap">
                        ₹{msg.recommendedService.price}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-1 line-clamp-2">
                      {msg.recommendedService.shortDesc}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => {
                          setIsOpen(false);
                          navigate(`/services/${msg.recommendedService.id}`);
                        }}
                        className="flex-1 text-xs font-bold py-2 rounded-xl bg-stone-100 text-teal-950 hover:bg-stone-200 transition-colors"
                      >
                        View Details
                      </button>
                      <button
                        onClick={() => {
                          setIsOpen(false);
                          navigate("/checkout", {
                            state: { service: msg.recommendedService },
                          });
                        }}
                        className="flex-1 text-xs font-bold py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                      >
                        Book Now
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {/* Quick Starter Chips */}
            {messages.length === 1 && !loading && (
              <div className="flex flex-wrap gap-2 pt-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => sendMessage(prompt)}
                    className="text-xs bg-white border border-stone-200 text-teal-950 px-3 py-1.5 rounded-full hover:border-emerald-500 hover:bg-emerald-50 transition-all text-left"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div className="flex items-start">
                <div className="bg-white border border-stone-200 px-4 py-2.5 rounded-2xl rounded-bl-sm text-xs text-stone-500 animate-pulse">
                  Checking HomeSphere catalog...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input Bar */}
          <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-stone-200 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about services or prices..."
              className="flex-1 px-4 py-2.5 bg-stone-100 rounded-xl text-sm text-teal-950 outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500/30"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-4 py-2.5 bg-emerald-600 text-white font-bold text-sm rounded-xl hover:bg-emerald-700 disabled:bg-stone-300 transition-colors"
            >
              Send
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-600/30 flex items-center justify-center transition-transform hover:scale-105 ml-auto"
        aria-label="Toggle HomeSphere Assistant"
      >
        {isOpen ? (
          <span className="text-xl font-bold">✕</span>
        ) : (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
        )}
      </button>
    </div>
  );
}