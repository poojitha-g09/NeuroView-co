import React, { createContext, useState, useContext, useEffect } from 'react';
import { toast } from 'react-hot-toast';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Use the same BASE_URL logic as App.jsx
    const BASE_URL = process.env.REACT_APP_BASE_URL || 'http://localhost:8080/api/v1';

    useEffect(() => {
        const initAuth = async () => {
            const storedUser = localStorage.getItem('user');
            const token = localStorage.getItem('token');

            if (storedUser && token) {
                const parsedUser = JSON.parse(storedUser);
                setUser(parsedUser); // Set initial state from storage for speed

                // Refetch fresh data from server
                const userId = parsedUser.id || parsedUser._id;
                if (userId) {
                    try {
                        const res = await fetch(`${BASE_URL}/user/${userId}`);
                        const data = await res.json();
                        if (data.success) {
                            setUser(data.user);
                            localStorage.setItem('user', JSON.stringify(data.user)); // Update storage
                        }
                    } catch (error) {
                        console.error("Failed to refresh user data:", error);
                        // Optional: Logout if token is invalid? 
                        // For now, let's keep the stale data if fetch fails to avoid disrupting offline use
                    }
                }
                setLoading(false);
            } else { // Added else block for when no stored user/token
                setLoading(false); // Ensure loading is set to false even if no user is found
            }
        };

        initAuth();
    }, []); // Dependency array for useEffect

    const login = async (email, password) => {
        try {
            const response = await fetch(`${BASE_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.message);

            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            setUser(data.user);
            toast.success(`Welcome back, ${data.user.username}!`);
            return true;
        } catch (error) {
            console.error(error);
            toast.error(error.message);
            return false;
        }
    };

    const register = async (username, email, password) => {
        try {
            const response = await fetch(`${BASE_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, email, password }),
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.message);

            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            setUser(data.user);
            toast.success("Account created! Welcome aboard. 🚀");
            // Email is handled by backend service 
            return true;
        } catch (error) {
            console.error(error);
            toast.error(error.message);
            return false;
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        toast.success("Logged out successfully");
    };

    const googleLogin = async (credential) => {
        try {
            const response = await fetch(`${BASE_URL}/auth/google`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ credential }),
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.message);

            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            setUser(data.user);
            toast.success(`Welcome ${data.user.username}!`);
            return true;
        } catch (error) {
            console.error(error);
            toast.error(error.message || "Google Login Failed");
            return false;
        }
    };

    return (
        <AuthContext.Provider value={{ user, setUser, login, register, googleLogin, logout, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
