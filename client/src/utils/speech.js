/**
 * Browser Web Speech API helper.
 * Strictly detects real browser support — never fakes voice recognition.
 */

export function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported() {
  return Boolean(getSpeechRecognitionConstructor());
}

export function mapSpeechError(errorCode) {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission was denied. Please allow microphone access in your browser settings and try again.';
    case 'no-speech':
      return 'No speech was detected. Please try speaking closer to your microphone.';
    case 'audio-capture':
      return 'No microphone was found on this device. Please check your audio input device.';
    case 'network':
      return 'Speech recognition requires an active internet connection in this browser.';
    case 'aborted':
      return '';
    default:
      return 'Voice input encountered an error. Please try typing your message or retrying.';
  }
}
