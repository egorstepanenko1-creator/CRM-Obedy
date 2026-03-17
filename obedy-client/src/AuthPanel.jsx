import { useState } from 'react';
import { PhoneInput } from './PhoneInput';

export function AuthPanel({ onClose, onSuccess }) {
  const [mode, setMode] = useState('login');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await onSuccess('login', { phone, password });
      } else {
        await onSuccess('register', { phone, name, password, defaultAddress: address || undefined });
      }
    } catch (err) {
      setError(err.message || 'Ошибка');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-overlay" onClick={onClose}>
      <div className="auth-panel" onClick={(e) => e.stopPropagation()}>
        <div className="auth-header">
          <h3>{mode === 'login' ? 'Вход' : 'Регистрация'}</h3>
          <button type="button" className="auth-close" onClick={onClose} aria-label="Закрыть">
            ×
          </button>
        </div>
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="field">
            <label>Телефон *</label>
            <PhoneInput value={phone} onChange={setPhone} required />
          </div>
          {mode === 'register' && (
            <>
              <div className="field">
                <label>Имя *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Как к вам обращаться"
                  required
                />
              </div>
              <div className="field">
                <label>Адрес</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Улица, дом, квартира"
                />
              </div>
            </>
          )}
          <div className="field">
            <label>Пароль *</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Минимум 6 символов' : ''}
              required
              minLength={mode === 'register' ? 6 : 1}
            />
          </div>
          {error && <div className="error">{error}</div>}
          <button type="submit" className="submit" disabled={loading}>
            {loading ? '...' : mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
          </button>
        </form>
        <p className="auth-switch">
          {mode === 'login' ? (
            <>Нет аккаунта? <button type="button" className="link-btn" onClick={() => { setMode('register'); setError(''); }}>Регистрация</button></>
          ) : (
            <>Уже есть аккаунт? <button type="button" className="link-btn" onClick={() => { setMode('login'); setError(''); }}>Войти</button></>
          )}
        </p>
      </div>
    </div>
  );
}
