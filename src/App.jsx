import React, { useState } from 'react';
import Login from './components/Login';
import ChatBox from './components/ChatBox';
import CreateConversation from './components/CreateConversation';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [conversationId, setConversationId] = useState('');
  const [showChat, setShowChat] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    loadConversations(userData.token);
  };

  const loadConversations = async (token) => {
    setLoadingConversations(true);
    try {
      const response = await fetch('http://localhost:8080/api/v1/chat/conversations?page=0&size=10', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setConversations(data.content || []);
      }
    } catch (err) {
      console.error('Error loading conversations:', err);
    } finally {
      setLoadingConversations(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setConversationId('');
    setShowChat(false);
    setConversations([]);
  };

  const handleStartChat = () => {
    if (conversationId.trim()) {
      setShowChat(true);
    }
  };

  const handleSelectConversation = (convId) => {
    setConversationId(convId);
    setShowChat(true);
  };

  const handleConversationCreated = (newConversation) => {
    setConversationId(newConversation.id);
    setShowCreateModal(false);
    setShowChat(true);
    // Cập nhật danh sách conversations
    setConversations([newConversation, ...conversations]);
  };

  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="app">
      <div className="app-header">
        <h1>Chat Test - E-Commerce TechShop</h1>
        <div className="user-info">
          <span>👤 {user.username}</span>
          <button onClick={handleLogout} className="logout-btn">Đăng xuất</button>
        </div>
      </div>

      <div className="app-content">
        {!showChat ? (
          <div className="conversation-setup">
            <div className="setup-section">
              <h2>Chọn Conversation</h2>
              
              <div className="action-buttons">
                <button 
                  onClick={() => setShowCreateModal(true)}
                  className="create-btn"
                >
                  ➕ Tạo Conversation Mới
                </button>
                <button 
                  onClick={() => loadConversations(user.token)}
                  className="refresh-btn"
                >
                  🔄 Làm mới
                </button>
              </div>

              <div className="manual-input">
                <h3>Hoặc nhập Conversation ID thủ công</h3>
                <div className="input-group">
                  <input
                    type="text"
                    value={conversationId}
                    onChange={(e) => setConversationId(e.target.value)}
                    placeholder="Nhập conversation ID"
                  />
                  <button 
                    onClick={handleStartChat}
                    disabled={!conversationId.trim()}
                  >
                    Bắt đầu Chat
                  </button>
                </div>
              </div>

              <div className="divider">HOẶC</div>

              <div className="conversation-list">
                <h3>Danh sách Conversations ({conversations.length})</h3>
                {loadingConversations ? (
                  <p className="loading">Đang tải...</p>
                ) : conversations.length > 0 ? (
                  <div className="conv-items">
                    {conversations.map((conv) => (
                      <div 
                        key={conv.id} 
                        className="conv-item"
                        onClick={() => handleSelectConversation(conv.id)}
                      >
                        <div className="conv-info">
                          <strong>{conv.type}</strong>
                          <small>{conv.id}</small>
                        </div>
                        <div className="conv-meta">
                          {conv.unreadCount > 0 && (
                            <span className="unread-badge">{conv.unreadCount}</span>
                          )}
                          {conv.lastMessage && (
                            <p className="last-message">{conv.lastMessage}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="no-data">Không có conversation nào</p>
                )}
              </div>

              <div className="api-info">
                <h3>📌 Hướng dẫn</h3>
                <ul>
                  <li>Nhấp "Tạo Conversation Mới" để bắt đầu cuộc trò chuyện với ai đó</li>
                  <li>Hoặc chọn từ danh sách conversations đã tồn tại</li>
                  <li>Hoặc nhập ID conversation nếu bạn đã biết</li>
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <div className="chat-section">
            <button 
              onClick={() => setShowChat(false)} 
              className="back-btn"
            >
              ← Quay lại
            </button>
            <ChatBox 
              token={user.token}
              conversationId={conversationId}
              userId={user.userId}
            />
          </div>
        )}
      </div>

      {showCreateModal && (
        <CreateConversation 
          token={user.token}
          onConversationCreated={handleConversationCreated}
          onCancel={() => setShowCreateModal(false)}
        />
      )}
    </div>
  );
}

export default App;
