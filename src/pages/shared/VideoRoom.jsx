import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import io from 'socket.io-client';
import { useAuth } from '../../context/AuthContext';

const SOCKET_URL = 'http://localhost:5000';

export default function VideoRoom() {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [status, setStatus] = useState('Requesting camera and microphone…');
  const [error, setError] = useState('');
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [remoteConnected, setRemoteConnected] = useState(false);
  const localVideo = useRef(null);
  const remoteVideo = useRef(null);
  const peer = useRef(null);
  const socket = useRef(null);
  const localStream = useRef(null);
  const makingOffer = useRef(false);
  const pendingCandidates = useRef([]);

  const createPeer = useCallback(() => {
    if (peer.current) return peer.current;
    const connection = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    peer.current = connection;
    localStream.current?.getTracks().forEach((track) => connection.addTrack(track, localStream.current));
    connection.ontrack = (event) => {
      if (remoteVideo.current) remoteVideo.current.srcObject = event.streams[0];
      setRemoteConnected(true);
      setStatus('Connected to your consultation');
    };
    connection.onicecandidate = (event) => {
      if (event.candidate) socket.current?.emit('consultation:signal', { appointmentId, type: 'candidate', candidate: event.candidate });
    };
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === 'failed') setError('Connection failed. Check your network and try rejoining.');
      if (connection.connectionState === 'disconnected') setStatus('Connection interrupted…');
    };
    return connection;
  }, [appointmentId]);

  useEffect(() => {
    let cancelled = false;
    async function joinConsultation() {
      try {
        if (!appointmentId) throw new Error('Open this video visit from an appointment in your dashboard.');
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access requires localhost or a secure HTTPS connection.');
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (cancelled) { stream.getTracks().forEach((track) => track.stop()); return; }
        localStream.current = stream;
        if (localVideo.current) localVideo.current.srcObject = stream;
        const connection = io(SOCKET_URL, { auth: { token } });
        socket.current = connection;
        connection.on('connect_error', (err) => setError(err.message || 'Could not connect to the video service.'));
        connection.on('consultation:error', (message) => setError(message));
        connection.on('consultation:peer-joined', async () => {
          try {
            const rtc = createPeer();
            makingOffer.current = true;
            const offer = await rtc.createOffer();
            await rtc.setLocalDescription(offer);
            connection.emit('consultation:signal', { appointmentId, type: 'offer', description: rtc.localDescription });
          } catch (err) { setError(`Could not start the call: ${err.message}`); }
          finally { makingOffer.current = false; }
        });
        connection.on('consultation:signal', async (signal) => {
          try {
            const rtc = createPeer();
            if (signal.type === 'offer') {
              await rtc.setRemoteDescription(signal.description);
              for (const candidate of pendingCandidates.current) await rtc.addIceCandidate(candidate);
              pendingCandidates.current = [];
              const answer = await rtc.createAnswer();
              await rtc.setLocalDescription(answer);
              connection.emit('consultation:signal', { appointmentId, type: 'answer', description: rtc.localDescription });
            } else if (signal.type === 'answer' && rtc.signalingState === 'have-local-offer') {
              await rtc.setRemoteDescription(signal.description);
              for (const candidate of pendingCandidates.current) await rtc.addIceCandidate(candidate);
              pendingCandidates.current = [];
            } else if (signal.type === 'candidate' && signal.candidate) {
              if (rtc.remoteDescription) await rtc.addIceCandidate(signal.candidate);
              else pendingCandidates.current.push(signal.candidate);
            }
          } catch (err) { setError(`Video setup failed: ${err.message}`); }
        });
        connection.on('consultation:peer-left', () => {
          setRemoteConnected(false);
          if (remoteVideo.current) remoteVideo.current.srcObject = null;
          setStatus('The other participant left the consultation.');
          peer.current?.close();
          peer.current = null;
        });
        connection.on('connect', () => {
          connection.emit('consultation:join', { appointmentId });
          setStatus('Waiting for the other participant to join…');
        });
      } catch (err) {
        if (!cancelled) {
          setStatus(err.name === 'NotAllowedError' ? 'Camera and microphone access blocked' : 'Unable to start video');
          setError(err.name === 'NotAllowedError' ? 'Camera or microphone permission was blocked. Allow access in your browser, then reload.' : err.message);
        }
      }
    }
    joinConsultation();
    return () => {
      cancelled = true;
      socket.current?.emit('consultation:leave', { appointmentId });
      socket.current?.disconnect();
      peer.current?.close();
      localStream.current?.getTracks().forEach((track) => track.stop());
      if (localVideo.current) localVideo.current.srcObject = null;
      if (remoteVideo.current) remoteVideo.current.srcObject = null;
      peer.current = null;
      localStream.current = null;
    };
  }, [appointmentId, token, createPeer]);

  const toggleTrack = (kind) => {
    const track = localStream.current?.getTracks().find((item) => item.kind === kind);
    if (track) {
      track.enabled = !track.enabled;
      if (kind === 'video') setCameraEnabled(track.enabled);
      else setMicEnabled(track.enabled);
    }
  };

  const endCall = () => {
    socket.current?.emit('consultation:leave', { appointmentId });
    navigate(user?.role === 'doctor' ? '/doctor/appointments' : '/patient/appointments');
  };

  return (
    <section className="video-consultation-page">
      <div className="video-consultation-header">
        <div>
          <p className="video-eyebrow">{user?.role === 'doctor' ? 'Doctor Visit' : 'Patient Visit'}</p>
          <h1>📹 Video Consultation</h1>
          <p className="video-status-text">{status}</p>
        </div>
        <Link className="btn btn-outline" to={user?.role === 'doctor' ? '/doctor/appointments' : '/patient/appointments'}>
          Back to Appointments
        </Link>
      </div>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <div className="video-grid">
        <div className="video-tile">
          <video ref={localVideo} autoPlay muted playsInline />
          <span className="video-user-label">You ({user?.name || user?.role})</span>
        </div>
        <div className="video-tile">
          <video ref={remoteVideo} autoPlay playsInline />
          <span className="video-user-label">{remoteConnected ? 'Connected Participant' : 'Waiting for doctor/patient to connect…'}</span>
        </div>
      </div>
      <div className="video-controls">
        <button type="button" className="btn btn-secondary" onClick={() => toggleTrack('audio')}>
          {micEnabled ? '🎙️ Mute Microphone' : '🔇 Unmute Microphone'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => toggleTrack('video')}>
          {cameraEnabled ? '📷 Turn Camera Off' : '📹 Turn Camera On'}
        </button>
        <button type="button" className="btn btn-danger" onClick={endCall}>
          ❌ End Consultation
        </button>
      </div>
      <p className="video-note">
        🔒 Encrypted WebRTC peer-to-peer telehealth visit. Consultation notes and prescriptions will be saved to your dashboard upon completion.
      </p>
    </section>
  );
}
