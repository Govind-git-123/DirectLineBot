import React, { useState, useEffect, useRef } from 'react';
import { DirectLine } from 'botframework-directlinejs';

interface Message {
  from: 'user' | 'bot';
  text: string;
  signinUrl?: string;
}


const DIRECT_LINE_SECRET = "D5BuQFB3KfETdHPDrXMftdn0gvw84Dnps3ly9wxUazjc0MPqVnzsJQQJ99BGACi5YpzAArohAAABAZBS19ID.62jPUA72Q9c5fPVI003z0XKW3SBKCzODehAd0OMoxBg7JbmfUG6uJQQJ99BGACi5YpzAArohAAABAZBS47JG"; // TODO: Replace with your Direct Line secret

const ChatBot: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const directLineRef = useRef<DirectLine | null>(null);

  useEffect(() => {
    // Initialize DirectLine connection
    const directLine = new DirectLine({ secret: DIRECT_LINE_SECRET });
    directLineRef.current = directLine;

    const subscription = directLine.activity$.subscribe(activity => {
      if (activity.type === 'message' && activity.from && activity.from.id !== 'user') {
        // Check for OAuth card attachment
        if (activity.attachments && activity.attachments.length > 0) {
          const oauthCard = activity.attachments.find(
            att => att.contentType === 'application/vnd.microsoft.card.oauth'
          );
          if (oauthCard) {
            const content = (oauthCard as any).content;
            if (content && content.buttons && content.buttons.length > 0) {
              const signinButton = content.buttons.find((btn: any) => btn.type === 'signin');
              if (signinButton && signinButton.value) {
                setMessages(prev => [
                  ...prev,
                  {
                    from: 'bot',
                    text: content.text || 'Please sign in:',
                    signinUrl: signinButton.value
                  }
                ]);
                return;
              }
            }
          }
        }
        setMessages(prev => [...prev, { from: 'bot', text: activity.text || '' }]);
      }
    });

    return () => {
      subscription.unsubscribe();
      directLine.end();
    };
  }, []);

  const handleSend = () => {
    if (!input.trim() || !directLineRef.current) return;
    setMessages([...messages, { from: 'user', text: input }]);
    directLineRef.current.postActivity({
      from: { id: 'user', name: 'User' },
      type: 'message',
      text: input
    }).subscribe();
    setInput('');
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', border: '1px solid #ccc', borderRadius: 8, padding: 16 }}>
      <div style={{ minHeight: 300, maxHeight: 400, overflowY: 'auto', marginBottom: 16 }}>
        {messages.map((msg, idx) => (
          <div key={idx} style={{ textAlign: msg.from === 'user' ? 'right' : 'left', margin: '8px 0' }}>
            <span style={{ background: msg.from === 'user' ? '#daf1fc' : '#f1f0f0', padding: '8px 12px', borderRadius: 16, display: 'inline-block' }}>
              {msg.text}
              {msg.signinUrl && (
                <>
                  <br />
                  <a
                    href={msg.signinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'inline-block', marginTop: 8, color: '#fff', background: '#0078d4', padding: '6px 16px', borderRadius: 8, textDecoration: 'none' }}
                  >
                    Sign in
                  </a>
                </>
              )}
            </span>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex' }}>
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          style={{ flex: 1, padding: 8, borderRadius: 8, border: '1px solid #ccc' }}
          placeholder="Type a message..."
          onKeyDown={e => { if (e.key === 'Enter') handleSend(); }}
        />
        <button onClick={handleSend} style={{ marginLeft: 8, padding: '8px 16px', borderRadius: 8 }}>
          Send
        </button>
      </div>
    </div>
  );
};

export default ChatBot;
