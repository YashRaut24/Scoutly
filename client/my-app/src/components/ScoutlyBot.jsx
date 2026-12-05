import { useContext, useEffect, useRef, useState } from 'react';
import {
  Bot,
  ChevronRight,
  Clock3,
  Crosshair,
  ExternalLink,
  FileText,
  History,
  LayoutGrid,
  ListChecks,
  Loader2,
  Maximize2,
  MessageSquare,
  Minimize2,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { AI_API_URL, BACKEND_API_URL } from '../config';
import './ScoutlyBot.css';

const SUGGESTED_QUESTIONS = [
  {
    icon: Sparkles,
    text: 'What are the key highlights?'
  },
  {
    icon: ListChecks,
    text: 'Summarize the gameplay rules.'
  },
  {
    icon: LayoutGrid,
    text: 'List the different formats.'
  }
];

const toSessionSummary = (session) => {
  const messages = session.messages || [];
  const lastMessage = messages[messages.length - 1];

  return {
    _id: session._id,
    reportId: session.reportId,
    title: session.title,
    updatedAt: session.updatedAt,
    createdAt: session.createdAt,
    messageCount: messages.length,
    lastMessage: lastMessage?.text || ''
  };
};

const formatUpdatedLabel = (value, hasReport) => {
  if (!value) return hasReport ? 'Recently updated' : 'Waiting for report';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return hasReport ? 'Recently updated' : 'Waiting for report';
  }

  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
};

