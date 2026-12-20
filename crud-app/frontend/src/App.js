import React, { useCallback, useEffect, useState } from 'react';
import ProductView from './View';
import Users from './Users';
import Navbar from './Navbar';
import Subscriptions from './Subscriptions';

const PRODUCT_API_BASE = process.env.REACT_APP_PRODUCT_API_BASE || (process.env.NODE_ENV === 'development' ? 'http://localhost:8001' : '');

function App() {
  const [user, setUser] = useState(null);
  const [apiToken, setApiToken] = useState(null);
  const [items, setItems] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [subscriptionError, setSubscriptionError] = useState('');
  const [page, setPage] = useState('dashboard');

  const productRequest = useCallback(async (path, options = {}) => {
    const response = await fetch(`${PRODUCT_API_BASE}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(apiToken ? { Authorization: `Bearer ${apiToken}` } : {}),
        ...options.headers,
      },
    });
    const data = response.status === 204 ? null : await response.json();
    if (!response.ok) {
      const error = new Error(data?.detail || 'Product request failed.');
      error.response = { data };
      throw error;
    }
    return data;
  }, [apiToken]);

  const handleAuthenticated = (userData, token) => {
    setUser(userData);
    setApiToken(token);
  };

  useEffect(() => {
    let active = true;
    fetch('/api/me/', { credentials: 'include' })
      .then(async response => {
        if (!response.ok) throw new Error('Not signed in');
        return response.json();
      })
      .then(data => {
        if (active) handleAuthenticated(data.user, data.api_token);
      })
      .catch(() => { if (active) { setUser(null); setApiToken(null); } })
      .finally(() => { if (active) setCheckingAuth(false); });
    return () => { active = false; };
  }, []);

  const fetchItems = useCallback(async () => {
    if (!apiToken) return;
    try {
      setItems(await productRequest('/items/'));
    } catch (error) {
      console.error('Error fetching items:', error.response?.data || error.message);
    }
  }, [apiToken, productRequest]);

  useEffect(() => {
    if (user && apiToken) fetchItems();
    else setItems([]);
  }, [user, apiToken, fetchItems]);

  const createItem = async () => {
    try {
      const createdItem = await productRequest('/items/', { method: 'POST', body: JSON.stringify({
        name, description, price: parseFloat(price),
      }) });
      setItems(prev => [...prev, createdItem]);
      setName(''); setDescription(''); setPrice('');
    } catch (error) {
      alert(error.response?.data?.detail || 'Could not create product.');
    }
  };

  const updateItem = async () => {
    try {
      const updatedItem = await productRequest(`/items/${editingId}`, {
        method: 'PUT', body: JSON.stringify({ name, description, price: parseFloat(price) }),
      });
      setItems(prev => prev.map(item => item.id === editingId ? updatedItem : item));
      setEditingId(null); setName(''); setDescription(''); setPrice('');
    } catch (error) {
      alert(error.response?.data?.detail || 'Could not update product.');
    }
  };

  const deleteItem = async id => {
    try {
      await productRequest(`/items/${id}`, { method: 'DELETE' });
      setItems(prev => prev.filter(item => item.id !== id));
    } catch (error) {
      alert(error.response?.data?.detail || 'Could not delete product.');
    }
  };

  const startEdit = item => {
    setEditingId(item.id); setName(item.name); setDescription(item.description); setPrice(item.price);
  };
  const cancelEdit = () => {
    setEditingId(null); setName(''); setDescription(''); setPrice('');
  };

  const changeSubscription = async level => {
    setSubscriptionError('');
    try {
      const csrfResponse = await fetch('/api/csrf/', { credentials: 'include' });
      if (!csrfResponse.ok) throw new Error('Could not prepare the subscription update.');
      const csrfToken = document.cookie.split('; ').find(row => row.startsWith('csrftoken='))?.split('=').slice(1).join('=');
      if (!csrfToken) throw new Error('Could not read the security token. Refresh and try again.');
      const response = await fetch('/api/subscription/', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrfToken },
        body: JSON.stringify({ level }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not update subscription.');
      handleAuthenticated(data.user, data.api_token);
    } catch (error) {
      setSubscriptionError(error.message);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/csrf/', { credentials: 'include' });
      const csrfToken = document.cookie.split('; ').find(row => row.startsWith('csrftoken='))?.split('=').slice(1).join('=');
      const response = await fetch('/api/logout/', {
        method: 'POST', credentials: 'include', headers: { 'X-CSRFToken': csrfToken || '' },
      });
      if (!response.ok) throw new Error('Logout failed.');
      setUser(null); setApiToken(null); setItems([]);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (checkingAuth) return <div className="container mt-5 text-center"><p>Loading...</p></div>;
  if (!user) return <Users onAuthenticated={handleAuthenticated} />;

  return <>
    <Navbar user={user} page={page} onNavigate={setPage} onLogout={handleLogout} />
    {page === 'subscriptions' ? (
      <Subscriptions user={user} onChangeSubscription={changeSubscription} subscriptionError={subscriptionError} />
    ) : (
      <ProductView
        items={items} name={name} setName={setName} description={description} setDescription={setDescription}
        price={price} setPrice={setPrice} editingId={editingId} createItem={createItem} updateItem={updateItem}
        deleteItem={deleteItem} startEdit={startEdit} cancelEdit={cancelEdit}
      />
    )}
  </>;
}

export default App;
