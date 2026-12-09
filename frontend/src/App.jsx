import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import { MessageCircle, Search, Send, LogOut, Users, UserRound, Plus, CheckCheck, Paperclip, Smile, MoreVertical } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const client = axios.create({ baseURL: `${API}/api` });
const initials = (name = "?") => name.split(" ").map(x => x[0]).slice(0, 2).join("").toUpperCase();

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("cj_token") || "");
  const [me, setMe] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", username: "", email: "", password: "" });
  const [authError, setAuthError] = useState("");
  const [chats, setChats] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [draft, setDraft] = useState("");
  const [online, setOnline] = useState({});
  const [typing, setTyping] = useState(false);
  const [loading, setLoading] = useState(false);
  const socketRef = useRef(null);
  const bottomRef = useRef(null);
  const activeRef = useRef(null);
  activeRef.current = active;

  const api = useMemo(() => {
    const instance = axios.create({ baseURL: `${API}/api`, headers: { Authorization: `Bearer ${token}` } });
    return instance;
  }, [token]);

  useEffect(() => {
    if (!token) return;
    api.get("/auth/me").then(r => setMe(r.data.user)).catch(() => logout());
  }, [token]);

  useEffect(() => {
    if (!token || !me) return;
    api.get("/chats").then(r => setChats(r.data.conversations)).catch(() => {});
    const socket = io(API, { auth: { token } });
    socketRef.current = socket;
    socket.on("presence:update", ({ userId, online: isOnline }) => setOnline(p => ({ ...p, [userId]: isOnline })));
    socket.on("message:new", message => {
      if (String(activeRef.current?._id) === String(message.conversation)) {
        setMessages(prev => prev.some(m => m._id === message._id) ? prev : [...prev, message]);
      }
    });
    socket.on("chat:updated", () => api.get("/chats").then(r => setChats(r.data.conversations)));
    socket.on("typing:update", ({ conversationId, typing: isTyping, userId }) => {
      if (String(activeRef.current?._id) === String(conversationId) && userId !== me.id) setTyping(isTyping);
    });
    return () => socket.disconnect();
  }, [token, me?.id]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, active]);

  useEffect(() => {
    if (!token || query.trim().length < 2) { setResults([]); return; }
    const timer = setTimeout(() => api.get(`/users/search?q=${encodeURIComponent(query)}`).then(r => setResults(r.data.users)).catch(() => {}), 250);
    return () => clearTimeout(timer);
  }, [query, token]);

  function logout() {
    localStorage.removeItem("cj_token"); setToken(""); setMe(null); setChats([]); setActive(null); setMessages([]);
  }

  async function submitAuth(e) {
    e.preventDefault(); setAuthError(""); setLoading(true);
    try {
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const { data } = await axios.post(`${API}/api${endpoint}`, authForm);
      localStorage.setItem("cj_token", data.token); setToken(data.token); setMe(data.user);
    } catch (e) { setAuthError(e.response?.data?.message || "Unable to connect. Check that the backend is running."); }
    finally { setLoading(false); }
  }

  async function openUser(user) {
    try {
      const { data } = await api.post(`/chats/with/${user._id}`);
      setActive(data.conversation); setQuery(""); setResults([]);
      socketRef.current?.emit("conversation:join", data.conversation._id);
      const history = await api.get(`/chats/${data.conversation._id}/messages`);
      setMessages(history.data.messages);
    } catch { alert("Could not open this conversation."); }
  }

  async function openChat(conversation) {
    setActive(conversation); setTyping(false);
    socketRef.current?.emit("conversation:join", conversation._id);
    const { data } = await api.get(`/chats/${conversation._id}/messages`);
    setMessages(data.messages);
  }

  function sendMessage(e) {
    e.preventDefault();
    if (!draft.trim() || !active) return;
    const text = draft; setDraft("");
    socketRef.current?.emit("message:send", { conversationId: active._id, text }, response => {
      if (response?.error) { setDraft(text); alert(response.error); }
      else if (response?.message) setMessages(prev => prev.some(m => m._id === response.message._id) ? prev : [...prev, response.message]);
    });
    socketRef.current?.emit("typing:stop", { conversationId: active._id });
  }

  function handleDraft(value) {
    setDraft(value);
    if (active) {
      socketRef.current?.emit(value ? "typing:start" : "typing:stop", { conversationId: active._id });
    }
  }

  if (!token || !me) return <div className="auth-page">
    <div className="auth-art"><div className="brand-mark">CJ</div><div className="art-copy"><span className="eyebrow">A little closer, every day</span><h1>Connections<br/>that matter.</h1><p>Meet, message and share moments with the people who make life special.</p><div className="bubble-stack"><span>Hey! How are you? 👋</span><span>Doing great! 💙</span></div></div><div className="art-footer">CJ · CONNECTS JODI</div></div>
    <form className="auth-card" onSubmit={submitAuth}>
      <div className="mini-brand"><span className="brand-mark small">CJ</span><span>Connects <b>Jodi</b></span></div>
      <p className="eyebrow blue">{authMode === "login" ? "WELCOME BACK" : "JOIN THE COMMUNITY"}</p>
      <h2>{authMode === "login" ? "Sign in to CJ" : "Create your account"}</h2>
      <p className="muted">Stay close to the people who matter.</p>
      {authMode === "register" && <><label>Full name</label><input required placeholder="Your name" value={authForm.name} onChange={e => setAuthForm({...authForm,name:e.target.value})}/><label>Username</label><input required placeholder="e.g. jeevan_01" value={authForm.username} onChange={e => setAuthForm({...authForm,username:e.target.value})}/></>}
      <label>Email address</label><input type="email" required placeholder="you@example.com" value={authForm.email} onChange={e => setAuthForm({...authForm,email:e.target.value})}/>
      <label>Password</label><input type="password" required minLength="8" placeholder="At least 8 characters" value={authForm.password} onChange={e => setAuthForm({...authForm,password:e.target.value})}/>
      {authError && <div className="error">{authError}</div>}
      <button className="primary full" disabled={loading}>{loading ? "Please wait…" : authMode === "login" ? "Sign in" : "Create account"} <span>→</span></button>
      <p className="switch-auth">{authMode === "login" ? "New to CJ?" : "Already have an account?"} <button type="button" onClick={() => {setAuthMode(authMode === "login" ? "register" : "login");setAuthError("");}}>{authMode === "login" ? "Create account" : "Sign in"}</button></p>
      <p className="tiny-note">Starter authentication uses email and password. Mobile OTP needs an SMS provider configuration.</p>
    </form>
  </div>;

  const other = (conversation) => conversation.participants?.find(p => String(p._id) !== me.id && String(p._id) !== String(me.id)) || conversation.participants?.find(p => p.username !== me.username);
  return <div className="app-shell">
    <aside className="rail">
      <div className="brand-mark">CJ</div><div className="rail-active"><MessageCircle size={21}/></div><button title="Contacts"><Users size={21}/></button><button title="Profile"><UserRound size={21}/></button><div className="rail-spacer"/><button title="Sign out" onClick={logout}><LogOut size={20}/></button>
    </aside>
    <section className="sidebar">
      <header className="side-header"><div><span className="eyebrow blue">YOUR SPACE</span><h2>Messages<span className="blue-dot">.</span></h2></div><button className="icon-button" title="New conversation"><Plus size={20}/></button></header>
      <div className="me-card"><div className="avatar me-avatar">{initials(me.name)}</div><div className="user-meta"><b>{me.name}</b><span>@{me.username}</span></div><span className="online-dot"/></div>
      <div className="search-box"><Search size={17}/><input placeholder="Search people or username…" value={query} onChange={e => setQuery(e.target.value)}/></div>
      {results.length > 0 && <div className="search-results"><p className="section-label">PEOPLE</p>{results.map(u=><button className="person-result" key={u._id} onClick={()=>openUser(u)}><div className="avatar">{initials(u.name)}</div><div><b>{u.name}</b><span>@{u.username}</span></div><Plus size={16}/></button>)}</div>}
      <div className="chat-heading"><span className="section-label">RECENT CHATS</span><span>{chats.length}</span></div>
      <div className="chat-list">{chats.map(c=>{const u=other(c);return <button key={c._id} className={`chat-row ${active?._id===c._id?"selected":""}`} onClick={()=>openChat(c)}><div className="avatar">{initials(u?.name || "CJ")}<i className={online[String(u?._id)]?"online-dot":"offline-dot"}/></div><div className="chat-row-main"><div className="chat-row-top"><b>{u?.name || "CJ user"}</b><time>{c.lastMessage?new Date(c.lastMessage.createdAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):""}</time></div><p>{c.lastMessage?.text || "Start a conversation"}</p></div></button>})}
        {chats.length===0 && <div className="empty-chats"><div className="empty-icon"><MessageCircle/></div><b>Your conversations start here</b><p>Search for a person above to send your first message.</p></div>}
      </div>
      <div className="sidebar-bottom"><span className="status-pulse"/> All systems connected <span className="version">CJ BETA</span></div>
    </section>
    <main className="conversation">
      {active ? <><header className="conversation-header"><div className="avatar large">{initials(other(active)?.name || "CJ")}</div><div className="header-person"><b>{other(active)?.name || "CJ user"}</b><span>{online[String(other(active)?._id)] ? "● Online" : "Connect and say hello"}</span></div><div className="header-actions"><button className="icon-button"><Search size={19}/></button><button className="icon-button"><MoreVertical size={19}/></button></div></header>
        <div className="chat-background"><div className="date-pill">YOUR CONVERSATION</div>{messages.map(m=>{const mine=String(m.sender?._id)===String(me.id);return <div key={m._id} className={`message-line ${mine?"mine":""}`}><div className="message-bubble">{!mine&&<span className="sender-name">{m.sender?.name}</span>}<p>{m.text}</p><div className="message-time">{new Date(m.createdAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})} {mine&&<CheckCheck size={13}/>}</div></div></div>})}{typing&&<div className="typing-indicator">Typing<span> ···</span></div>}<div ref={bottomRef}/></div>
        <form className="composer" onSubmit={sendMessage}><button type="button" className="icon-button attach"><Paperclip size={20}/></button><input value={draft} onChange={e=>handleDraft(e.target.value)} placeholder="Write a message…" maxLength="5000"/><button type="button" className="icon-button smile"><Smile size={20}/></button><button className="send-button" disabled={!draft.trim()}><Send size={18}/></button></form>
      </> : <div className="welcome"><div className="welcome-orbit"><div className="welcome-logo">CJ</div><span className="orbit-dot one"/><span className="orbit-dot two"/><span className="orbit-dot three"/></div><p className="eyebrow blue">WELCOME TO CONNECTS JODI</p><h1>Every great story<br/>starts with <em>hello.</em></h1><p className="muted">Choose a conversation or search for someone to connect with.</p><div className="welcome-hint"><span>⌘</span> Your space for meaningful conversations</div></div>}
    </main>
  </div>;
}
