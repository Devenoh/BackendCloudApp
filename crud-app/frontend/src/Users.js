
import React, { useState } from 'react';

const API_BASE = '';

function Users({ onAuthenticated }) {
    const [mode, setMode] = useState('login');
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const getCsrfToken = async () => {
        await fetch(`${API_BASE}/api/csrf/`, {
            credentials: 'include'
        });

        const cookie = document.cookie
            .split('; ')
            .find(row => row.startsWith('csrftoken='));

        return cookie ? cookie.split('=').slice(1).join('=') : null;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError('');
        setLoading(true);

        try {
            if (mode === 'register' && password !== confirmPassword) {
                setError('Passwords do not match.');
                setLoading(false);
                return;
            }

            const csrfToken = await getCsrfToken();

            if (!csrfToken) {
                throw new Error('Unable to obtain CSRF token. Please refresh and try again.');
            }

            const endpoint = mode === 'register' ? '/api/register/' : '/api/login/';

            const payload = mode === 'register'
                ? {
                    username,
                    email,
                    password,
                    confirm_password: confirmPassword
                }
                : {
                    username,
                    password
                };

            const response = await fetch(`${API_BASE}${endpoint}`, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': csrfToken
                },
                body: JSON.stringify(payload)
            });

            const responseText = await response.text();

            let data;

            try {
                data = JSON.parse(responseText);
            } catch (error) {
                throw new Error(
                    `Server returned invalid JSON (HTTP ${response.status}).`
                );
            }

            if (!response.ok) {
                const message = Array.isArray(data.error)
                    ? data.error.join(' ')
                    : data.error || 'Something went wrong.';

                throw new Error(message);
            }

            onAuthenticated(data.user, data.api_token);

        } catch (err) {
            setError(err.message || 'Unable to connect to the server.');
        } finally {
            setLoading(false);
        }
    };

    const switchMode = () => {
        setMode(mode === 'login' ? 'register' : 'login');
        setError('');
        setPassword('');
        setConfirmPassword('');
    };

    return (
        <div className="container mt-5">
            <div className="row justify-content-center">
                <div className="col-12 col-md-7 col-lg-5">
                    <div className="card shadow-sm">
                        <div className="card-body p-4">
                            <h2 className="text-center mb-4">
                                {mode === 'login' ? 'Welcome Back' : 'Create Your Account'}
                            </h2>
                            {error && (
                                <div className="alert alert-danger">
                                    {error}
                                </div>
                            )}

                            <form onSubmit={handleSubmit}>
                                {mode === 'register' && (
                                    <>
                                        <div className="mb-3">
                                            <label className="form-label">Email</label>
                                            <input type="email" className="form-control" placeholder="Enter your email" value={email} onChange={e => setEmail(e.target.value)} required/>
                                        </div>
                                    </>
                                )}

                                <div className="mb-3">
                                    <label className="form-label">{mode === 'login' ? 'Username or Email' : 'Username'}</label>
                                    <input type="text" className="form-control" placeholder="Enter your username" value={username} onChange={e => setUsername(e.target.value)} required/>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label">Password</label>
                                    <input type="password" className="form-control" placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} required/>
                                </div>

                                {mode === 'register' && (
                                    <div className="mb-3">
                                        <label className="form-label">Confirm Password</label>
                                        <input type="password" className="form-control" placeholder="Confirm your password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}required/>
                                    </div>
                                )}

                                <button type="submit" className="btn btn-primary w-100 mt-2" disabled={loading}> {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Register'} </button>
                            </form>
                            <hr />
                            <div className="text-center">
                                {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
                                {' '}
                                <button type="button" className="btn btn-link p-0" onClick={switchMode}>{mode === 'login' ? 'Register' : 'Login'}</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Users;
