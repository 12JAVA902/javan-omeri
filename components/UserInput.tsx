import React, { useRef } from 'react';

interface UserInputProps {
  isListening: boolean;
  isProcessing: boolean;
  onToggleListen: () => void;
  currentTranscription: string;
  onImageSelect: (file: File) => void;
  onImageClear: () => void;
  imagePreview: string | null;
}

const MicrophoneIcon: React.FC<{className?: string}> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3ZM11 5a1 1 0 0 1 2 0v6a1 1 0 0 1-2 0V5Z"></path>
      <path d="M12 15a5 5 0 0 0 5-5h-2a3 3 0 0 1-6 0H7a5 5 0 0 0 5 5Z"></path>
      <path d="M19 10h-1.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5H19v1h-1.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5H19a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2Zm-14 0a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h1.5a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5H5v-1h1.5a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5H5Z"></path>
    </svg>
);

const PaperclipIcon: React.FC<{className?: string}> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path fillRule="evenodd" d="M14.5 3a2.5 2.5 0 0 0-2.5 2.5v11.5a.5.5 0 0 0 1 0V5.5a1.5 1.5 0 0 1 3 0v10.5a3.5 3.5 0 1 1-7 0V5.5a.5.5 0 0 0-1 0v11.5a4.5 4.5 0 1 0 9 0V5.5A2.5 2.5 0 0 0 14.5 3Z" clipRule="evenodd" />
  </svg>
);

const CloseIcon: React.FC<{className?: string}> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25Zm-1.72 6.97a.75.75 0 1 0-1.06 1.06L10.94 12l-1.72 1.72a.75.75 0 1 0 1.06 1.06L12 13.06l1.72 1.72a.75.75 0 1 0 1.06-1.06L13.06 12l1.72-1.72a.75.75 0 1 0-1.06-1.06L12 10.94l-1.72-1.72Z" clipRule="evenodd" />
  </svg>
);


const UserInput: React.FC<UserInputProps> = ({ isListening, isProcessing, onToggleListen, currentTranscription, onImageSelect, onImageClear, imagePreview }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  let statusText = "Activate Voice Interface";
  if (isProcessing) {
    statusText = "Processing...";
  } else if (isListening) {
    statusText = "Listening...";
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImageSelect(file);
    }
  };

  const handleAttachClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <div className="h-8 text-center text-gray-400 italic">
        {isListening && (currentTranscription ? `"${currentTranscription}"` : ' ')}
      </div>

      <div className="flex items-center gap-4">
        {/* Image upload button appears when not listening/processing */}
        {!isListening && !isProcessing && !imagePreview && (
          <button
            onClick={handleAttachClick}
            className="w-12 h-12 rounded-full flex items-center justify-center bg-gray-800 border-2 border-gray-600 text-gray-400 hover:border-blue-500 hover:text-blue-500 transition-colors"
            title="Attach Image"
          >
            <PaperclipIcon className="w-6 h-6" />
          </button>
        )}
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          className="hidden" 
          accept="image/*"
        />

        {/* Image Preview */}
        {imagePreview && (
          <div className="relative">
            <img src={imagePreview} alt="Preview" className="w-16 h-16 rounded-lg object-cover border-2 border-blue-500" />
            <button
              onClick={onImageClear}
              className="absolute -top-2 -right-2 text-gray-800 bg-gray-300 rounded-full hover:bg-white"
              title="Remove Image"
            >
              <CloseIcon className="w-6 h-6" />
            </button>
          </div>
        )}

        <button
          onClick={onToggleListen}
          disabled={isProcessing}
          className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 ease-in-out border-2
            ${isListening ? 'bg-blue-500 border-blue-300 text-white animate-pulse' : 'bg-gray-800 border-gray-600 text-gray-400 hover:border-blue-500 hover:text-blue-500'}
            ${isProcessing ? 'cursor-wait bg-gray-600' : ''}`}
        >
          <MicrophoneIcon className="w-8 h-8" />
          {isListening && (
              <span className="absolute w-full h-full rounded-full bg-blue-500 animate-ping-slow opacity-75"></span>
          )}
        </button>
      </div>

      <p className="text-sm text-gray-500">{statusText}</p>
    </div>
  );
};

export default UserInput;
