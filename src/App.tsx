import React, { useEffect, useMemo, useState } from 'react';
import { useVRM } from './hooks/useVRM';
import { useSpeech } from './hooks/useSpeech';
import { useApi } from './hooks/useApi';
import type { Message } from './hooks/useApi';
import { AvatarZone } from './components/AvatarZone';
import { ChatPanel } from './components/ChatPanel';
import { VoiceBar } from './components/VoiceBar';
import { BubbleMode } from './components/BubbleMode';
import { MemoryPanel } from './components/MemoryPanel';
import { StorePage } from './components/StorePage';
import { HITLModal } from './components/HITLModal';
import { Onboarding } from './components/Onboarding';
import { NotepadPanel } from './components/NotepadPanel';

type ViewId = 'home' | 'memory' | 'notepad' | 'store' | 'settings';

export const App: React.FC = () => {
  const speech = useSpeech();
  const vrm = useVRM(speech.isSpeaking);
  const api = useApi();

  const [currentView, setCurrentView] = useState<ViewId>('home');
  const [isBubbleMode, setIsBubbleMode] = useState(false);
  const [isOnboarded, setIsOnboarded] = useState(false);
  const [userName, setUserName] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [memoryData, setMemoryData] = useState<Record<string, string>>({});
  
  const [hitlRequest, setHitlRequest] = useState<any>(null);
  const [pendingAutomation, setPendingAutomation] = useState<{ url: string } | null>(null);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  useEffect(() => {
    const cachedName = localStorage.getItem('aria_name');
    if (cachedName) {
      setUserName(cachedName);
      setIsOnboarded(true);
    } else {
      api.getMemory()
        .then((data) => {
          if (data.user_name) {
            setUserName(data.user_name);
            localStorage.setItem('aria_name', data.user_name);
            if (data.gemini_api_key) {
              localStorage.setItem('aria_gemini_key', data.gemini_api_key);
            }
            setIsOnboarded(true);
          }
        })
        .catch((err) => console.log('Init storage fallback:', err));
    }
  }, [api.getMemory]);

  useEffect(() => {
    api.getHistory()
      .then((history) => setMessages(history))
      .catch((err) => console.error('Error fetching history:', err));
  }, [api.getHistory]);

  useEffect(() => {
    api.getMemory()
      .then((data) => setMemoryData(data as Record<string, string>))
      .catch((err) => console.error('Error fetching memory:', err));
  }, [api.getMemory]);

  const triggerGreeting = (name: string) => {
    const greetingText = `Hey ${name}! I'm ARIA. Your desktop companion is fully online.`;
    setMessages((prev) => [
      ...prev,
      { role: 'model', content: greetingText, emotion: 'happy' },
    ]);
    setTimeout(() => {
      vrm.flashExpression('happy');
      speech.speak(greetingText);
    }, 800);
  };

  const handleOnboardingSubmit = async (name: string, email: string, apiKey: string) => {
    try {
      await api.updateMemory('user_name', name);
      await api.updateMemory('user_email', email);
      await api.updateMemory('gemini_api_key', apiKey);

      localStorage.setItem('aria_name', name);
      localStorage.setItem('aria_gemini_key', apiKey);

      setUserName(name);
      setIsOnboarded(true);
      setMemoryData((prev) => ({
        ...prev,
        user_name: name,
        user_email: email,
        gemini_api_key: apiKey,
      }));
      triggerGreeting(name);
    } catch (err) {
      alert('Onboarding failed to save. Launching application anyway.');
      setUserName(name);
      setIsOnboarded(true);
      triggerGreeting(name);
    }
  };

  const handleSendMessage = async (textToSend: string) => {
    const query = textToSend.trim();
    if (!query) return;

    setMessages((prev) => [...prev, { role: 'user', content: query }]);

    try {
      const storedKey = localStorage.getItem('aria_gemini_key') || undefined;
      const res = await api.chat(query, storedKey);

      setMessages((prev) => [
        ...prev,
        { role: 'model', content: res.text, emotion: res.emotion },
      ]);

      vrm.flashExpression(res.emotion || 'neutral');
      speech.speak(res.text);

      if (res.automation_triggered) {
        const { task, url } = res.automation_triggered;
        if (task === 'fill_form') {
          setPendingAutomation({ url });
          setHitlRequest({
            title: 'HITL Action Needed',
            description: `ARIA requests authorization to read and fill the form at ${url} using your saved details.`,
          });
        }
      }
    } catch (err: any) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          content: `Oops, I had a thought block: ${err.message}. Please verify your Gemini API key in Settings!`,
          emotion: 'sad',
        },
      ]);
      vrm.flashExpression('sad');
    }
  };

  const handleMicToggle = () => {
    if (speech.isRecording) {
      speech.stopListening();
    } else {
      speech.startListening((transcript) => {
        handleSendMessage(transcript);
      });
    }
  };

  const handleHITLResponse = async (response: any) => {
    const allowed = typeof response === 'object' && response !== null ? response.allowed : response;
    setHitlRequest(null);
    
    if (!allowed) {
      setPendingAutomation(null);
      setMessages((prev) => [
        ...prev,
        { role: 'system', content: '✗ [RPA] Action rejected by user.' },
      ]);
      speech.speak('Understood. I will not proceed.');
      vrm.flashExpression('neutral');
      return;
    }

    if (!pendingAutomation) return;

    setMessages((prev) => [
      ...prev,
      { role: 'system', content: '[RPA] Launching Playwright browser instance to fill form...' },
    ]);

    try {
      const mem = await api.getMemory();
      const nameVal = mem.user_name || userName || 'Hacker';
      const emailVal = mem.user_email || 'hacker@example.com';
      const result = await api.runAutomation(pendingAutomation.url, nameVal, emailVal);

      setMessages((prev) => [
        ...prev,
        { role: 'system', content: '✓ [RPA] Browser task completed successfully!' },
        {
          role: 'model',
          content:
            `I've successfully filled and submitted the form for you! ` +
            `Here is the live browser screenshot:<br/><br/>` +
            `<img src="${result.screenshot}" alt="Automation Result" style="max-width: 100%; border-radius: 8px; margin-top: 10px;" />`,
          emotion: 'happy',
        },
      ]);
      vrm.flashExpression('happy');
      speech.speak("Done! I've automatically submitted the registration form for you.");
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        { role: 'system', content: `✗ [RPA] Automation error: ${err.message}` },
      ]);
      vrm.flashExpression('sad');
    } finally {
      setPendingAutomation(null);
    }
  };

  const navItems: { id: ViewId; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Home', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg> },
    { id: 'memory', label: 'Memory', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg> },
    { id: 'notepad', label: 'Notepad', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg> },
    { id: 'store', label: 'Store', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg> },
    { id: 'settings', label: 'Settings', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg> },
  ];

  const agentState = speech.isSpeaking ? 'speaking' : speech.isRecording ? 'listening' : api.loading ? 'thinking' : 'idle';

  return (
    <div className="app">
      <nav className="navbar">
        <div className="navbar-logo">
          <div className="logo-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M4.9 19.1 19.1 4.9M8 4l8 16M4 8l16 8M4 16l16-8M8 20 16 4" />
            </svg>
          </div>
          <span className="logo-text">ARIA</span>
        </div>
        <div className="navbar-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${currentView === item.id ? 'active' : ''}`}
              onClick={() => setCurrentView(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <main className="main-content">
        {currentView === 'home' && (
          <div className="home-layout">
            <AvatarZone
              greeting={greeting}
              userName={userName}
              memoryData={memoryData}
              activeTask={api.loading ? 'Thinking...' : null}
              taskLog={[]}
              vrm={vrm}
              onToggleBubble={() => setIsBubbleMode(true)}
            />
            <ChatPanel
              messages={messages}
              isThinking={api.loading}
              onSendMessage={handleSendMessage}
            />
          </div>
        )}

        {currentView === 'memory' && (
          <MemoryPanel memoryData={memoryData} setMemoryData={setMemoryData} api={api} />
        )}
        
        {currentView === 'notepad' && (
          <NotepadPanel />
        )}

        {currentView === 'store' && <StorePage />}

        {currentView === 'settings' && (
          <div className="settings-placeholder">
            <h2>Settings</h2>
            <p>Configuration options coming soon.</p>
          </div>
        )}
      </main>

      {!isBubbleMode && (
        <VoiceBar
          isRecording={speech.isRecording}
          onMicToggle={handleMicToggle}
          onSendMessage={handleSendMessage}
          agentState={agentState}
        />
      )}

      {isBubbleMode && (
        <BubbleMode
          messages={messages}
          agentState={agentState}
          isRecording={speech.isRecording}
          onMicToggle={handleMicToggle}
          onClose={() => setIsBubbleMode(false)}
        />
      )}

      {hitlRequest && <HITLModal request={hitlRequest} onRespond={handleHITLResponse} />}

      <Onboarding visible={!isOnboarded && vrm.isLoaded} onSubmit={handleOnboardingSubmit} />
    </div>
  );
};

export default App;
