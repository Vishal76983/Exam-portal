/**
 * Live Meeting Modal (Jitsi Meet Integration)
 *
 * Embeds a genuine Jitsi Meet room (`meet.jit.si`) with camera, microphone,
 * and screen-sharing iframe permissions. Detects offline / load errors clearly
 * instead of rendering fake meeting UI, and includes a direct "Open in New Tab"
 * fallback for browsers that block third-party iframes or permissions.
 */
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  ExternalLink,
  Info,
  Mic,
  MonitorUp,
  RefreshCw,
  Video,
  X
} from 'lucide-react';
import {
  extractJitsiRoomName,
  isJitsiMeetingUrl,
  validateMeetingUrl
} from '../../utils/sessionHelpers.js';

export default function JitsiMeetingModal({
  isOpen,
  title = 'Live Session',
  meetingUrl = '',
  meetingPlatform = 'Jitsi Meet',
  displayName = 'Participant',
  roleLabel = 'Teacher',
  subtitle = '',
  onClose,
  onMarkLive
}) {
  const [status, setStatus] = useState('checking'); // checking | ready | error | external
  const [errorMsg, setErrorMsg] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  const isJitsi = isJitsiMeetingUrl(meetingUrl);
  const urlError = validateMeetingUrl(meetingUrl);

  useEffect(() => {
    if (!isOpen) return;

    if (urlError) {
      setStatus('error');
      setErrorMsg(urlError);
      return;
    }

    if (!isJitsi) {
      setStatus('external');
      setErrorMsg('');
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setStatus('error');
      setErrorMsg(
        'No internet connection detected. Live Jitsi Meet rooms require an active network connection. Connect to the internet and retry.'
      );
      return;
    }

    setStatus('checking');
    setErrorMsg('');
    // Safety timeout: warn user if Jitsi iframe fails to respond within 12 seconds
    const timer = setTimeout(() => {
      setStatus((prev) => {
        if (prev === 'checking') {
          setErrorMsg(
            'Unable to confirm connection to Jitsi Meet. Your browser or network may be blocking embedded meeting frames. Use "Open in New Tab" below to join directly.'
          );
          return 'error';
        }
        return prev;
      });
    }, 12000);

    return () => clearTimeout(timer);
  }, [isOpen, meetingUrl, isJitsi, urlError, reloadNonce]);

  if (!isOpen) return null;

  const roomName = extractJitsiRoomName(meetingUrl);
  const embedSrc = isJitsi
    ? `${meetingUrl.split('#')[0]}#config.prejoinPageEnabled=true&config.disableDeepLinking=true&userInfo.displayName=${encodeURIComponent(displayName)}`
    : meetingUrl;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        backgroundColor: 'rgba(15, 29, 52, 0.78)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '1080px',
          background: '#FFFFFF',
          borderRadius: '14px',
          overflow: 'hidden',
          boxShadow: '0 24px 60px rgba(10, 22, 42, 0.45)',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '92vh'
        }}
      >
        {/* Header */}
        <div
          style={{
            background: '#142B4A',
            color: '#FFFFFF',
            padding: '14px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'rgba(142, 197, 245, 0.18)',
                color: '#8EC5F5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Video size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: '0.98rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {title}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#B7D7F6' }}>
                {meetingPlatform} • Room: {roomName} {subtitle ? `• ${subtitle}` : ''}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            {!urlError && (
              <a
                href={meetingUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '8px',
                  background: '#3478C8',
                  color: '#FFFFFF',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  textDecoration: 'none'
                }}
              >
                <ExternalLink size={14} />
                Open in New Tab
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close meeting window"
              style={{
                background: 'rgba(255,255,255,0.12)',
                border: 'none',
                color: '#FFFFFF',
                borderRadius: '8px',
                padding: '7px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Permissions & Recording Transparency Bar */}
        <div
          style={{
            background: '#F3F6FB',
            borderBottom: '1px solid #E2E8F0',
            padding: '8px 20px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            fontSize: '0.76rem',
            color: '#334155'
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '14px' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Mic size={13} color="#3478C8" /> Microphone enabled
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Camera size={13} color="#3478C8" /> Camera enabled
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <MonitorUp size={13} color="#3478C8" /> Screen share enabled
            </span>
          </div>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#475569' }}>
            <Info size={13} />
            {roleLabel === 'Teacher'
              ? 'Demo Jitsi rooms do not auto-record. Record locally and upload the MP4/WebM after completion.'
              : 'Allow camera & microphone permissions when prompted by Jitsi Meet.'}
          </span>
        </div>

        {/* Meeting Body */}
        <div style={{ position: 'relative', flex: 1, minHeight: '480px', background: '#0F172A' }}>
          {status === 'error' ? (
            <div
              style={{
                height: '100%',
                minHeight: '480px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '32px',
                textAlign: 'center',
                color: '#E2E8F0',
                gap: '14px'
              }}
            >
              <AlertTriangle size={40} color="#FBBF24" />
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#FFFFFF' }}>
                Could Not Connect to Live Meeting
              </h3>
              <p style={{ margin: 0, maxWidth: '520px', fontSize: '0.88rem', color: '#CBD5E1', lineHeight: 1.5 }}>
                {errorMsg}
              </p>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={() => setReloadNonce((n) => n + 1)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '9px 16px',
                    borderRadius: '8px',
                    border: '1px solid #8EC5F5',
                    background: 'transparent',
                    color: '#FFFFFF',
                    fontWeight: 600,
                    fontSize: '0.84rem',
                    cursor: 'pointer'
                  }}
                >
                  <RefreshCw size={15} />
                  Retry Connection
                </button>
                {!urlError && (
                  <a
                    href={meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '9px 16px',
                      borderRadius: '8px',
                      background: '#3478C8',
                      color: '#FFFFFF',
                      fontWeight: 600,
                      fontSize: '0.84rem',
                      textDecoration: 'none'
                    }}
                  >
                    <ExternalLink size={15} />
                    Open {meetingPlatform} in New Tab
                  </a>
                )}
              </div>
            </div>
          ) : status === 'external' ? (
            <div
              style={{
                height: '100%',
                minHeight: '420px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '32px',
                textAlign: 'center',
                color: '#E2E8F0',
                gap: '14px'
              }}
            >
              <Video size={40} color="#8EC5F5" />
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#FFFFFF' }}>
                External Meeting Platform ({meetingPlatform})
              </h3>
              <p style={{ margin: 0, maxWidth: '500px', fontSize: '0.88rem', color: '#CBD5E1', lineHeight: 1.5 }}>
                {meetingPlatform} does not allow embedded iframes in browsers. Launch the meeting directly in a new tab using the button below.
              </p>
              <a
                href={meetingUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onMarkLive && onMarkLive()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 20px',
                  borderRadius: '8px',
                  background: '#3478C8',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  textDecoration: 'none'
                }}
              >
                <ExternalLink size={16} />
                Launch {meetingPlatform} Meeting
              </a>
            </div>
          ) : (
            <iframe
              key={`${meetingUrl}-${reloadNonce}`}
              title={`${title} — Jitsi Meet`}
              src={embedSrc}
              allow="camera; microphone; display-capture; fullscreen; autoplay; clipboard-write"
              allowFullScreen
              onLoad={() => {
                setStatus('ready');
                if (onMarkLive) onMarkLive();
              }}
              onError={() => {
                setStatus('error');
                setErrorMsg(
                  'Failed to load the Jitsi Meet room. Please check your internet connection or use "Open in New Tab".'
                );
              }}
              style={{
                width: '100%',
                height: '520px',
                border: 'none',
                display: 'block'
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
