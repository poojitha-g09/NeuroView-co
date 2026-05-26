import React, { useState, useEffect } from 'react';
import { FiX, FiSearch, FiUser } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

const UserSearchModal = ({ isOpen, onClose }) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const BASE_URL = process.env.REACT_APP_BASE_URL;

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            if (query.trim()) {
                searchUsers();
            } else {
                setResults([]);
            }
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [query]);

    const searchUsers = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${BASE_URL}/user/search?query=${query}`);
            const data = await res.json();
            if (data.success) {
                setResults(data.users);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleUserClick = (userId) => {
        navigate(`/user/${userId}`);
        onClose();
        setQuery('');
        setResults([]);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose}>
            <div
                className="glass-panel w-full max-w-lg p-0 relative shadow-2xl animate-scale-in rounded-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Search Header */}
                <div className="p-4 border-b border-white/10 flex items-center gap-3 bg-black/20 backdrop-blur-xl">
                    <FiSearch className="text-zinc-400 w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Search users..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="bg-transparent border-none outline-none text-white w-full placeholder-zinc-500 text-lg"
                        autoFocus
                    />
                    <button
                        onClick={onClose}
                        className="text-zinc-400 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-full"
                    >
                        <FiX size={20} />
                    </button>
                </div>

                {/* Results List */}
                <div className="max-h-[60vh] overflow-y-auto custom-scrollbar">
                    {loading && (
                        <div className="p-6 text-center text-zinc-500 text-sm">Searching...</div>
                    )}

                    {!loading && results.length === 0 && query.trim() && (
                        <div className="p-6 text-center text-zinc-500 text-sm">No users found.</div>
                    )}

                    {!loading && results.map(user => (
                        <div
                            key={user._id}
                            onClick={() => handleUserClick(user._id)}
                            className="p-3 flex items-center gap-3 hover:bg-white/5 cursor-pointer transition-colors border-b border-white/5 last:border-0"
                        >
                            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center font-bold text-white shadow-lg overflow-hidden shrink-0">
                                {user.avatar ? (
                                    <img src={user.avatar} alt="Profile" className="w-full h-full object-cover" />
                                ) : (
                                    user.username[0].toUpperCase()
                                )}
                            </div>
                            <div>
                                <h4 className="text-white font-medium text-sm">{user.username}</h4>
                                <p className="text-zinc-500 text-xs">View Profile</p>
                            </div>
                        </div>
                    ))}

                    {!loading && !query && (
                        <div className="p-8 text-center text-zinc-600 text-sm">
                            Type to search for amazing creators.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default UserSearchModal;
