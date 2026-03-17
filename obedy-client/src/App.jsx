import { useState, useMemo, useEffect } from 'react';
import { api, getStoredToken, setStoredToken } from './api';
import { AuthPanel } from './AuthPanel';
import { ProfilePanel } from './ProfilePanel';
import { PhoneInput } from './PhoneInput';
import { BASE_COMBO_PRICE } from './menuConfig';
import { ORDER_CLOSE_HOUR, TIMER_ENABLED } from './config';

function getTomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function formatPrice(n) {
  if (!n) return '';
  return `${n} ₽`;
}

function calcCombosAndTotal(counters, menuItems, basePrice) {
  const soups = (counters[1] || 0) + (counters[2] || 0);
  const mains = (counters[3] || 0) + (counters[4] || 0);
  const salads = (counters[5] || 0) + (counters[6] || 0);
  const combos = Math.min(soups, mains, salads);
  const p1 = menuItems[1]?.price ?? 0;
  const p2 = menuItems[2]?.price ?? 0;
  const p3 = menuItems[3]?.price ?? 0;
  const p4 = menuItems[4]?.price ?? 0;
  const p5 = menuItems[5]?.price ?? 0;
  const p6 = menuItems[6]?.price ?? 0;
  const hasComboPrices = [p1, p2, p3, p4, p5, p6].some((x) => x > 0);
  const comboPrice = hasComboPrices ? (p1 || p2) + (p3 || p4) + (p5 || p6) : basePrice;
  let total = combos * comboPrice;
  for (let pos = 7; pos <= 10; pos++) {
    const price = menuItems[pos]?.price || 0;
    total += (counters[pos] || 0) * price;
  }
  return { combos, total };
}

function getBoxProgress(counters) {
  const hasSoup = (counters[1] || 0) + (counters[2] || 0) > 0;
  const hasMain = (counters[3] || 0) + (counters[4] || 0) > 0;
  const hasSalad = (counters[5] || 0) + (counters[6] || 0) > 0;
  return (hasSoup ? 1 : 0) + (hasMain ? 1 : 0) + (hasSalad ? 1 : 0);
}

function hasExtras(counters) {
  return (counters[7] || 0) + (counters[8] || 0) + (counters[9] || 0) > 0;
}

function useCountdown(closeHour) {
  const [text, setText] = useState(null);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const close = new Date(now);
      close.setHours(closeHour, 0, 0, 0);
      if (now >= close) {
        setClosed(true);
        setText(null);
        return;
      }
      const ms = close.getTime() - now.getTime();
      const h = Math.floor(ms / 3600000);
      const m = Math.floor((ms % 3600000) / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      setText(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
      setClosed(false);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [closeHour]);

  return { countdown: text, closed };
}

const STORAGE_KEY = 'obedy-client-draft';

function loadDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (data && typeof data === 'object') return data;
  } catch {}
  return null;
}

