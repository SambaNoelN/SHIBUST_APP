
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';

export default function Topbar() {
  const { user, logout, updateProfilePhoto } = useAuth();
  const navigate = useNavigate();
  const [photoEditorOpen, setPhotoEditorOpen] = useState(false);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [savingPhoto, setSavingPhoto] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const displayName =
    user?.email?.split('@')[0] ?? 'Administrator';
  const initials =
    displayName.slice(0, 2).toUpperCase();

  const openPhotoEditor = () => {
    setPhotoUrl(user?.profilePhotoUrl ?? '');
    setPhotoError('');
    setPhotoEditorOpen((open) => !open);
  };

  const savePhotoUrl = async (event: FormEvent) => {
    event.preventDefault();
    setSavingPhoto(true);
    setPhotoError('');
    try {
      await updateProfilePhoto(photoUrl.trim());
      setPhotoEditorOpen(false);
    } catch (error: unknown) {
      const requestError = error as {
        response?: { data?: { message?: string | string[] } };
      };
      const message = requestError.response?.data?.message;
      setPhotoError(
        Array.isArray(message)
          ? message.join(', ')
          : message ?? 'Unable to save profile photo URL.',
      );
    } finally {
      setSavingPhoto(false);
    }
  };

  const removePhoto = async () => {
    setSavingPhoto(true);
    setPhotoError('');
    try {
      await updateProfilePhoto(null);
      setPhotoUrl('');
      setPhotoEditorOpen(false);
    } catch {
      setPhotoError('Unable to remove profile photo.');
    } finally {
      setSavingPhoto(false);
    }
  };

  return (
    <header className="topbar">
      <div>
        <p className="topbar-label">SHIBUST MANAGEMENT</p>
        <h2>Overview</h2>
      </div>

      <div className="topbar-actions">
        <button className="notification-button" aria-label="Notifications">
          ♧
        </button>

        <div className="topbar-profile">
          <div className="profile-photo-control">
            <button
              className="admin-avatar profile-photo-trigger"
              type="button"
              onClick={openPhotoEditor}
              aria-label="Set profile photo URL"
              aria-expanded={photoEditorOpen}
              title="Set profile photo URL"
            >
              {initials}
              {user?.profilePhotoUrl && (
                <img
                  src={user.profilePhotoUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                />
              )}
            </button>
            {photoEditorOpen && (
              <form className="profile-photo-editor" onSubmit={savePhotoUrl}>
                <label className="form-field" htmlFor="profile-photo-url">
                  <span>Profile photo URL</span>
                  <input
                    id="profile-photo-url"
                    type="url"
                    inputMode="url"
                    placeholder="https://example.com/photo.jpg"
                    value={photoUrl}
                    onChange={(event) => setPhotoUrl(event.target.value)}
                    maxLength={2048}
                  />
                </label>
                <p>Use a direct http or https image URL. Uploads are not supported.</p>
                {photoError && (
                  <div className="login-error" role="alert">
                    {photoError}
                  </div>
                )}
                <div className="profile-photo-actions">
                  <button
                    className="cancel-button"
                    type="button"
                    onClick={() => setPhotoEditorOpen(false)}
                  >
                    Cancel
                  </button>
                  {user?.profilePhotoUrl && (
                    <button
                      className="cancel-button"
                      type="button"
                      onClick={() => void removePhoto()}
                      disabled={savingPhoto}
                    >
                      Remove
                    </button>
                  )}
                  <button
                    className="primary-button"
                    type="submit"
                    disabled={savingPhoto || !photoUrl.trim()}
                  >
                    {savingPhoto ? 'Saving...' : 'Save URL'}
                  </button>
                </div>
              </form>
            )}
          </div>
          <div>
            <strong>{displayName}</strong>
            <span>{user?.role ?? 'User'}</span>
          </div>
          <button
            className="logout-button"
            type="button"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
