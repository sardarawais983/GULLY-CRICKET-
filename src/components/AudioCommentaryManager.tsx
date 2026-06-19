import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, Square, Play, Pause, Trash2, Volume2, Radio, Info } from 'lucide-react';
import { RecordedCommentary } from '../types';
import { speakCommentary } from '../utils/commentaryGenerator';

interface AudioCommentaryManagerProps {
  currentBallLabel: string; // e.g., "Over 1.4"
  commentaryText: string; // Current AI generated text
  onAddVoiceRecord: (audioUrl: string, duration: number) => void;
  recordedCommentaries: RecordedCommentary[];
  onDeleteCommentary: (id: string) => void;
}

export default function AudioCommentaryManager({
  currentBallLabel,
  commentaryText,
  onAddVoiceRecord,
  recordedCommentaries,
  onDeleteCommentary,
}: AudioCommentaryManagerProps) {
  
  const [isRecording, setIsRecording] = useState(false);
  const [isAutoSpeak, setIsAutoSpeak] = useState(true);
  const [recordDuration, setRecordDuration] = useState(0);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  // Automatically read commentary aloud if enabled and change detected
  useEffect(() => {
    if (isAutoSpeak && commentaryText) {
      speakCommentary(commentaryText);
    }
  }, [commentaryText, isAutoSpeak]);

  // Handle timer for recording length
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordDuration((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordDuration(0);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const startRecording = async () => {
    setRecordingError(null);
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);
        
        // Stop all track streams to release microphone
        stream.getTracks().forEach(track => track.stop());
        
        onAddVoiceRecord(audioUrl, recordDuration || 1);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err: any) {
      console.error("Recording error: ", err);
      setRecordingError("Microphone access denied or offline audio device error.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const playRecordedCommentary = (item: RecordedCommentary) => {
    if (playingId === item.id) {
      // Pause
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
      }
      setPlayingId(null);
    } else {
      // Play new or resume
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
      }

      const audio = new Audio(item.audioUrl);
      activeAudioRef.current = audio;
      setPlayingId(item.id);

      audio.play().catch((err) => {
        console.error("Error playing audio: ", err);
        setPlayingId(null);
      });

      audio.onended = () => {
        setPlayingId(null);
      };
    }
  };

  const speakTextManually = () => {
    if (commentaryText) {
      speakCommentary(commentaryText);
    }
  };

  return (
    <div id="commentary-panel-root" className="bg-slate-900/40 border border-slate-700 rounded-xl p-6 shadow-xl space-y-5">
      
      {/* Title Section */}
      <div className="flex items-center justify-between border-b border-slate-700 pb-3">
        <div className="flex items-center gap-2">
          <Radio className="w-5 h-5 text-orange-500 animate-bounce" />
          <h2 className="font-bold text-sm uppercase tracking-wider text-slate-200">Live Voice Commentary</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-450">Auto Narrate (TTS)</span>
          <button
            type="button"
            onClick={() => setIsAutoSpeak(!isAutoSpeak)}
            className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 focus:outline-none ${
              isAutoSpeak ? 'bg-orange-650 bg-orange-600' : 'bg-slate-800 border border-slate-700'
            }`}
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform duration-200 ${
                isAutoSpeak ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* AI Live Generated Commentary */}
      <div className="bg-slate-950/40 border border-slate-700/50 rounded p-4 flex flex-col justify-between gap-3 relative overflow-hidden">
        <div className="absolute top-0 right-0 py-1 px-2.5 bg-orange-500/10 border-l border-b border-orange-500/20 rounded-bl text-[9px] font-bold uppercase tracking-widest text-orange-400">
          Commentary Script (Urdu/Hindi/English)
        </div>

        <p className="text-xs font-semibold text-slate-200 italic leading-relaxed pt-3">
          {commentaryText || "Generate match events to see translation & custom commentary scripts here."}
        </p>

        {commentaryText && (
          <div className="flex justify-end gap-2 mt-1">
            <button
              type="button"
              onClick={speakTextManually}
              className="bg-slate-800 hover:bg-slate-750 border border-slate-700 text-[10px] font-bold uppercase tracking-wider py-1.5 px-3 rounded flex items-center gap-1.5 text-slate-300 transition"
            >
              <Volume2 className="w-3.5 h-3.5" /> Read Aloud (🔊 TTS)
            </button>
          </div>
        )}
      </div>

      {/* Recording Console */}
      <div className="border border-slate-700 rounded p-4 bg-slate-950/20 text-center flex flex-col items-center justify-center gap-3">
        
        <p className="text-[10px] font-bold text-slate-500 tracking-widest uppercase">
          COMMENTARY RECORDER FOR <span className="text-orange-500 font-extrabold">{currentBallLabel}</span>
        </p>

        {isRecording ? (
          <div className="flex flex-col items-center gap-2">
            {/* Visual waveform pulsing */}
            <div className="flex items-center gap-1.5 h-6">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((bar) => (
                <motion.div
                  key={bar}
                  animate={{ height: [8, 24, 8] }}
                  transition={{
                    duration: 0.6 + Math.random() * 0.4,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="w-1 bg-orange-500 rounded-full"
                />
              ))}
            </div>

            <span className="text-xs font-mono font-bold text-orange-400 uppercase tracking-widest">
              🎙️ RECORDING LIVE commentary... {recordDuration}s
            </span>

            <button
              type="button"
              onClick={stopRecording}
              className="bg-orange-600 hover:bg-orange-550 text-white rounded-full p-4 transition shadow-lg shadow-orange-500/25 border border-orange-450"
            >
              <Square className="w-6 h-6 fill-white" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={startRecording}
              className="bg-orange-650 bg-orange-600 hover:bg-orange-500 text-white rounded-full p-4 transition-all hover:scale-105 shadow-xl shadow-orange-950/35 border border-orange-500"
            >
              <Mic className="w-6 h-6 stroke-[2.5]" />
            </button>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">
              Tap mic to record your voice-over reactions or commentary!
            </span>
          </div>
        )}

        {recordingError && (
          <p className="text-red-400 text-[10px] font-bold uppercase tracking-wider bg-red-950/20 py-1.5 px-3 border border-red-500/20 rounded">
            ⚠️ {recordingError}
          </p>
        )}
      </div>

      {/* Playlist / List of Recorded Commentary */}
      <div className="space-y-3">
        <h3 className="font-bold text-[10px] text-slate-500 uppercase tracking-widest flex items-center gap-2">
          🎙️ Recorded Match Playlist ({recordedCommentaries.length})
        </h3>

        {recordedCommentaries.length === 0 ? (
          <div className="text-center py-6 text-[10px] uppercase font-bold tracking-wider text-slate-500 bg-slate-950/10 border border-dashed border-slate-751 border-slate-700 rounded">
            No voice commentary recordings yet. Score balls & record live voice clips!
          </div>
        ) : (
          <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
            {recordedCommentaries.map((item) => (
              <div
                key={item.id}
                className="bg-slate-950/20 border border-slate-700 rounded p-3 flex justify-between items-center text-xs group hover:border-orange-500/30 transition-all"
              >
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => playRecordedCommentary(item)}
                    className="bg-slate-800 hover:bg-slate-700 text-orange-400 p-2.5 rounded border border-slate-700"
                  >
                    {playingId === item.id ? (
                      <Pause className="w-3.5 h-3.5 fill-orange-400 text-orange-400" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-orange-400 text-orange-400" />
                    )}
                  </button>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-xs text-orange-500">{item.ballLabel}</span>
                      <span className="text-[10px] text-slate-500 font-bold uppercase font-mono">({item.duration}s clip)</span>
                    </div>
                    <p className="text-slate-200 line-clamp-1 italic text-xs font-semibold">
                      {item.commentaryText}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteCommentary(item.id)}
                  className="text-slate-500 hover:text-red-400 p-1.5 transition opacity-75 group-hover:opacity-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
