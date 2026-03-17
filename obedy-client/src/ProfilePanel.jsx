import { useState, useEffect } from 'react';
import { api } from './api';
import { PhoneInput } from './PhoneInput';

export function ProfilePanel({ customer, token, onClose, onSaved }) {
  const [name, setName] = useState(customer?.name || '');
  const [addresses, setAddresses] = useState(customer?.addresses || []);
  const [newAddr, setNewAddr] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setName(customer?.name || '');
    setAddresses(customer?.addresses || []);
  }, [customer?.id]);

  const handleSave = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await api.updateProfile({ name: name.trim(), addresses }, token);
      onSaved(res.customer);
      onClose();
    } catch (err) {
      setError(err.message || 'Ошибка');
    } finally {
      setLoading(false);
    }
  };

  const addAddress = () => {
    const a = newAddr.trim();
    if (a && !addresses.includes(a)) {
      setAddresses([...addresses, a]);
      setNewAddr('');
    }
  };

  const removeAddress = (idx) => {
    setAddresses(addresses.filter((_, i) => i !== idx));
  };

  return (
    <div className="auth-overlay" onClick={onClose}>
      <div className="auth-panel" onClick={(e) => e.stopPropagation()}>
        <div className="auth-header">
          <h3>Профиль</h3>
          <button type="button" className="auth-close" onClick={onClose} aria-label="Закрыть">
            ×
          </button>
        </div>
        <div className="profile-form">
          <div className="field">
            <label>Имя</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Как к вам обращаться"
            />
          </div>
          <div className="field">
            <label>Телефон</label>
            <input type="text" value={customer?.phone || ''} disabled className="input-disabled" />
          </div>
          <div className="field">
            <label>Адреса доставки</label>
            <ul className="address-list">
              {addresses.map((a, i) => (
                <li key={i} className="address-item">
                  <span>{a}</span>
                  <button type="button" className="link-btn address-remove" onClick={() => removeAddress(i)} title="Удалить">
                    ×
                  </button>
                </li>
              ))}
            </ul>
            <div className="address-add">
              <input
                type="text"
                value={newAddr}
                onChange={(e) => setNewAddr(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addAddress())}
                placeholder="Новый адрес"
              />
              <button type="button" className="btn-add" onClick={addAddress}>
                Добавить
              </button>
            </div>
          </div>
          {error && <div className="error">{error}</div>}
          <button type="button" className="submit" onClick={handleSave} disabled={loading}>
            {loading ? 'Сохранение...' : 'Сохранить'}
          </button>
        </div>
      </div>
    </div>
  );
}
