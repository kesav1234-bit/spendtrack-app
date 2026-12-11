import React from 'react';
import { CalendarDays, Camera, Check, Mail, Pencil, ShieldCheck, Trash2, Upload, X } from 'lucide-react';
import { ProfilePhotoCropper } from '../components/ProfilePhotoCropper';
import { useAuth } from '../context/AuthContext';
import { validateProfilePhotoFile } from '../utils/profilePhoto';

export const ProfilePage: React.FC = () => {
  const {
    activeUser,
    updateProfile,
    sendEmailChangeCode,
    confirmEmailChange,
    cancelEmailChange,
    updateProfilePhoto,
  } = useAuth();
  const [isEditing, setIsEditing] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [firstName, setFirstName] = React.useState(activeUser?.name ?? '');
  const [lastName, setLastName] = React.useState(activeUser?.lastName ?? '');
  const [username, setUsername] = React.useState(activeUser?.username ?? '');
  const [emailChangePending, setEmailChangePending] = React.useState(false);
  const [emailChangeDestination, setEmailChangeDestination] = React.useState('');
  const [emailCode, setEmailCode] = React.useState('');
  const [error, setError] = React.useState('');
  const [status, setStatus] = React.useState('');
  const [isPhotoSaving, setIsPhotoSaving] = React.useState(false);
  const [photoError, setPhotoError] = React.useState('');
  const [photoStatus, setPhotoStatus] = React.useState('');
  const [cropFile, setCropFile] = React.useState<File | null>(null);
  const photoInputRef = React.useRef<HTMLInputElement>(null);

  if (!activeUser) {
    return <p className="text-sm text-slate-500">No signed-in profile is available.</p>;
  }

  const displayName = [activeUser.name, activeUser.lastName].filter(Boolean).join(' ');

  const startEditing = () => {
    setFirstName(activeUser.name);
    setLastName(activeUser.lastName);
    setUsername(activeUser.username);
    setEmailChangePending(false);
    setEmailChangeDestination('');
    setEmailCode('');
    setError('');
    setStatus('');
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setFirstName(activeUser.name);
    setLastName(activeUser.lastName);
    setUsername(activeUser.username);
    setEmailChangePending(false);
    setEmailChangeDestination('');
    setEmailCode('');
    setError('');
    setIsEditing(false);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setStatus('');

    const normalizedFirstName = firstName.trim();
    const normalizedLastName = lastName.trim();
    const normalizedUsername = username.trim().toLowerCase();
    const usernamePattern = /^[a-z0-9._-]{3,24}$/;
    const emailPattern = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

    if (!normalizedFirstName || normalizedFirstName.length > 100) {
      setError('Enter a first name between 1 and 100 characters.');
      return;
    }
    if (normalizedLastName.length > 100) {
      setError('Last name must be 100 characters or fewer.');
      return;
    }
    if (!usernamePattern.test(normalizedUsername) && !emailPattern.test(normalizedUsername)) {
      setError('Enter a 3–24 character username or a valid email address.');
      return;
    }
    if (normalizedUsername !== activeUser.username && !emailPattern.test(normalizedUsername)) {
      setError('Enter a valid email address to change your sign-in email.');
      return;
    }

    setIsSaving(true);
    try {
      if (normalizedUsername !== activeUser.username) {
        const result = await sendEmailChangeCode(normalizedUsername);
        if (!result.ok) {
          setError(result.error ?? 'Could not send an email verification code.');
          return;
        }
        setEmailChangePending(true);
        setEmailChangeDestination(result.destination ?? 'your current email address');
        setEmailCode('');
        setStatus('');
        return;
      }

      const result = await updateProfile({
        firstName: normalizedFirstName,
        lastName: normalizedLastName,
        username: normalizedUsername,
      });
      if (!result.ok) {
        setError(result.error ?? 'Could not update your profile.');
        return;
      }

      setFirstName(normalizedFirstName);
      setLastName(normalizedLastName);
      setUsername(normalizedUsername);
      setIsEditing(false);
      setStatus('Profile updated successfully.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEmailCodeSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setStatus('');
    if (!/^[0-9]{4}$/.test(emailCode)) {
      setError('Enter the 4-digit verification code.');
      return;
    }

    setIsSaving(true);
    try {
      const result = await confirmEmailChange({
        code: emailCode,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      });
      if (!result.ok) {
        setError(result.error ?? 'Could not verify the email change.');
        return;
      }

      setUsername(username.trim().toLowerCase());
      setFirstName(firstName.trim());
      setLastName(lastName.trim());
      setEmailChangePending(false);
      setEmailCode('');
      setIsEditing(false);
      setStatus('Your sign-in email has been changed.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEmailChange = async () => {
    setError('');
    setIsSaving(true);
    try {
      const result = await cancelEmailChange();
      if (!result.ok) {
        setError(result.error ?? 'Could not cancel email verification.');
        return;
      }
      cancelEditing();
    } finally {
      setIsSaving(false);
    }
  };

  const handlePhotoSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setPhotoError('');
    setPhotoStatus('');
    try {
      validateProfilePhotoFile(file);
      setCropFile(file);
    } catch (photoUpdateError) {
      setPhotoError(
        photoUpdateError instanceof Error
          ? photoUpdateError.message
          : 'Could not read the selected image.'
      );
    } finally {
      input.value = '';
    }
  };

  const handleCroppedPhotoSave = async (avatarDataUrl: string) =>
    updateProfilePhoto(avatarDataUrl);

  const handlePhotoRemove = async () => {
    setPhotoError('');
    setPhotoStatus('');
    setIsPhotoSaving(true);
    try {
      const result = await updateProfilePhoto(null);
      if (!result.ok) {
        setPhotoError(result.error ?? 'Could not remove your profile photo.');
        return;
      }
      setPhotoStatus('Profile photo removed.');
    } finally {
      setIsPhotoSaving(false);
    }
  };

  const createdAt = new Date(activeUser.createdAt);
  const memberSince = Number.isNaN(createdAt.getTime())
    ? activeUser.createdAt
    : new Intl.DateTimeFormat('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }).format(createdAt);
  const details = [
    { label: 'First name', value: activeUser.name },
    { label: 'Last name', value: activeUser.lastName || '—' },
    { label: 'Email or username', value: activeUser.username },
    { label: 'Member since', value: memberSince },
    { label: 'Account ID', value: activeUser.id },
  ];

  return (
    <article className="w-full max-w-5xl py-4">
      <header className="flex flex-col items-center gap-5 border-b border-slate-200 pb-8 text-center sm:flex-row sm:text-left">
        <div className="flex flex-col items-center gap-2 sm:items-start">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-4xl font-bold text-white shadow-md shadow-emerald-900/10 ring-4 ring-emerald-100">
            {activeUser.avatarDataUrl ? (
              <img
                src={activeUser.avatarDataUrl}
                alt={`Profile photo for ${displayName}`}
                className="h-full w-full object-cover"
              />
            ) : (
              activeUser.name.charAt(0).toUpperCase()
            )}
          </div>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label="Choose a profile photo"
            className="hidden"
            onChange={handlePhotoSelect}
          />
          <div className="flex flex-wrap items-center justify-center gap-1 sm:justify-start">
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              disabled={isPhotoSaving || Boolean(cropFile)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-emerald-700 hover:text-emerald-600 disabled:cursor-wait disabled:opacity-60"
            >
              {activeUser.avatarDataUrl ? (
                <Camera className="h-3.5 w-3.5" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              {isPhotoSaving
                ? 'Saving...'
                : activeUser.avatarDataUrl
                  ? 'Change photo'
                  : 'Upload photo'}
            </button>
            {activeUser.avatarDataUrl && (
              <button
                type="button"
                onClick={handlePhotoRemove}
                disabled={isPhotoSaving}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-500 hover:text-rose-600 disabled:cursor-wait disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500">JPG, PNG, or WebP up to 15 MB</p>
          {photoError && (
            <p className="max-w-56 text-xs text-rose-600" role="alert">
              {photoError}
            </p>
          )}
          {photoStatus && (
            <p className="text-xs text-emerald-700" role="status">
              {photoStatus}
            </p>
          )}
        </div>
        <div>
          <p className="text-sm font-semibold text-emerald-700">SpendTrack account</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{displayName}</h2>
          <p className="mt-1 break-all text-sm text-slate-500">{activeUser.username}</p>
          <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
            <CalendarDays className="h-4 w-4 text-emerald-600" />
            Member since {memberSince}
          </p>
        </div>
      </header>

      <section className="mt-8" aria-labelledby="profile-details-heading">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h3 id="profile-details-heading" className="text-lg font-semibold text-slate-900">
            Profile details
          </h3>
          {!isEditing && (
            <button
              type="button"
              onClick={startEditing}
              className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-600"
            >
              <Pencil className="h-4 w-4" />
              Edit profile
            </button>
          )}
        </div>

        {status && <p className="mb-5 text-sm font-medium text-emerald-700" role="status">{status}</p>}

        {isEditing ? emailChangePending ? (
          <form onSubmit={handleEmailCodeSubmit} className="max-w-xl space-y-6">
            <p className="text-sm text-slate-600">
              Enter the 4-digit code sent to <strong className="font-semibold text-slate-900">{emailChangeDestination}</strong> to change your sign-in email to{' '}
              <strong className="break-all font-semibold text-slate-900">{username}</strong>.
            </p>
            <label className="block max-w-xs text-xs font-medium text-slate-500" htmlFor="profile-email-code">
              4-digit verification code
              <input
                id="profile-email-code"
                name="emailCode"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{4}"
                maxLength={4}
                required
                value={emailCode}
                onChange={(event) => setEmailCode(event.target.value.replace(/\D/g, '').slice(0, 4))}
                className="mt-2 w-full border-0 border-b border-slate-300 bg-transparent px-0 py-2 text-sm font-medium tracking-[0.3em] text-slate-900 outline-none transition-colors focus:border-emerald-600 focus:ring-0"
              />
            </label>
            {error && (
              <p className="text-sm font-medium text-rose-600" role="alert">
                {error}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={isSaving || emailCode.length !== 4}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-wait disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4" />
                {isSaving ? 'Verifying...' : 'Verify and change email'}
              </button>
              <button
                type="button"
                onClick={handleCancelEmailChange}
                disabled={isSaving}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
              <label className="block text-xs font-medium text-slate-500" htmlFor="profile-first-name">
                First name
                <input
                  id="profile-first-name"
                  name="firstName"
                  autoComplete="given-name"
                  maxLength={100}
                  required
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  className="mt-2 w-full border-0 border-b border-slate-300 bg-transparent px-0 py-2 text-sm font-medium text-slate-900 outline-none transition-colors focus:border-emerald-600 focus:ring-0"
                />
              </label>
              <label className="block text-xs font-medium text-slate-500" htmlFor="profile-last-name">
                Last name
                <input
                  id="profile-last-name"
                  name="lastName"
                  autoComplete="family-name"
                  maxLength={100}
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  className="mt-2 w-full border-0 border-b border-slate-300 bg-transparent px-0 py-2 text-sm font-medium text-slate-900 outline-none transition-colors focus:border-emerald-600 focus:ring-0"
                />
              </label>
              <label className="block text-xs font-medium text-slate-500" htmlFor="profile-username">
                Email or username
                <input
                  id="profile-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  maxLength={254}
                  required
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  className="mt-2 w-full border-0 border-b border-slate-300 bg-transparent px-0 py-2 text-sm font-medium text-slate-900 outline-none transition-colors focus:border-emerald-600 focus:ring-0"
                />
              </label>
            </div>
            <p className="text-xs text-slate-500">
              Changing your sign-in email requires a 4-digit code sent to your current email.
            </p>
            {error && (
              <p className="text-sm font-medium text-rose-600" role="alert">
                {error}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-wait disabled:opacity-60"
              >
                {username.trim().toLowerCase() !== activeUser.username ? (
                  <Mail className="h-4 w-4" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                {isSaving
                  ? 'Saving...'
                  : username.trim().toLowerCase() !== activeUser.username
                    ? 'Send verification code'
                    : 'Save changes'}
              </button>
              <button
                type="button"
                onClick={cancelEditing}
                disabled={isSaving}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {details.map(({ label, value }) => (
              <div key={label}>
                <dt className="text-xs font-medium text-slate-500">{label}</dt>
                <dd className="mt-2 min-h-8 break-all border-b border-slate-300 pb-2 text-sm font-medium text-slate-900">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </section>
      {cropFile && (
        <ProfilePhotoCropper
          file={cropFile}
          onCancel={() => setCropFile(null)}
          onSave={handleCroppedPhotoSave}
          onComplete={() => {
            setCropFile(null);
            setPhotoStatus('Profile photo updated.');
          }}
        />
      )}
    </article>
  );
};
