import React, { useState } from 'react';
import './CreateConversation.css';

const CreateConversation = ({ token, onConversationCreated, onCancel }) => {
  const [storeId, setStoreId] = useState('');
  const [productId, setProductId] = useState('');
  const [conversationType, setConversationType] = useState('BUYER_SELLER');
  const [initialMessage, setInitialMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreateConversation = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!storeId.trim()) {
      setError('Vui lòng nhập Store ID');
      setLoading(false);
      return;
    }

    try {
      const requestBody = {
        storeId: storeId.trim(),
        type: conversationType,
        initialMessage: initialMessage.trim() || 'Xin chào'
      };

      // Thêm productId nếu có
      if (productId.trim()) {
        requestBody.productId = productId.trim();
      }

      const response = await fetch('http://localhost:8080/api/v1/chat/conversations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      console.log("response", response);
      

      if (response.ok) {
        const data = await response.json();
        onConversationCreated(data);
      } else {
        const errData = await response.json();
        setError(errData.message || 'Không thể tạo conversation');
      }
    } catch (err) {
      console.error('Error creating conversation:', err);
      setError('Lỗi kết nối đến server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-conversation-modal">
      <div className="modal-content">
        <div className="modal-header">
          <h3>Tạo Conversation Mới</h3>
          <button className="close-btn" onClick={onCancel}>✕</button>
        </div>

        <form onSubmit={handleCreateConversation}>
          <div className="form-group">
            <label>Loại Conversation</label>
            <select
              value={conversationType}
              onChange={(e) => setConversationType(e.target.value)}
              disabled={loading}
            >
              <option value="BUYER_SELLER">Chat với Store (Mua hàng)</option>
              <option value="BUYER_SUPPORT">Chat với Support</option>
              <option value="SELLER_SUPPORT">Seller chat với Support</option>
            </select>
          </div>

          <div className="form-group">
            <label>Store ID *</label>
            <input
              type="text"
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              placeholder="Nhập Store ID"
              disabled={loading}
              required
            />
            <small>Hệ thống sẽ tự động gửi tin nhắn đến owner của store này</small>
          </div>

          <div className="form-group">
            <label>Product ID (Tùy chọn)</label>
            <input
              type="text"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              placeholder="Nhập Product ID nếu hỏi về sản phẩm cụ thể"
              disabled={loading}
            />
            <small>Để trống nếu chat chung về store</small>
          </div>

          <div className="form-group">
            <label>Tin nhắn ban đầu</label>
            <textarea
              value={initialMessage}
              onChange={(e) => setInitialMessage(e.target.value)}
              placeholder="Ví dụ: Xin chào, tôi muốn hỏi về sản phẩm này..."
              disabled={loading}
              rows="3"
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="form-actions">
            <button type="button" onClick={onCancel} className="cancel-btn">
              Hủy
            </button>
            <button type="submit" disabled={loading} className="submit-btn">
              {loading ? 'Đang tạo...' : 'Tạo Conversation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateConversation;
