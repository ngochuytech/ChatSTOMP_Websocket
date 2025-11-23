import React, { useState, useEffect, useRef } from 'react';
import SockJS from 'sockjs-client';
import { Stomp } from '@stomp/stompjs';
import './ChatBox.css';

const ChatBox = ({ token, conversationId, userId }) => {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [connected, setConnected] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState(null);
  
  const stompClient = useRef(null);
  const typingTimeout = useRef(null);
  const messagesEndRef = useRef(null);

  // Kết nối WebSocket khi component mount
  useEffect(() => {
    if (!token || !conversationId) return;

    connectWebSocket();
    loadMessages();

    return () => {
      if (stompClient.current) {
        stompClient.current.disconnect();
      }
    };
  }, [token, conversationId]);

  // Auto scroll to bottom khi có tin nhắn mới
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const connectWebSocket = () => {
    try {
      const socket = new SockJS('http://localhost:8080/ws/chat');
      const client = Stomp.over(socket);

      // Debug mode
      client.debug = (str) => {
        console.log('[STOMP]', str);
      };

      client.connect(
        { Authorization: `Bearer ${token}` },
        (frame) => {
          console.log('✅ WebSocket Connected:', frame);
          setConnected(true);
          setError(null);

          // Subscribe nhận tin nhắn từ user queue
          const userQueueSub = client.subscribe('/user/queue/messages', (message) => {
            console.log('📨 [/user/queue/messages] Received:', message.body);
            try {
              const chatMessage = JSON.parse(message.body);
              console.log('Parsed message:', chatMessage, 'Current conversation:', conversationId);
              
              if (chatMessage.conversationId === conversationId) {
                handleReceiveMessage(chatMessage);
              }
            } catch (err) {
              console.error('Error parsing message:', err);
            }
          }, { id: 'user-messages' });

          // Subscribe nhận tin nhắn từ conversation topic (broadcast)
          const topicSub = client.subscribe(`/topic/conversation/${conversationId}`, (message) => {
            console.log('📢 [/topic/conversation] Received:', message.body);
            try {
              const chatMessage = JSON.parse(message.body);
              console.log('Parsed broadcast message:', chatMessage);
              // Không cần check conversationId ở đây vì đã subscribe qua topic cụ thể
              handleReceiveMessage(chatMessage);
            } catch (err) {
              console.error('Error parsing message from topic:', err);
            }
          }, { id: `topic-${conversationId}` });

          // Subscribe typing indicator
          client.subscribe(
            `/topic/conversation/${conversationId}/typing`,
            (message) => {
              const indicator = JSON.parse(message.body);
              if (indicator.userId !== userId) {
                setIsTyping(indicator.isTyping);
              }
            }
          );

          console.log('✅ All subscriptions established');
        },
        (error) => {
          console.error('❌ WebSocket connection error:', error);
          setConnected(false);
          setError('Không thể kết nối WebSocket. Vui lòng kiểm tra backend.');
        }
      );

      stompClient.current = client;
    } catch (err) {
      console.error('Error setting up WebSocket:', err);
      setError('Lỗi khởi tạo WebSocket');
    }
  };

  const handleReceiveMessage = (chatMessage) => {
    console.log('Processing received message:', { 
      id: chatMessage.id, 
      senderId: chatMessage.senderId, 
      content: chatMessage.content,
      userId: userId 
    });

    setMessages(prev => {
      // Tìm tin nhắn optimistic tương ứng (của chính người gửi hiện tại)
      const existingOptimisticIndex = prev.findIndex(msg => 
        msg.isOptimistic && msg.senderId === chatMessage.senderId && 
        msg.content === chatMessage.content
      );

      if (existingOptimisticIndex !== -1) {
        console.log('✅ Replacing optimistic message at index', existingOptimisticIndex);
        const newMessages = [...prev];
        newMessages[existingOptimisticIndex] = { ...chatMessage, isOptimistic: false };
        return newMessages;
      } else {
        // Kiểm tra message đã tồn tại (tránh duplicate)
        const messageExists = prev.some(msg => 
          msg.id === chatMessage.id || 
          (msg.senderId === chatMessage.senderId && 
           msg.content === chatMessage.content && 
           !msg.isOptimistic)
        );
        
        if (messageExists) {
          console.log('⚠️ Message already exists, skipping');
          return prev;
        }
        
        console.log('➕ Adding new message from', chatMessage.senderId);
        return [...prev, chatMessage];
      }
    });
  };

  const loadMessages = async () => {
    try {
      const response = await fetch(
        `http://localhost:8080/api/v1/chat/conversations/${conversationId}/messages?page=0&size=50`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        // Reverse để hiển thị tin nhắn cũ nhất ở trên
        setMessages(data.content.reverse());
      } else {
        setError('Không thể tải tin nhắn');
      }
    } catch (err) {
      console.error('Error loading messages:', err);
      setError('Lỗi khi tải tin nhắn');
    }
  };

  const sendMessage = () => {
    if (!inputText.trim() || !stompClient.current || !connected) {
      return;
    }

    const messageContent = inputText.trim();
    const tempId = `temp-${Date.now()}`; // Unique temporary ID
    
    try {
      // Thêm tin nhắn vào UI ngay lập tức
      const optimisticMessage = {
        id: tempId,
        conversationId: conversationId,
        senderId: userId,
        senderName: 'You',
        content: messageContent,
        type: 'TEXT',
        sentAt: new Date().toISOString(),
        isOptimistic: true // Flag để biết là tin nhắn chưa được server confirm
      };
      
      setMessages(prev => [...prev, optimisticMessage]);
      setInputText('');

      console.log('Sending message:', optimisticMessage);

      // Gửi qua WebSocket
      stompClient.current.send(
        '/app/chat.sendMessage',
        {},
        JSON.stringify({
          conversationId: conversationId,
          content: messageContent,
          type: 'TEXT'
        })
      );
    } catch (err) {
      console.error('Error sending message:', err);
      setError('Không thể gửi tin nhắn');
    }
  };

  const handleTyping = () => {
    
    if (!stompClient.current || !connected) return;

    try {
      stompClient.current.send(
        '/app/chat.typing',
        {},
        JSON.stringify({
          conversationId: conversationId,
          userId: userId,
          userName: 'You',
          isTyping: true
        })
      );
      clearTimeout(typingTimeout.current);
      typingTimeout.current = setTimeout(() => {
        stompClient.current.send(
          '/app/chat.typing',
          {},
          JSON.stringify({
            conversationId: conversationId,
            userId: userId,
            userName: 'You',
            isTyping: false
          })
        );
      }, 2000);
    } catch (err) {
      console.error('Error sending typing indicator:', err);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('vi-VN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const getMessageStatusIcon = (message) => {
    if (message.isOptimistic) {
      return '⏱️'; // Đang gửi
    }
    return '✓'; // Đã gửi
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <h3>Chat Box</h3>
        <div className="connection-status">
          <span className={`status-dot ${connected ? 'connected' : 'disconnected'}`}></span>
          <span>{connected ? 'Đã kết nối' : 'Mất kết nối'}</span>
        </div>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      <div className="messages-container">
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`message ${msg.senderId === userId ? 'sent' : 'received'}`}
          >
            <div className="message-content">
              <div className="message-header">
                <strong>{msg.senderName || 'Unknown'}</strong>
                <small>{formatTime(msg.sentAt)}</small>
                {msg.senderId === userId && (
                  <span className="message-status">{getMessageStatusIcon(msg)}</span>
                )}
              </div>
              <p>{msg.content}</p>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="typing-indicator">
            <span>Đang nhập</span>
            <span className="dots">...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="input-area">
        <input
          type="text"
          value={inputText}
          onChange={(e) => {
            setInputText(e.target.value);
            handleTyping();
          }}
          onKeyPress={handleKeyPress}
          placeholder="Nhập tin nhắn..."
          disabled={!connected}
        />
        <button 
          onClick={sendMessage} 
          disabled={!connected || !inputText.trim()}
        >
          Gửi
        </button>
      </div>
    </div>
  );
};

export default ChatBox;
