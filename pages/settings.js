import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { ArrowLeft, Save, LogOut, User } from 'lucide-react';
import styles from '../styles/SettingsPage.module.css';

export default function Settings() {
  const [settings, setSettings] = useState({
    streaming: true,
    citations: true,
    theme: 'system',
    notifications: true,
    autoSave: true
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [user, setUser] = useState(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const router = useRouter();

  // Get user info from localStorage
  useEffect(() => {
    const userData = localStorage.getItem('kimi_user');
    if (userData) {
      try {
        setUser(JSON.parse(userData));
      } catch (error) {
        console.error('Error parsing user data:', error);
      }
    }
  }, []);

  const handleSettingChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // TODO: Implement actual settings save
      await new Promise(resolve => setTimeout(resolve, 1000));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleBack = () => {
    router.back();
  };

  const handleLogout = () => {
    // Clear user data from localStorage
    localStorage.removeItem('kimi_token');
    localStorage.removeItem('kimi_user');
    
    // Redirect to login page
    router.push('/login');
  };

  const handleLogoutClick = () => {
    setShowLogoutConfirm(true);
  };

  const handleLogoutCancel = () => {
    setShowLogoutConfirm(false);
  };

  return (
    <div className={styles.settingsPage}>
      <div className={styles.settingsContainer}>
        <div className={styles.header}>
          <button onClick={handleBack} className={styles.backButton}>
            <ArrowLeft size={20} />
            Back
          </button>
          <h1 className={styles.title}>Settings</h1>
        </div>

        <div className={styles.settingsContent}>
          {/* User Account Section */}
          {user && (
            <section className={styles.settingsSection}>
              <h2 className={styles.sectionTitle}>Account</h2>
              
              <div className={styles.userInfo}>
                <div className={styles.userAvatar}>
                  <User size={24} />
                </div>
                <div className={styles.userDetails}>
                  <div className={styles.userName}>{user.name}</div>
                  <div className={styles.userEmail}>{user.email}</div>
                  <div className={styles.userRole}>{user.role} • {user.department}</div>
                </div>
              </div>

              <div className={styles.settingItem}>
                <div className={styles.settingInfo}>
                  <label className={styles.settingLabel}>Sign out</label>
                  <p className={styles.settingDescription}>
                    Sign out of your account and return to the login page
                  </p>
                </div>
                <button
                  onClick={handleLogoutClick}
                  className={styles.logoutButton}
                >
                  <LogOut size={18} />
                  Sign Out
                </button>
              </div>
            </section>
          )}

          {/* General Settings */}
          <section className={styles.settingsSection}>
            <h2 className={styles.sectionTitle}>General</h2>
            
            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Enable message streaming</label>
                <p className={styles.settingDescription}>
                  Stream responses in real-time for better user experience
                </p>
              </div>
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={settings.streaming}
                  onChange={(e) => handleSettingChange('streaming', e.target.checked)}
                  className={styles.toggleInput}
                />
                <span className={styles.toggleSlider} />
              </label>
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Show citations</label>
                <p className={styles.settingDescription}>
                  Display source references when available
                </p>
              </div>
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={settings.citations}
                  onChange={(e) => handleSettingChange('citations', e.target.checked)}
                  className={styles.toggleInput}
                />
                <span className={styles.toggleSlider} />
              </label>
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Auto-save conversations</label>
                <p className={styles.settingDescription}>
                  Automatically save chat history
                </p>
              </div>
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={settings.autoSave}
                  onChange={(e) => handleSettingChange('autoSave', e.target.checked)}
                  className={styles.toggleInput}
                />
                <span className={styles.toggleSlider} />
              </label>
            </div>
          </section>

          {/* Appearance Settings */}
          <section className={styles.settingsSection}>
            <h2 className={styles.sectionTitle}>Appearance</h2>
            
            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Theme</label>
                <p className={styles.settingDescription}>
                  Choose your preferred color scheme
                </p>
              </div>
              <select
                value={settings.theme}
                onChange={(e) => handleSettingChange('theme', e.target.value)}
                className={styles.select}
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>
          </section>

          {/* Notifications Settings */}
          <section className={styles.settingsSection}>
            <h2 className={styles.sectionTitle}>Notifications</h2>
            
            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Enable notifications</label>
                <p className={styles.settingDescription}>
                  Receive notifications for important updates
                </p>
              </div>
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={settings.notifications}
                  onChange={(e) => handleSettingChange('notifications', e.target.checked)}
                  className={styles.toggleInput}
                />
                <span className={styles.toggleSlider} />
              </label>
            </div>
          </section>
        </div>

        <div className={styles.footer}>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className={styles.saveButton}
          >
            <Save size={18} />
            {isSaving ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>Sign Out</h3>
            </div>
            <div className={styles.modalBody}>
              <p>Are you sure you want to sign out? You'll need to sign in again to access your account.</p>
            </div>
            <div className={styles.modalFooter}>
              <button
                onClick={handleLogoutCancel}
                className={styles.cancelButton}
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                className={styles.confirmButton}
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
