import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Card from '../components/Card';
import Loader from '../components/Loader';
import { FiGrid, FiUsers, FiUserPlus, FiUserCheck } from 'react-icons/fi';
import { toast } from 'react-hot-toast';

const UserProfile = () => {
    const { id } = useParams();
    const { user: currentUser, setUser: setCurrentUser } = useAuth();
    const [profileUser, setProfileUser] = useState(null);
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isFollowing, setIsFollowing] = useState(false);
    const [followLoading, setFollowLoading] = useState(false);

    const BASE_URL = process.env.REACT_APP_BASE_URL;

    useEffect(() => {
        fetchUserProfile();
        fetchUserPosts();
    }, [id]);

    useEffect(() => {
        if (currentUser && profileUser) {
            const isFollower = profileUser?.followers?.includes(currentUser._id);
            const isFollowingUser = currentUser?.following?.includes(profileUser._id);
            setIsFollowing(isFollower || isFollowingUser);
        }
    }, [currentUser, profileUser]);

    const fetchUserProfile = async () => {
        try {
            const res = await fetch(`${BASE_URL}/user/${id}`);
            const data = await res.json();
            if (data.success) {
                setProfileUser(data.user);
            }
        } catch (error) {
            console.error(error);
            toast.error("Failed to load profile");
        }
    };

    const fetchUserPosts = async () => {
        if (!id || id === 'undefined') return;
        setLoading(true);
        try {
            const res = await fetch(`${BASE_URL}/posts/user/${id}`);
            const data = await res.json();
            if (data.success) {
                setPosts(data.data);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleFollow = async () => {
        if (!currentUser) {
            toast.error("Please login to follow");
            return;
        }
        setFollowLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${BASE_URL}/user/follow/${id}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await res.json();
            if (data.success) {
                // Update Local State
                setIsFollowing(!isFollowing);

                // Update Global User State (My Following List)
                let updatedFollowing;
                const currentFollowing = currentUser.following || [];

                if (isFollowing) {
                    // Unfollow: Remove ID
                    updatedFollowing = currentFollowing.filter(uid => uid !== profileUser._id);
                } else {
                    // Follow: Add ID
                    updatedFollowing = [...currentFollowing, profileUser._id];
                }

                const updatedUser = { ...currentUser, following: updatedFollowing };
                setCurrentUser(updatedUser); // Update Context
                localStorage.setItem('user', JSON.stringify(updatedUser)); // Persist

                toast.success(isFollowing ? "Unfollowed" : "Followed");
                fetchUserProfile(); // Refresh Profile User's Followers Count
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            console.error(error);
            toast.error("Something went wrong");
        } finally {
            setFollowLoading(false);
        }
    };

    if (loading) return <div className="flex justify-center mt-20"><Loader /></div>;
    if (!profileUser) return <div className="text-white text-center mt-20">User not found.</div>;

    return (
        <section className="max-w-7xl mx-auto pt-10 pb-20 px-4 min-h-screen">
            {/* Header */}
            <div className="flex flex-col items-center mb-12 animate-fade-in-up">
                <div className="relative">
                    <div className="w-32 h-32 rounded-full p-1 bg-gradient-to-tr from-cyan-500 via-blue-500 to-purple-600 shadow-2xl">
                        <div className="w-full h-full rounded-full bg-[#18181b] overflow-hidden flex items-center justify-center relative">
                            {profileUser.avatar ? (
                                <img src={profileUser.avatar} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                <span className="text-5xl font-bold text-white">{profileUser.username[0].toUpperCase()}</span>
                            )}
                        </div>
                    </div>
                </div>

                <h1 className="text-3xl font-bold text-white mt-4 mb-1">{profileUser.username}</h1>

                {profileUser.bio && (
                    <p className="text-zinc-300 text-center max-w-md mb-6 leading-relaxed italic">
                        "{profileUser.bio}"
                    </p>
                )}

                <div className="flex gap-6 mb-6 text-sm">
                    <div className="text-center">
                        <span className="block text-xl font-bold text-white">{profileUser.followers?.length || 0}</span>
                        <span className="text-zinc-500">Followers</span>
                    </div>
                    <div className="text-center">
                        <span className="block text-xl font-bold text-white">{profileUser.following?.length || 0}</span>
                        <span className="text-zinc-500">Following</span>
                    </div>
                </div>

                {/* Social Links */}
                {profileUser.social && (
                    <div className="flex gap-4 mb-6">
                        {profileUser.social.twitter && (
                            <a href={`https://twitter.com/${profileUser.social.twitter.replace('@', '')}`} target="_blank" rel="noopener noreferrer" className="text-zinc-400 hover:text-cyan-400 transition-colors">
                                <span className="font-bold">𝕏</span>
                            </a>
                        )}
                        {profileUser.social.instagram && (
                            <a href={`https://instagram.com/${profileUser.social.instagram.replace('@', '')}`} target="_blank" rel="noopener noreferrer" className="text-zinc-400 hover:text-pink-400 transition-colors">
                                <span className="font-bold">IG</span>
                            </a>
                        )}
                        {profileUser.social.website && (
                            <a href={profileUser.social.website} target="_blank" rel="noopener noreferrer" className="text-zinc-400 hover:text-white transition-colors">
                                <span className="font-bold">🌐</span>
                            </a>
                        )}
                    </div>
                )}

                {currentUser && currentUser._id !== profileUser._id && (
                    <button
                        onClick={handleFollow}
                        disabled={followLoading}
                        className={`px-8 py-2.5 rounded-full font-bold transition-all shadow-lg flex items-center gap-2 ${isFollowing
                            ? 'bg-zinc-800 text-white hover:bg-zinc-700 border border-white/10'
                            : 'bg-white text-black hover:bg-zinc-200 shadow-white/10'
                            }`}
                    >
                        {followLoading ? <Loader size="sm" /> : (
                            <>
                                {isFollowing ? <FiUserCheck /> : <FiUserPlus />}
                                {isFollowing ? 'Following' : 'Follow'}
                            </>
                        )}
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div className="flex justify-center border-b border-white/10 mb-8">
                <button
                    className="pb-4 text-sm font-medium transition-all flex items-center gap-2 text-white border-b-2 border-cyan-500"
                >
                    <FiGrid /> Created <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full">{posts.length}</span>
                </button>
            </div>

            {/* Posts Grid */}
            <div className="grid lg:grid-cols-4 sm:grid-cols-3 xs:grid-cols-2 grid-cols-1 gap-4">
                {posts.length > 0 ? (
                    posts.map(post => <Card key={post._id} {...post} />)
                ) : (
                    <div className="col-span-full text-center py-20 text-zinc-500">
                        No posts yet.
                    </div>
                )}
            </div>
        </section>
    );
};

export default UserProfile;
