import React, { useState } from 'react';
import axios from 'axios';
import './Login.css';

const Login = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post('/api/v1/users/login', {
        email,
        password
      });      

      if (response.data) {
        const { token, id, username } = response.data.data;
        
        onLoginSuccess({
          token,
          userId: id,
          username
        });
      } else {
        setError('Đăng nhập thất bại. Vui lòng thử lại.');
      }
    } catch (err) {
      console.error('Login error:', err);
      if (err.response) {
        setError(err.response.data.message || 'Số điện thoại hoặc mật khẩu không đúng');
      } else if (err.request) {
        setError('Không thể kết nối đến server. Vui lòng kiểm tra backend.');
      } else {
        setError('Đã xảy ra lỗi. Vui lòng thử lại.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <h2>Đăng Nhập Test Chat</h2>
        <p className="subtitle">E-Commerce TechShop Chat System</p>
        
        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nhập email"
              required
              disabled={loading}
            />
          </div>
          <div className="form-group">
            <label>Mật khẩu</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              required
              disabled={loading}
            />
          </div>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading}>
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <div className="test-info">
          <p><strong>Hướng dẫn test:</strong></p>
          <ol>
            <li>Đăng nhập bằng tài khoản có sẵn trong hệ thống</li>
            <li>Nhập Conversation ID để bắt đầu chat</li>
            <li>Hoặc tạo conversation mới qua REST API</li>
          </ol>
        </div>
      </div>
    </div>
  );
};

export default Login;