export default function ScoutlyBot({
  isOpen,
  onClose,
  reportContext,
  reportId = null,
  reportTitle = '',
  sourceCount = 0,
  updatedAt = null
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [historyList, setHistoryList] = useState([]);
  const [historyReportId, setHistoryReportId] = useState(reportId);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const messagesEndRef = useRef(null);
  const { token } = useContext(AuthContext);

  useEffect(() => {
    if (isOpen && !showHistory) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen, showHistory]);

  useEffect(() => {
    if (!showHistory || !token || !reportId) {
      return;
    }

    let ignore = false;

    const fetchHistoryList = async () => {
      try {
        const params = new URLSearchParams({ reportId });
        const res = await fetch(`${BACKEND_API_URL}/api/bot/history?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (res.ok && !ignore) {
          const data = await res.json();
          setHistoryReportId(reportId);
          setHistoryList(data);
        }
      } catch (err) {
        if (!ignore) {
          console.error('Failed to load bot history:', err);
        }
      }
    };

    fetchHistoryList();

    return () => {
      ignore = true;
    };
  }, [showHistory, token, reportId]);

  const loadSession = async (sessionId) => {
    try {
      const res = await fetch(`${BACKEND_API_URL}/api/bot/history/${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        const session = await res.json();
        setMessages(session.messages || []);
        setActiveSessionId(session._id);
        setShowHistory(false);
      }
    } catch (err) {
      console.error('Failed to load session:', err);
    }
  };

  const startNewChat = () => {
    setActiveSessionId(null);
    setMessages([]);
    setShowHistory(false);
  };

  const deleteSession = async (e, sessionId) => {
    e.stopPropagation();

    try {
      const res = await fetch(`${BACKEND_API_URL}/api/bot/history/${sessionId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        setHistoryList((prev) => prev.filter((session) => session._id !== sessionId));

        if (activeSessionId === sessionId) {
          startNewChat();
        }
      }
    } catch (err) {
      console.error('Failed to delete session:', err);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();

    const userQuery = input.trim();

    if (!userQuery || isLoading) return;

    if (!reportId) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: 'Open or generate a research report first, then Scoutly Bot can save the chat for that report.',
          isError: true
        }
      ]);
      return;
    }

    if (!token) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: 'Log in first so Scoutly Bot can save this chat to your history.',
          isError: true
        }
      ]);
      return;
    }

    const userMsg = { sender: 'user', text: userQuery };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch(`${AI_API_URL}/api/assistant/explain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportContext: reportContext || 'No report context available.',
          userQuery
        })
      });

      if (!res.ok) throw new Error(`Server returned status ${res.status}`);

      const data = await res.json();
      const botMsg = {
        sender: 'bot',
        text: data.answer,
        citationMap: data.citationMap || {}
      };

      setMessages((prev) => [...prev, botMsg]);

      const saveRes = await fetch(`${BACKEND_API_URL}/api/bot/history/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          reportId,
          sessionId: activeSessionId,
          title: userQuery,
          userMessage: userMsg,
          botMessage: botMsg
        })
      });

      if (saveRes.ok) {
        const savedSession = await saveRes.json();
        const summary = toSessionSummary(savedSession);

        setActiveSessionId(savedSession._id);
        setHistoryReportId(reportId);
        setHistoryList((prev) => {
          const exists = prev.some((item) => item._id === savedSession._id);

          if (exists) {
            return prev.map((item) => (item._id === savedSession._id ? summary : item));
          }

          return [summary, ...prev];
        });
      }
    } catch (err) {
      console.error('Error querying Scoutly Bot:', err);
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: 'An error occurred while processing your request. Please check that backend servers are running.',
          isError: true
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const visibleHistoryList = reportId && historyReportId === reportId ? historyList : [];
  const activeReportTitle = reportTitle || (reportId ? 'Current Report' : 'No Active Report');
  const findingCount = reportContext
    ? Math.max(1, Math.min(12, reportContext.split(/\n{2,}/).filter((chunk) => chunk.trim().length > 40).length))
    : 0;
  const updatedLabel = formatUpdatedLabel(updatedAt, Boolean(reportId));

  if (!isOpen) return null;

  return (
    <aside className={`scoutly-bot-sidebar ${isExpanded ? 'is-expanded' : ''}`}>
      <div className="bot-header">
        <div className="bot-header-left">
          <Bot className="bot-icon" size={21} />
          <span className="bot-title">Scoutly Bot</span>
        </div>

        <div className="bot-header-actions">
          <button
            type="button"
            className={`bot-action-btn ${showHistory ? 'active' : ''}`}
            onClick={() => setShowHistory((prev) => !prev)}
            title="Chat History"
          >
            <History size={16} />
          </button>
          <button
            type="button"
            className="bot-action-btn"
            onClick={startNewChat}
            title="New Chat"
          >
            <Plus size={16} />
          </button>
          <button
            type="button"
            className="bot-action-btn"
            onClick={() => setIsExpanded((prev) => !prev)}
            title={isExpanded ? 'Reduce Panel' : 'Expand Panel'}
          >
            {isExpanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
          <button type="button" className="bot-close-btn" onClick={onClose} title="Close">
            <X size={18} />
          </button>
        </div>
      </div>

      {showHistory ? (
        <div className="bot-history-container">
          <div className="history-header">
            <h4>Report Chat History</h4>
          </div>

          {visibleHistoryList.length === 0 ? (
            <div className="bot-empty-history">No previous chat history found.</div>
          ) : (
            <div className="bot-history-list">
              {visibleHistoryList.map((session) => (
                <div
                  key={session._id}
                  className={`history-card ${activeSessionId === session._id ? 'active' : ''}`}
                  onClick={() => loadSession(session._id)}
                >
                  <MessageSquare size={14} className="history-icon" />
                  <div className="history-info">
                    <span className="history-title">{session.title || 'Chat Session'}</span>
                    <span className="history-date">
                      {new Date(session.updatedAt || session.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="delete-history-btn"
                    onClick={(e) => deleteSession(e, session._id)}
                    title="Delete Chat"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="bot-panel-scroll">
            <section className="bot-context-card">
              <span className="bot-section-eyebrow">Report Context</span>
              <h3>{activeReportTitle}</h3>
              <div className="bot-context-stats">
                <div>
                  <FileText size={17} />
                  <span>{sourceCount} Sources</span>
                </div>
                <div>
                  <Crosshair size={17} />
                  <span>{findingCount} Findings</span>
                </div>
                <div>
                  <Clock3 size={17} />
                  <span>{updatedLabel}</span>
                </div>
              </div>
            </section>

            <section className="suggested-questions">
              <span className="bot-section-eyebrow">Suggested Questions</span>
              <div className="suggestion-list">
                {SUGGESTED_QUESTIONS.map(({ icon: Icon, text }) => (
                  <button
                    type="button"
                    className="suggestion-card"
                    key={text}
                    onClick={() => setInput(text)}
                  >
                    <Icon size={17} />
                    <span>{text}</span>
                    <ChevronRight size={17} />
                  </button>
                ))}
              </div>
            </section>

            {(messages.length > 0 || isLoading) && (
              <div className="bot-messages-container">
                {messages.map((msg, idx) => (
                  <div key={idx} className={`message-row ${msg.sender}`}>
                    <div className={`chat-bubble ${msg.sender} ${msg.isError ? 'error' : ''}`}>
                      <div className="bubble-content">{msg.text}</div>

                      {msg.citationMap && Object.keys(msg.citationMap).length > 0 && (
                        <div className="bot-citations-box">
                          <div className="citations-header">Sources Consulted:</div>
                          <div className="citations-list">
                            {Object.values(msg.citationMap).map((cite, index) => (
                              <a
                                key={index}
                                href={cite.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="citation-link"
                              >
                                <ExternalLink size={11} />
                                <span>{cite.title || cite.url}</span>
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="message-row bot">
                    <div className="thinking-pill">
                      <Loader2 className="spinner" size={14} />
                      <span>Thinking...</span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          <form className="bot-input-form" onSubmit={handleSend}>
            <input
              type="text"
              className="bot-input-field"
              placeholder="Ask a question about this report..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
            />
            <button
              type="submit"
              className="bot-send-btn"
              disabled={isLoading || !input.trim()}
              title="Send"
            >
              <Send size={16} />
            </button>
          </form>

          <div className="bot-online-status">
            <span />
            Scoutly is online
          </div>
        </>
      )}
    </aside>
  );
}
