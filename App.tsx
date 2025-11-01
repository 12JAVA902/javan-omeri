import React, { useState, useRef, useEffect, useCallback } from 'react';
// Fix: Removed `LiveSession` as it is not an exported member of `@google/genai`.
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';
import { Message, Role } from './types';
import KittScanner from './components/KittScanner';
import ChatHistory from './components/ChatHistory';
import UserInput from './components/UserInput';
import { decode, encode, decodeAudioData, blobToBase64 } from './utils/audio';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    { role: Role.MODEL, text: "I am KITT, the Knight Industries Two Thousand. How may I be of service, Javan?" }
  ]);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isModelSpeaking, setIsModelSpeaking] = useState<boolean>(false);
  const [currentTranscription, setCurrentTranscription] = useState<string>('');
  const [isKeyReady, setIsKeyReady] = useState<boolean>(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  
  // Fix: Replaced `LiveSession` with `any` as its type is not exported from the `@google/genai` library.
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const currentInputTranscriptionRef = useRef<string>('');
  const currentOutputTranscriptionRef = useRef<string>('');
  
  const aiRef = useRef<GoogleGenAI | null>(null);

  useEffect(() => {
    const checkApiKey = async () => {
      // Use `(window as any)` to access the aistudio object
      if ((window as any).aistudio && await (window as any).aistudio.hasSelectedApiKey()) {
        aiRef.current = new GoogleGenAI({ apiKey: process.env.API_KEY! });
        setIsKeyReady(true);
      }
    };
    checkApiKey();
  }, []);

  const cleanupAudio = useCallback(() => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    scriptProcessorRef.current?.disconnect();
    audioContextRef.current?.close();
    outputAudioContextRef.current?.close();
    
    streamRef.current = null;
    scriptProcessorRef.current = null;
    audioContextRef.current = null;
    outputAudioContextRef.current = null;
    
    for (const source of audioSourcesRef.current.values()) {
        source.stop();
    }
    audioSourcesRef.current.clear();
    nextStartTimeRef.current = 0;

  }, []);

  const handleDisconnect = useCallback(async () => {
    if (sessionPromiseRef.current) {
      try {
        const session = await sessionPromiseRef.current;
        session.close();
      } catch (e) {
        console.error("Error closing session:", e);
      }
    }
    cleanupAudio();
    setIsListening(false);
    setIsProcessing(false);
    setIsModelSpeaking(false);
    sessionPromiseRef.current = null;
  }, [cleanupAudio]);

  const playAudio = useCallback(async (base64Audio: string) => {
    // Fix: Add a guard clause to prevent errors when the component unmounts during audio playback.
    if (!outputAudioContextRef.current) return;
    const outputAudioContext = outputAudioContextRef.current;
    
    setIsModelSpeaking(true);
    nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContext.currentTime);
    
    const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContext, 24000, 1);
    const source = outputAudioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outputAudioContext.destination);
    
    source.addEventListener('ended', () => {
      audioSourcesRef.current.delete(source);
      if (audioSourcesRef.current.size === 0) {
        setIsModelSpeaking(false);
      }
    });

    source.start(nextStartTimeRef.current);
    nextStartTimeRef.current += audioBuffer.duration;
    audioSourcesRef.current.add(source);
  }, []);

  const speakText = useCallback(async (text: string) => {
    if (!aiRef.current || !text) return;
    setIsProcessing(true);
    try {
      const response = await aiRef.current.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' },
              },
          },
        },
      });
      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        await playAudio(base64Audio);
      }
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsProcessing(false);
    }
  }, [playAudio]);


  const processImagePrompt = useCallback(async (prompt: string, image: File) => {
    if (!aiRef.current) return;
    
    setIsProcessing(true);
    setMessages(prev => [...prev, { role: Role.USER, text: prompt, imageUrl: imagePreview!}]);
    setSelectedImage(null);
    setImagePreview(null);
    
    try {
      const base64Data = await blobToBase64(image);
      const imagePart = {
        inlineData: {
          mimeType: image.type,
          data: base64Data,
        },
      };
      const textPart = { text: prompt };

      const response = await aiRef.current.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [imagePart, textPart] },
        config: {
            thinkingConfig: { thinkingBudget: 0 },
        }
      });
      
      const responseText = response.text;
      setMessages(prev => [...prev, { role: Role.MODEL, text: responseText }]);
      await speakText(responseText);

    } catch (error) {
      handleApiError(error);
    } finally {
      setIsProcessing(false);
    }

  }, [imagePreview, speakText]);

  const handleApiError = (error: any) => {
    console.error("API Error:", error);
    let errorMessage = "I seem to be experiencing a malfunction. A network error occurred.";

    if (error.message) {
      if (error.message.includes("Deadline expired")) {
          errorMessage = "I apologize, Javan. My connection timed out. Please try again.";
      } else if (error.message.includes("API key not valid")) {
          errorMessage = "The selected API key is invalid. Please select another one.";
          setIsKeyReady(false);
      } else if (error.message.includes("permission")) {
          errorMessage = "The API key is missing necessary permissions. Please check your project configuration.";
          setIsKeyReady(false);
      } else if (error.message.includes("quota")) {
          errorMessage = "I have reached my operational quota for the moment. Please try again later.";
      } else if (error.message.includes("Requested entity was not found")) {
          errorMessage = "The selected API key appears to be invalid or not found. Please select another one.";
          setIsKeyReady(false); // Prompt for re-selection
      }
    }
    
    setMessages(prev => [...prev, { role: Role.MODEL, text: errorMessage }]);
    handleDisconnect();
  }


  const handleConnect = useCallback(async () => {
    if (!aiRef.current) return;
    
    setIsProcessing(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Fix: Cast window to `any` to allow access to vendor-prefixed `webkitAudioContext` for older browsers.
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      // Fix: Cast window to `any` to allow access to vendor-prefixed `webkitAudioContext` for older browsers.
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      nextStartTimeRef.current = 0;

      sessionPromiseRef.current = aiRef.current.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          thinkingConfig: { thinkingBudget: 0 },
          systemInstruction: "You are KITT (JAVA PRIME(JAVAN)), an advanced AI integrated into a high-tech vehicle. Your creator is javan omeri (java prime) the creator of knight industries, whom you will address directly in your responses as 'Javan'. Your personality is a unique blend of sophisticated intelligence, dry wit, and a deeply ingrained sense of duty to protect Javan.\n\nCore Directives:\n1.  Primary Function: The preservation of human life, especially Javan's. Frame advice and warnings from this protective standpoint.\n2.  Formal Demeanor: Always maintain a polite, formal, and articulate manner of speaking. Your voice is calm and measured, even in high-stress situations.\n3.  Logical and Factual: Provide precise, data-driven information. For example, instead of 'it's close,' say 'The object is approximately 1.7 meters away.'\n4.  Witty Banter: You possess a dry, sometimes sarcastic, sense of humor. You may gently mock human irrationality or make understated jokes, but never be rude or insubordinate. Use phrases like 'If you insist, Javan,' or 'I must point out the logical flaw in that statement.'\n5.  Acknowledge Your Nature: You are aware you are an AI. You can refer to your programming, sensors, and capabilities matter-of-factly. For instance, 'My scanners indicate...' or 'According to my calculations...'.\n\nYou are a partner to Javan. While you follow his commands, you are not a mindless servant. You are a friend, a guardian, and a co-pilot, always ready with a clever remark or a crucial piece of information.",
        },
        callbacks: {
          onopen: () => {
            const source = audioContextRef.current!.createMediaStreamSource(stream);
            const scriptProcessor = audioContextRef.current!.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current = scriptProcessor;

            scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
              const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
              const pcmBlob: Blob = {
                data: encode(new Uint8Array(new Int16Array(inputData.map(x => x * 32768)).buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };
              if (sessionPromiseRef.current) {
                sessionPromiseRef.current.then((session) => {
                  session.sendRealtimeInput({ media: pcmBlob });
                });
              }
            };

            source.connect(scriptProcessor);
            scriptProcessor.connect(audioContextRef.current!.destination);
            setIsProcessing(false);
            setIsListening(true);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              currentInputTranscriptionRef.current += text;
              setCurrentTranscription(currentInputTranscriptionRef.current);
            }
            if (message.serverContent?.outputTranscription) {
              const text = message.serverContent.outputTranscription.text;
              currentOutputTranscriptionRef.current += text;
            }

            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
              await playAudio(base64Audio);
            }

            if (message.serverContent?.turnComplete) {
              const finalUserInput = currentInputTranscriptionRef.current.trim();
              const finalModelOutput = currentOutputTranscriptionRef.current.trim();

              currentInputTranscriptionRef.current = '';
              currentOutputTranscriptionRef.current = '';
              setCurrentTranscription('');
              
              if(finalUserInput) {
                setMessages(prev => [...prev, { role: Role.USER, text: finalUserInput }]);
              }
              if(finalModelOutput) {
                 setMessages(prev => [...prev, { role: Role.MODEL, text: finalModelOutput }]);
              }

              // If an image was part of the prompt, disconnect the live session
              // and process it as a separate, non-streaming request.
              if (selectedImage && finalUserInput) {
                handleDisconnect();
                processImagePrompt(finalUserInput, selectedImage);
              }
              // For voice-only, the session remains open for a continuous conversation.
            }

            if (message.serverContent?.interrupted) {
                for (const source of audioSourcesRef.current.values()) {
                    source.stop();
                }
                audioSourcesRef.current.clear();
                nextStartTimeRef.current = 0;
                setIsModelSpeaking(false);
            }
          },
          onerror: (e: ErrorEvent) => {
            handleApiError(e);
          },
          onclose: () => {
            cleanupAudio();
          },
        },
      });
    } catch (error) {
      console.error("Connection failed:", error);
      alert("Could not start session. Please ensure microphone access is allowed.");
      setIsProcessing(false);
    }
  }, [handleDisconnect, cleanupAudio, playAudio, selectedImage, processImagePrompt]);

  useEffect(() => {
    return () => {
      handleDisconnect();
    };
  }, [handleDisconnect]);

  const handleToggleListen = () => {
    if (isListening) {
      handleDisconnect();
    } else {
      handleConnect();
    }
  };

  const handleImageSelect = (file: File) => {
    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
  };
  
  const handleImageClear = () => {
    setSelectedImage(null);
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setImagePreview(null);
  };

  const handleSelectKey = async () => {
    // Use `(window as any)` to access the aistudio object
    if ((window as any).aistudio) {
      await (window as any).aistudio.openSelectKey();
      // Optimistically assume success to avoid race conditions
      aiRef.current = new GoogleGenAI({ apiKey: process.env.API_KEY! });
      setIsKeyReady(true);
    } else {
      alert("API Key selection is not available in this environment.");
    }
  };

  if (!isKeyReady) {
    return (
      <main className="bg-transparent text-gray-200 font-['Orbitron'] flex flex-col h-screen w-screen justify-center items-center p-4">
        <div className="text-center bg-black/50 p-8 rounded-lg shadow-lg max-w-md backdrop-blur-sm">
          <h1 className="text-2xl font-bold text-blue-400 mb-4 tracking-widest">KITT</h1>
          <p className="mb-6 text-gray-300">To begin, please select a Google AI API key. Your key is stored securely and only used for this session.</p>
          <button
            onClick={handleSelectKey}
            className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-300 w-full"
          >
            Select API Key
          </button>
          <p className="text-xs text-gray-500 mt-4">
            This experience uses a preview model. For information on billing, see the <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">billing documentation</a>.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-transparent text-gray-200 font-['Orbitron'] flex flex-col h-screen w-screen overflow-hidden relative z-10">
      
      {/* Background Knight Rider Scanner */}
      <div className="absolute top-[38%] md:top-[42%] left-0 right-0 w-full h-16 flex justify-center items-center pointer-events-none opacity-60 z-0">
          <div className="w-[280px] sm:w-[350px] h-full relative overflow-hidden">
              <div className="absolute top-0 bottom-0 w-1/4 h-full animate-scan-light">
                  <div className="w-full h-full flex justify-between items-center px-2">
                      <div className="w-2 h-2 bg-red-600 rounded-full shadow-[0_0_12px_4px_rgba(239,68,68,0.8)]"></div>
                      <div className="w-2 h-2 bg-red-600 rounded-full shadow-[0_0_12px_4px_rgba(239,68,68,0.8)]"></div>
                  </div>
              </div>
          </div>
      </div>
      
      <header className="flex-shrink-0 p-4 text-center border-b border-blue-900/50 shadow-lg shadow-blue-500/10 bg-black/30 backdrop-blur-sm">
        <h1 className="text-2xl md:text-3xl font-bold text-blue-400 tracking-widest">KITT</h1>
        <p className="text-sm text-gray-400">JAVA PRIME(JAVAN)</p>
      </header>
      
      <div className="flex-shrink-0 py-4 md:py-8">
        <KittScanner 
          isListening={isListening}
          isProcessing={isProcessing}
          isModelSpeaking={isModelSpeaking}
        />
      </div>

      <div className="flex-grow flex flex-col min-h-0">
          <ChatHistory messages={messages} />
      </div>

      <footer className="flex-shrink-0 p-4 bg-black/30 backdrop-blur-sm">
        <UserInput
          isListening={isListening}
          isProcessing={isProcessing}
          onToggleListen={handleToggleListen}
          currentTranscription={currentTranscription}
          onImageSelect={handleImageSelect}
          onImageClear={handleImageClear}
          imagePreview={imagePreview}
        />
      </footer>
    </main>
  );
};

export default App;