import React from 'react';

interface KittScannerProps {
  isListening: boolean;
  isProcessing: boolean;
  isModelSpeaking: boolean;
}

const KittScanner: React.FC<KittScannerProps> = ({ isListening, isProcessing, isModelSpeaking }) => {
  const isActive = isListening || isProcessing || isModelSpeaking;

  // A layered approach to create a futuristic AI orb.
  // Different divs with gradients, blurs, and animations are stacked to create depth and dynamism.
  return (
    <div className="flex justify-center items-center w-full h-48">
      <div className="relative w-48 h-48 flex justify-center items-center filter drop-shadow-[0_0_15px_rgba(96,165,250,0.6)]">
        
        {/* Layer 1: The large, soft outer glow. Pulses slowly when idle. */}
        <div
          className={`
            absolute w-full h-full rounded-full bg-blue-900/50 blur-2xl transition-transform duration-500
            ${isActive ? 'scale-110' : 'animate-pulse-slow scale-100'}
          `}
        />

        {/* Layer 2: The main body of the orb's light. */}
        <div
          className={`
            absolute w-5/6 h-5/6 rounded-full bg-blue-600 opacity-90 blur-xl
            ${isModelSpeaking ? 'animate-pulse-fast' : ''}
          `}
        />
        
        {/* Layer 3: The bright, fiery core with a radial gradient for a hot center. It now swirls internally. */}
        <div
          className={`
            absolute w-2/3 h-2/3 rounded-full
            bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-cyan-300 via-blue-500 to-blue-800
            transition-all duration-300 [background-size:200%_200%] animate-swirl-interior
            ${isListening ? 'scale-110 shadow-lg shadow-cyan-400/50' : 'scale-100'}
          `}
        />

        {/* Layer 4: The white-hot center point, which expands when speaking. */}
        <div
          className={`
            absolute w-1/4 h-1/4 rounded-full bg-white blur-md transition-transform duration-200
            ${isModelSpeaking ? 'scale-125' : 'scale-100'}
          `}
        />

        {/* Layer 5: A horizontal lens flare effect. It animates when the AI speaks. */}
        <div
          className={`
            absolute w-[150%] h-1.5 rounded-full bg-gradient-to-r from-transparent via-blue-300/70 to-transparent
            blur-sm transition-opacity duration-500
            ${isActive ? 'opacity-100' : 'opacity-60'}
            ${isModelSpeaking ? 'animate-flare-speak' : ''}
          `}
        />

        {/* Layer 6: Subtle rings that spin during processing to indicate thought. */}
        {isProcessing && (
          <>
            <div className="absolute w-full h-full border border-blue-500/30 rounded-full animate-spin-slow" />
            <div className="absolute w-3/4 h-3/4 border border-blue-500/20 rounded-full animate-spin-reverse-medium" />
          </>
        )}
      </div>
    </div>
  );
};

export default KittScanner;