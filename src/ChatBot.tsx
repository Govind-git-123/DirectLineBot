import React, { useState, useEffect, useRef } from 'react';

import './ChatBot.css';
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
    <div className="chatbot-container">
      <div className="chatbot-messages">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={
              'chatbot-message-row ' +
              (msg.from === 'user' ? 'chatbot-message-user' : 'chatbot-message-bot')
            }
          >
            <span
              className={
                msg.from === 'user'
                  ? 'chatbot-message-bubble-user'
                  : 'chatbot-message-bubble-bot'
              }
            >
              {msg.text}
              {msg.signinUrl && (
                <>
                  <br />
                  <a
                    href={msg.signinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="chatbot-signin-link"
                  >
                    Sign in
                  </a>
                </>
              )}
            </span>
          </div>
        ))}
      </div>
      <div className="chatbot-input-row">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          className="chatbot-input"
          placeholder="Type a message..."
          onKeyDown={e => { if (e.key === 'Enter') handleSend(); }}
        />
        <button onClick={handleSend} className="chatbot-send-btn">
          Send
        </button>
      </div>
    </div>
  );
};

export default ChatBot;