function saveDraft(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

export default function App() {
  const [deliveryDate, setDeliveryDate] = useState(getTomorrow());
  const [counters, setCounters] = useState(() => {
    const c = {};
    for (let i = 1; i <= 10; i++) c[i] = 0;
    return c;
  });
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [comment, setComment] = useState('');

  const [customer, setCustomer] = useState(null);
  const [token, setTokenState] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [showAuth, setShowAuth] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showOrders, setShowOrders] = useState(false);
  const [myOrders, setMyOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  useEffect(() => {
    const t = getStoredToken();
    if (!t) {
      setAuthLoading(false);
      return;
    }
    api
      .getMe(t)
      .then((res) => {
        setCustomer(res.customer);
        setTokenState(t);
      })
      .catch(() => {
        setStoredToken(null);
      })
      .finally(() => setAuthLoading(false));
  }, []);

  useEffect(() => {
    if (customer) {
      setCustomerName(customer.name || '');
      setCustomerPhone(customer.phone || '');
      const addrs = customer.addresses || [];
      setAddress(addrs.length > 0 ? addrs[0] : (customer.defaultAddress || ''));
    } else {
      const draft = loadDraft();
      if (draft) {
        setCustomerName(draft.customerName || '');
        setCustomerPhone(draft.customerPhone || '');
        setAddress(draft.address || '');
      }
    }
  }, [customer?.id]);

  useEffect(() => {
    if (customerName || customerPhone || address) {
      saveDraft({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        address: address.trim() || '',
      });
    }
  }, [customerName, customerPhone, address]);
  const [paymentType, setPaymentType] = useState('CARD');
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [menuItems, setMenuItems] = useState({});
  const [menuLoading, setMenuLoading] = useState(true);

  useEffect(() => {
    setMenuLoading(true);
    api.getMenuDay({ date: deliveryDate }).then((res) => {
      const byPos = {};
      for (let i = 1; i <= 10; i++) byPos[i] = { name: '', price: 0 };
      for (const it of res?.items || []) {
        if (it.position >= 1 && it.position <= 10) {
          let name = String(it.name || '').trim();
          const price = (it.price || 0) / 100;
          if (price === 0 && name.length > 1 && name.slice(-1) === '0' && !/\d/.test(name.slice(-2, -1))) name = name.slice(0, -1);
          byPos[it.position] = { name, price };
        }
      }
      setMenuItems(byPos);
    }).catch(() => setMenuItems({})).finally(() => setMenuLoading(false));
  }, [deliveryDate]);

  const { combos, total } = useMemo(
    () => calcCombosAndTotal(counters, menuItems, BASE_COMBO_PRICE),
    [counters, menuItems]
  );

  const boxProgress = useMemo(() => getBoxProgress(counters), [counters]);
  const extrasAdded = useMemo(() => hasExtras(counters), [counters]);
  const countdownState = useCountdown(ORDER_CLOSE_HOUR);
  const closed = TIMER_ENABLED ? countdownState.closed : false;
  const countdown = TIMER_ENABLED ? countdownState.countdown : null;

  const boxMessage =
    boxProgress === 3 && extrasAdded
      ? 'Герой!'
      : boxProgress === 3
        ? 'Комбо готово'
        : `Собери комбо: ${boxProgress}/3`;

  const items = useMemo(
    () =>
      Object.entries(counters)
        .filter(([, q]) => q > 0)
        .map(([pos, qty]) => ({ position: Number(pos), qty })),
    [counters]
  );

  const addPosition = (pos) => setCounters((c) => ({ ...c, [pos]: (c[pos] || 0) + 1 }));
  const removePosition = (pos) => setCounters((c) => ({ ...c, [pos]: Math.max(0, (c[pos] || 0) - 1) }));

  const hasItems = items.length > 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!hasItems || !customerName.trim() || !customerPhone.trim()) {
      setError('Укажите позиции, имя и телефон.');
      return;
    }
    setError('');
    setSending(true);
    setSuccess(false);
    try {
      await api.createDeliveryOrder(
        {
          deliveryDate,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          address: address.trim() || undefined,
          comment: comment.trim() || undefined,
          paymentType,
          totalAmount: total * 100, // в копейках
          items,
        },
        null,
        token
      );
      setSuccess(true);
      setCounters(() => {
        const c = {};
        for (let i = 1; i <= 10; i++) c[i] = 0;
        return c;
      });
      saveDraft({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        address: address.trim() || '',
      });
      setComment('');
      if (token && address.trim() && !customer?.addresses?.includes(address.trim())) {
        api.updateProfile({ addresses: [...(customer?.addresses || []), address.trim()] }, token).then((res) => setCustomer(res.customer)).catch(() => {});
      }
    } catch (err) {
      setError(err.message || 'Ошибка при отправке');
    } finally {
      setSending(false);
    }
  };

  const byCategory = {
    soup: [1, 2],
    main: [3, 4],
    salad: [5, 6],
    extra: [7, 8, 9, 10],
  };

  const handleAuth = async (mode, data) => {
    try {
      const res = mode === 'login' ? await api.login(data) : await api.register(data);
      setStoredToken(res.token);
      setTokenState(res.token);
      setCustomer(res.customer);
      setShowAuth(false);
    } catch (err) {
      throw err;
    }
  };

  const handleLogout = () => {
    setStoredToken(null);
    setTokenState(null);
    setCustomer(null);
    setShowOrders(false);
  };

  const loadMyOrders = () => {
    if (!token) return;
    setOrdersLoading(true);
    api
      .getMyOrders(token)
      .then(setMyOrders)
      .finally(() => setOrdersLoading(false));
  };

  const formatDateShort = (d) => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  };

  const formatMoney = (n) => {
    const rub = (n || 0) / 100;
    return `${rub.toLocaleString('ru-RU')} ₽`;
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Заказ обедов</h1>
        <p className="subtitle">
          Доставка 11:30–14:00 · {closed ? 'Приём закрыт' : countdown ? `До ${ORDER_CLOSE_HOUR}:00 — ${countdown}` : `До ${ORDER_CLOSE_HOUR}:00`}
          {!TIMER_ENABLED && ' (режим ожидания)'}
        </p>
        <div className="header-actions">
          {!authLoading && (
            customer ? (
              <>
                <span className="profile-name">{customer.name}</span>
                <button type="button" className="link-btn" onClick={() => setShowProfile(true)}>Профиль</button>
                <button type="button" className="link-btn" onClick={() => { setShowOrders(!showOrders); if (!showOrders) loadMyOrders(); }}>
                  {showOrders ? 'Скрыть' : 'Мои заказы'}
                </button>
                <button type="button" className="link-btn" onClick={handleLogout}>Выйти</button>
              </>
            ) : (
              <button type="button" className="link-btn" onClick={() => setShowAuth(true)}>Войти</button>
            )
          )}
        </div>
      </header>

      {showAuth && (
        <AuthPanel
          onClose={() => setShowAuth(false)}
          onSuccess={handleAuth}
        />
      )}

      {showProfile && customer && (
        <ProfilePanel
          customer={customer}
          token={token}
          onClose={() => setShowProfile(false)}
          onSaved={(updated) => setCustomer(updated)}
        />
      )}

      {showOrders && customer && (
        <div className="panel my-orders-panel">
          <h3>Мои заказы</h3>
          {ordersLoading ? (
            <p className="subtle">Загрузка...</p>
          ) : myOrders.length === 0 ? (
            <p className="subtle">Пока нет заказов</p>
          ) : (
            <ul className="orders-list">
              {myOrders.map((o) => (
                <li key={o.id} className="order-item">
                  <span>{formatDateShort(o.deliveryDate)}</span>
                  <span>{(o.items || []).map((i) => `${i.position}×${i.qty}`).join(', ')}</span>
                  <span>{formatMoney(o.totalAmount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <main className="main">
        <form onSubmit={handleSubmit} className="form">
          <div className="field">
            <label>Дата доставки</label>
            <input
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              min={getTomorrow()}
            />
          </div>

          <div className="menu">
            <h2>Меню</h2>
            {menuLoading && <p className="subtle">Загрузка меню...</p>}
            {['soup', 'main', 'salad', 'extra'].map((cat) => (
              <div key={cat} className="menu-group">
                <div className="menu-group-title">
                  <h3>
                    {cat === 'soup' && 'Суп'}
                    {cat === 'main' && 'Горячее'}
                    {cat === 'salad' && 'Салат'}
                    {cat === 'extra' && 'Дополнительно'}
                  </h3>
                </div>
                <div className="menu-positions">
                  {byCategory[cat]
                    .filter((pos) => menuItems[pos]?.name)
                    .map((pos) => {
                      const item = menuItems[pos];
                      const qty = counters[pos] || 0;
                      return (
                        <div key={pos} className={`menu-row ${qty > 0 ? 'menu-row--selected' : ''}`}>
                          <div className="menu-info">
                            <span className="pos">{pos}.</span>
                            <span className="name">{item.name}</span>
                            {Number(item.price) > 0 && <span className="price"> {formatPrice(item.price)}</span>}
                          </div>
                          <div className="menu-qty">
                            <button type="button" onClick={() => removePosition(pos)} disabled={qty === 0} aria-label="Уменьшить">
                              −
                            </button>
                            <span>{qty}</span>
                            <button type="button" onClick={() => addPosition(pos)} aria-label="Увеличить">
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>

          <div className={`box-plashka ${boxProgress === 3 ? 'complete' : ''} ${boxProgress === 3 && extrasAdded ? 'hero' : ''}`}>
            <span className="box-message">{boxMessage}</span>
            <span className="box-summary">Комбо: {combos} · Итого: {total} ₽</span>
          </div>

          <div className="field">
            <label>Способ оплаты</label>
            <select value={paymentType} onChange={(e) => setPaymentType(e.target.value)} className="select">
              <option value="CASH">Наличные</option>
              <option value="CARD">Карта</option>
              <option value="TRANSFER">Перевод</option>
            </select>
          </div>

          <div className="fields">
            <div className="field">
              <label>Имя *</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Как к вам обращаться"
                required
              />
            </div>
            <div className="field">
              <label>Телефон *</label>
              <PhoneInput
                value={customerPhone}
                onChange={setCustomerPhone}
                required
              />
            </div>
            <div className="field">
              <label>Адрес доставки</label>
              {customer?.addresses?.length > 0 ? (
                <>
                  <select
                    value={customer.addresses.includes(address) ? address : ''}
                    onChange={(e) => setAddress(e.target.value)}
                    className="select"
                    style={{ marginBottom: 6 }}
                  >
                    {customer.addresses.map((a, i) => (
                      <option key={i} value={a}>{a}</option>
                    ))}
                    <option value="">Другой адрес</option>
                  </select>
                  {!customer.addresses.includes(address) && (
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Введите адрес"
                    />
                  )}
                </>
              ) : (
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Улица, дом, квартира"
                />
              )}
            </div>
            <div className="field">
              <label>Комментарий</label>
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Хлеб, ложка, вилка..."
              />
            </div>
          </div>

          {error && <div className="error">{error}</div>}
          {success && <div className="success">Заказ отправлен! Ждём вас.</div>}

          <button type="submit" className="submit" disabled={!hasItems || sending || closed}>
            {closed ? 'Приём заказов закрыт' : sending ? 'Отправка...' : 'Оформить заказ'}
          </button>
        </form>
      </main>

      <footer className="footer">
        <p>Доставка бесплатная 11:30–14:00</p>
        <p>Оплата: наличные, карта</p>
      </footer>
    </div>
  );
}
