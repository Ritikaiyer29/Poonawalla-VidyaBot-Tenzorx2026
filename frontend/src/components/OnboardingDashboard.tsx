import React, { useState, useEffect, useRef } from 'react';
import { 
  useDaily, DailyVideo, useParticipantIds, useLocalParticipant 
} from '@daily-co/daily-react';
import { 
  Mic, Camera, ShieldCheck, MapPin, UserCheck, 
  AlertCircle, Activity, Fingerprint, Zap, PhoneOff 
} from 'lucide-react';

const OnboardingDashboard: React.FC = () => {
  const callObject = useDaily();
  const participantIds = useParticipantIds();
  const localParticipant = useLocalParticipant();
  
  const [isLive, setIsLive] = useState(false);
  const [socket, setSocket] = useState<WebSocket | null>(null);
  
  // AI State - Now controlled by the Backend
  const [aiIntelligence, setAiIntelligence] = useState({
    transcript: "System ready. Initialize session to begin...",
    age: "---",
    riskScore: "Waiting...",
    location: "Detecting...",
    liveness: "0%",
    status: "STANDBY"
  });

  // 1. Establish WebSocket Connection (The Neural Link)
  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8000/ws/onboarding");
    
    ws.onopen = () => console.log("Connected to Vidya-Bot Backend");
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      // Update UI based on Vision signals from Step 2
      if (data.type === "IDENTITY_UPDATE") {
        setAiIntelligence(prev => ({
          ...prev,
          age: data.age ? `${data.age} yrs` : "Analyzing...",
          status: data.isCentered ? "VERIFIED" : "CENTER FACE",
          liveness: data.confidence ? `${(data.confidence * 100).toFixed(1)}%` : prev.liveness
        }));
      }
    };

    setSocket(ws);
    return () => ws.close();
  }, []);

  // 2. The Frame Capture Loop (Sends image to Python every 3 seconds)
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isLive && socket && socket.readyState === WebSocket.OPEN) {
      interval = setInterval(() => {
        const videoElement = document.querySelector('video[data-local="true"]') as HTMLVideoElement;
        
        if (videoElement && videoElement.readyState === 4) {
          const canvas = document.createElement('canvas');
          canvas.width = videoElement.videoWidth;
          canvas.height = videoElement.videoHeight;
          const ctx = canvas.getContext('2d');
          
          if (ctx) {
            ctx.drawImage(videoElement, 0, 0);
            // Compress to 0.5 quality to keep TAT (Turnaround Time) low
            const base64Image = canvas.toDataURL('image/jpeg', 0.5);
            
            socket.send(JSON.stringify({
              type: "VIDEO_FRAME",
              image: base64Image
            }));
          }
        }
      }, 3000); 
    }

    return () => clearInterval(interval);
  }, [isLive, socket]);

  const startOnboarding = async () => {
    if (!callObject) return;
    try {
      // REPLACE with your actual Daily Room URL
      await callObject.join({ url: 'https://your-domain.daily.co/vidya-bot-room' });
      setIsLive(true);
    } catch (e) {
      console.error("Join failed", e);
    }
  };

  const leaveCall = async () => {
    if (!callObject) return;
    await callObject.leave();
    setIsLive(false);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col antialiased text-slate-900 font-sans">
      {/* Header */}
      <header className="h-20 bg-[#28335D] px-10 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-3 text-white">
          <Zap className="text-white fill-current" size={24} />
          <div>
            <h1 className="text-xl font-black tracking-tight uppercase">
              Poonawalla <span className="text-[#E4281A]">Vidya-Bot</span>
            </h1>
            <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Agentic Onboarding</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full border border-white/20">
          <Activity size={14} className={isLive ? "text-green-400 animate-pulse" : "text-slate-400"} />
          <span className="text-xs font-bold text-white uppercase tracking-tighter">
            {aiIntelligence.status}
          </span>
        </div>
      </header>

      <main className="flex-1 p-8 grid grid-cols-12 gap-8 max-w-[1600px] mx-auto w-full">
        {/* VIEWPORT */}
        <div className="col-span-8 flex flex-col gap-6">
          <div className="relative bg-slate-900 rounded-[32px] aspect-video shadow-2xl overflow-hidden border-[8px] border-white">
            {!isLive ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                <button onClick={startOnboarding} className="px-10 py-4 bg-[#E4281A] text-white rounded-2xl font-bold text-lg shadow-xl hover:scale-105 transition-all">
                  Initialize Secure Session
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 h-full p-4">
                {participantIds.map((id) => (
                  <div key={id} className="relative rounded-2xl overflow-hidden bg-slate-800">
                    <DailyVideo sessionId={id} type="video" className="w-full h-full object-cover" />
                    <div className="absolute bottom-4 left-4 bg-black/40 backdrop-blur-md px-3 py-1 rounded-lg border border-white/10">
                      <span className="text-[10px] font-bold text-white uppercase">
                        {id === localParticipant?.session_id ? 'Applicant' : 'Officer'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Transcript Area */}
          <div className="bg-white rounded-[24px] p-8 border border-slate-200 shadow-sm">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Neural Transcript</h3>
            <p className="text-lg text-slate-600 font-medium italic">"{aiIntelligence.transcript}"</p>
          </div>
        </div>

        {/* SIDEBAR */}
        <div className="col-span-4 flex flex-col gap-6">
          <div className="bg-white rounded-[32px] p-8 border border-slate-200 shadow-sm flex flex-col gap-6 relative">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">Identity Guard</h3>
              <UserCheck className="text-[#E4281A]" size={18} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">AI Age Est.</p>
                <p className="text-2xl font-black text-slate-800">{aiIntelligence.age}</p>
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Liveness</p>
                <p className="text-2xl font-black text-green-600">{aiIntelligence.liveness}</p>
              </div>
            </div>
          </div>

          <div className="bg-[#28335D] rounded-[32px] p-8 text-white shadow-xl">
             <h3 className="text-sm font-bold mb-6 flex items-center gap-2">
              <ShieldCheck className="text-[#E4281A]" /> Underwriting Engine
            </h3>
            <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
              <p className="text-[10px] text-white/50 font-bold uppercase mb-1">Real-time Risk</p>
              <p className="text-xl font-bold">{aiIntelligence.riskScore}</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default OnboardingDashboard;