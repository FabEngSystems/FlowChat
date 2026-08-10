import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { profileApi, postApi, friendApi } from '../services/api';
import type { User, Post as PostType } from '../types';
import PostCard from '../components/PostCard';
import CreatePost from '../components/CreatePost';
import EditProfileModal from '../components/EditProfileModal';

export default function Profile() {
  const { userId } = useParams();
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<User & { friendCount: number; postCount: number } | null>(null);
  const [isFriend, setIsFriend] = useState(false);
  const [isOwn, setIsOwn] = useState(false);
  const [posts, setPosts] = useState<PostType[]>([]);
  const [friends, setFriends] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [postsLoading, setPostsLoading] = useState(true);
  const [friendsLoading, setFriendsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFriends, setShowFriends] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [friendAction, setFriendAction] = useState(false);

  const id = userId || currentUser?.id;

  const fetchProfile = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const data = await profileApi.get(id);
      setProfile(data.profile);
      setIsFriend(data.isFriend);
      setIsOwn(data.isOwn);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchPosts = useCallback(async () => {
    if (!id) return;
    setPostsLoading(true);
    try {
      const data = await postApi.getUserPosts(id);
      setPosts(data.posts);
    } catch (err) {
      console.error('Failed to load posts:', err);
    } finally {
      setPostsLoading(false);
    }
  }, [id]);

  const fetchFriends = useCallback(async () => {
    if (!id) return;
    setFriendsLoading(true);
    try {
      const data = await friendApi.get(id);
      setFriends(data);
    } catch (err) {
      console.error('Failed to load friends:', err);
    } finally {
      setFriendsLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchProfile(); fetchPosts(); fetchFriends(); }, [fetchProfile, fetchPosts, fetchFriends]);

  const handleToggleFriend = async () => {
    if (!profile || friendAction) return;
    setFriendAction(true);
    try {
      if (isFriend) {
        await friendApi.remove(profile.id || profile._id);
        setIsFriend(false);
      } else {
        await friendApi.add(profile.id || profile._id);
        setIsFriend(true);
      }
    } catch (err: any) {
      console.error('Friend action failed:', err);
    } finally {
      setFriendAction(false);
    }
  };

  const handlePostCreated = (post: PostType) => {
    setPosts((prev) => [post, ...prev]);
  };

  const handlePostDeleted = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p._id !== postId));
  };

  const handlePostUpdated = (post: PostType) => {
    setPosts((prev) => prev.map((p) => (p._id === post._id ? post : p)));
  };

  const handleProfileSaved = (updated: User) => {
    if (profile) {
      setProfile({ ...profile, ...updated });
    }
  };

  if (loading) {
    return (
      <div className="profile-page">
        <div className="loading-page">
          <div className="spinner-lg" />
          <span>Loading profile...</span>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="profile-page">
        <div className="loading-page">
          <span style={{ color: 'var(--danger)' }}>{error || 'User not found'}</span>
          <button className="btn btn-secondary" onClick={() => navigate('/chat')}>Back to Chat</button>
        </div>
      </div>
    );
  }

  const profileId = profile.id || profile._id;
  const profileName = profile.name || 'Unknown';
  const profileAvatar = profile.avatar;
  const profileBanner = profile.banner;

  return (
    <div className="profile-page">
      <div className="profile-container">
        {/* Banner */}
        <div className="profile-banner" style={profileBanner ? { backgroundImage: `url(${profileBanner})` } : {}}>
          <button className="profile-back-btn" onClick={() => navigate('/chat')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
        </div>

        {/* Profile Info */}
        <div className="profile-info">
          <div className="profile-avatar-section">
            <div className="profile-avatar-lg">
              {profileAvatar ? (
                <img src={profileAvatar} alt="" />
              ) : (
                <span>{profileName.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div className="profile-actions">
              {isOwn ? (
                <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                  Edit Profile
                </button>
              ) : (
                <button
                  className={`btn ${isFriend ? 'btn-secondary' : 'btn-primary'}`}
                  onClick={handleToggleFriend}
                  disabled={friendAction}
                >
                  {isFriend ? (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2">
                        <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                        <circle cx="8.5" cy="7" r="4" />
                        <line x1="18" y1="8" x2="23" y2="13" />
                        <line x1="23" y1="8" x2="18" y2="13" />
                      </svg>
                      Friends
                    </>
                  ) : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                        <circle cx="8.5" cy="7" r="4" />
                        <line x1="20" y1="8" x2="20" y2="14" />
                        <line x1="23" y1="11" x2="17" y2="11" />
                      </svg>
                      Add Friend
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <h1 className="profile-name">{profileName}</h1>
          {profile.bio && <p className="profile-bio">{profile.bio}</p>}

          <div className="profile-stats">
            <div className="profile-stat" onClick={() => setShowFriends(!showFriends)} style={{ cursor: 'pointer' }}>
              <span className="profile-stat-value">{profile.friendCount}</span>
              <span className="profile-stat-label">Friends</span>
            </div>
            <div className="profile-stat">
              <span className="profile-stat-value">{profile.postCount}</span>
              <span className="profile-stat-label">Posts</span>
            </div>
          </div>

          {/* Friends List */}
          {showFriends && (
            <div className="profile-friends-panel">
              <div className="profile-friends-header">
                <h3>Friends</h3>
                <button className="btn-icon" onClick={() => setShowFriends(false)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
              {friendsLoading ? (
                <div className="profile-friends-loading"><div className="spinner" /></div>
              ) : friends.length === 0 ? (
                <div className="profile-friends-empty">No friends yet</div>
              ) : (
                <div className="profile-friends-list">
                  {friends.map((f) => (
                    <div key={f.id || f._id} className="profile-friend-item" onClick={() => navigate(`/profile/${f.id || f._id}`)}>
                      <div className="profile-friend-avatar">
                        {f.avatar ? <img src={f.avatar} alt="" /> : <span>{(f.name || '?').charAt(0).toUpperCase()}</span>}
                      </div>
                      <div className="profile-friend-info">
                        <span className="profile-friend-name">{f.name}</span>
                        <span className={`profile-friend-status ${f.status}`}>{f.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Posts Section */}
        <div className="profile-posts-section">
          {isOwn && <CreatePost onCreated={handlePostCreated} />}

          <div className="profile-posts-header">
            <h2>Posts</h2>
          </div>

          {postsLoading ? (
            <div className="profile-posts-loading"><div className="spinner" /></div>
          ) : posts.length === 0 ? (
            <div className="profile-posts-empty">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: 'var(--text-muted)' }}>
                <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z" />
              </svg>
              <p>No posts yet</p>
            </div>
          ) : (
            <div className="profile-posts-list">
              {posts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  onDeleted={handlePostDeleted}
                  onUpdated={handlePostUpdated}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {showEditModal && (
        <EditProfileModal
          user={currentUser!}
          onClose={() => setShowEditModal(false)}
          onSaved={handleProfileSaved}
        />
      )}
    </div>
  );
}
