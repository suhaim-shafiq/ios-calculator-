/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  motion, 
  AnimatePresence 
} from 'motion/react';
import { 
  List, 
  Volume2, 
  VolumeX, 
  Delete, 
  Smartphone, 
  Monitor, 
  Sparkles, 
  Copy, 
  Check, 
  History,
  Info
} from 'lucide-react';

import { HistoryItem, OperatorType } from './types';
import { playClickSound, toggleClickSound, getSoundEnabled, triggerHapticResponse } from './utils/audio';
import StatusBar from './components/StatusBar';
import HistoryDrawer from './components/HistoryDrawer';

export default function App() {
  // Calculator Core State
  const [displayValue, setDisplayValue] = useState<string>('0');
  const [prevVal, setPrevVal] = useState<number | null>(null);
  const [operator, setOperator] = useState<OperatorType>(null);
  const [isResetDisplay, setIsResetDisplay] = useState<boolean>(false);
  const [currentEquation, setCurrentEquation] = useState<string>('');
  
  // App UI State
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isDeviceFrame, setIsDeviceFrame] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [activeKeyHighlight, setActiveKeyHighlight] = useState<string | null>(null);
  const [showKeyboardGuide, setShowKeyboardGuide] = useState<boolean>(false);

  // Swipe gesture variables
  const touchStartX = useRef<number | null>(null);

  // Keyboard mapping support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      let key = e.key;
      
      // Handle special translation keys
      if (key === 'Enter' || key === '=') {
        e.preventDefault();
        handleKeyPress('=');
      } else if (key === 'Backspace') {
        e.preventDefault();
        handleKeyPress('Backspace');
      } else if (key === 'Escape' || key.toLowerCase() === 'c') {
        e.preventDefault();
        // Determine whether a Clear 'C' or All Clear 'AC' is appropriate
        handleKeyPress(displayValue !== '0' ? 'C' : 'AC');
      } else if (key === '%') {
        e.preventDefault();
        handleKeyPress('%');
      } else if (key === '+') {
        e.preventDefault();
        handleKeyPress('+');
      } else if (key === '-') {
        e.preventDefault();
        handleKeyPress('-');
      } else if (key === '*') {
        e.preventDefault();
        handleKeyPress('×');
      } else if (key === '/') {
        e.preventDefault();
        handleKeyPress('÷');
      } else if (key === '.') {
        e.preventDefault();
        handleKeyPress('.');
      } else if (key === 's' || key === 'S') {
        e.preventDefault();
        handleKeyPress('+/-');
      } else if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        handleKeyPress(key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [displayValue, prevVal, operator, isResetDisplay]);

  // Handle core key presses
  const handleKeyPress = (value: string) => {
    // Determine pitch sound frequency multiplier based on key category
    let pitch = 1.0;
    if (['+', '-', '×', '÷'].includes(value)) {
      pitch = 1.2;
    } else if (['=', 'AC', 'C', 'Backspace'].includes(value)) {
      pitch = 0.85;
    } else if (value === '%') {
      pitch = 1.1;
    }
    
    playClickSound(pitch);
    triggerHapticResponse();

    // Momentary key light effect for physical keyboard cues
    setActiveKeyHighlight(value);
    setTimeout(() => setActiveKeyHighlight(null), 150);

    // Primary action dispatcher
    if (/^[0-9]$/.test(value)) {
      handleDigit(value);
    } else if (value === '.') {
      handleDecimal();
    } else if (value === 'AC') {
      handleAllClear();
    } else if (value === 'C') {
      handleClearEntry();
    } else if (value === 'Backspace') {
      handleBackspace();
    } else if (value === '+/-') {
      handleSignToggle();
    } else if (value === '%') {
      handlePercent();
    } else if (['+', '-', '×', '÷'].includes(value)) {
      handleOperator(value as OperatorType);
    } else if (value === '=') {
      handleEvaluate();
    }
  };

  // 1. Process Digits
  const handleDigit = (digit: string) => {
    if (isResetDisplay) {
      setDisplayValue(digit);
      setIsResetDisplay(false);
    } else {
      if (displayValue === '0' || displayValue === '-0') {
        // Replace initial zero
        if (displayValue === '-0') {
          setDisplayValue('-' + digit);
        } else {
          setDisplayValue(digit);
        }
      } else {
        // Prevent typing beyond 10 digits to prevent styling break
        const cleanLen = displayValue.replace(/[-.]/g, '').length;
        if (cleanLen < 12) {
          setDisplayValue(displayValue + digit);
        }
      }
    }
  };

  // 2. Process Decimal Point
  const handleDecimal = () => {
    if (isResetDisplay) {
      setDisplayValue('0.');
      setIsResetDisplay(false);
    } else {
      if (!displayValue.includes('.')) {
        setDisplayValue(displayValue + '.');
      }
    }
  };

  // 3. Process All Clear (AC)
  const handleAllClear = () => {
    setDisplayValue('0');
    setPrevVal(null);
    setOperator(null);
    setIsResetDisplay(false);
    setCurrentEquation('');
  };

  // 4. Process Clear Entry (C)
  const handleClearEntry = () => {
    setDisplayValue('0');
  };

  // 5. Process Backspace / Delete
  const handleBackspace = () => {
    if (displayValue === 'Error' || displayValue === 'Infinity' || displayValue === 'NaN') {
      setDisplayValue('0');
      return;
    }
    
    if (displayValue.length > 1) {
      const sliced = displayValue.slice(0, -1);
      // If we just have - left, snap to 0
      if (sliced === '-') {
        setDisplayValue('0');
      } else {
        setDisplayValue(sliced);
      }
    } else {
      setDisplayValue('0');
    }
  };

  // 6. Toggle Positive/Negative Sign
  const handleSignToggle = () => {
    if (displayValue === '0') {
      setDisplayValue('-0');
    } else if (displayValue === '-0') {
      setDisplayValue('0');
    } else if (displayValue.startsWith('-')) {
      setDisplayValue(displayValue.substring(1));
    } else {
      setDisplayValue('-' + displayValue);
    }
  };

  // 7. Divide current operand by 100 on % click
  const handlePercent = () => {
    const floatVal = parseFloat(displayValue);
    if (!isNaN(floatVal)) {
      const pctValue = floatVal / 100;
      // Convert to string and limit precision to prevent bloating floats
      const finalStr = String(parseFloat(pctValue.toFixed(10)));
      setDisplayValue(finalStr);
      setIsResetDisplay(true);
    }
  };

  // 8. Process Operator Button Pressed
  const handleOperator = (nextOp: OperatorType) => {
    const currentVal = parseFloat(displayValue);

    if (operator && isResetDisplay) {
      // User tapped consecutive operators, just update active operation
      setOperator(nextOp);
      const symbol = getOpSymbol(nextOp);
      
      // Update historical formula display on top
      if (prevVal !== null) {
        const lhsFormatted = formatDisplay(String(prevVal));
        setCurrentEquation(`${lhsFormatted}${symbol}`);
      }
      return;
    }

    if (prevVal === null) {
      // First operand is submitted
      setPrevVal(currentVal);
      setOperator(nextOp);
      setIsResetDisplay(true);
      
      const symbol = getOpSymbol(nextOp);
      setCurrentEquation(`${formatDisplay(displayValue)}${symbol}`);
    } else if (operator) {
      // Evaluate current segment first (chained operations, e.g., 2 + 3 + 4)
      const calculated = evaluateValues(prevVal, currentVal, operator);
      setPrevVal(calculated);
      setDisplayValue(String(calculated));
      setOperator(nextOp);
      setIsResetDisplay(true);
      
      const symbol = getOpSymbol(nextOp);
      setCurrentEquation(`${formatDisplay(String(calculated))}${symbol}`);
    }
  };

  // 9. Evaluate Final Expression
  const handleEvaluate = () => {
    if (prevVal === null || !operator) return;

    const currentVal = parseFloat(displayValue);
    const result = evaluateValues(prevVal, currentVal, operator);
    
    const displayLHS = formatDisplay(String(prevVal));
    const displayRHS = formatDisplay(String(currentVal));
    const opSymbol = getOpSymbol(operator);
    const equationText = `${displayLHS}${opSymbol}${displayRHS}`;
    
    setCurrentEquation(equationText);
    setDisplayValue(String(result));
    
    // Add Item to History Drawer list
    const timestampFormatted = new Date().toLocaleTimeString('en', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true
    });
    
    const historyItem: HistoryItem = {
      id: Math.random().toString(36).substring(2, 9),
      equation: equationText,
      result: formatDisplay(String(result)),
      timestamp: timestampFormatted
    };
    
    setHistory(prev => [historyItem, ...prev]);

    // Reset operand registers for next evaluation
    setPrevVal(null);
    setOperator(null);
    setIsResetDisplay(true);
  };

  // Helper arithmetic evaluator
  const evaluateValues = (a: number, b: number, op: OperatorType): number => {
    let result = 0;
    switch (op) {
      case '+':
        result = a + b;
        break;
      case '-':
        result = a - b;
        break;
      case '×':
        result = a * b;
        break;
      case '÷':
        if (b === 0) {
          return NaN;
        }
        result = a / b;
        break;
      default:
        return b;
    }
    
    // Eliminate floating-point calculation margin errors (e.g., 0.1 + 0.2)
    return parseFloat(result.toFixed(10));
  };

  // Map operator character to visual display symbol
  const getOpSymbol = (op: OperatorType): string => {
    switch (op) {
      case '+': return '+';
      case '-': return '-';
      case '×': return '×';
      case '÷': return '÷';
      default: return '';
    }
  };

  // Formatting output string with localized commas for visual structure
  const formatDisplay = (numStr: string): string => {
    if (numStr === 'Error' || numStr === 'NaN' || numStr === 'Infinity' || numStr === '-Infinity') {
      return 'Error';
    }
    
    if (numStr.includes('e')) {
      return numStr; // Preserve existing scientific digits
    }

    const hasMinusSign = numStr.startsWith('-');
    const unsignedStr = hasMinusSign ? numStr.substring(1) : numStr;
    
    const parts = unsignedStr.split('.');
    let integerPart = parts[0];
    const decimalPart = parts[1];
    const hasDecimal = unsignedStr.includes('.');

    // Format thousands separation for integers
    if (integerPart) {
      integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    const negativePrefix = hasMinusSign ? '-' : '';
    const formattedDecimal = hasDecimal ? `.${decimalPart || ''}` : '';
    
    return `${negativePrefix}${integerPart}${formattedDecimal}`;
  };

  // Dynamic Display font decrease for long values to fit the container grid perfectly
  const getDisplayFontSizeClass = (valStr: string): string => {
    const formatted = formatDisplay(valStr);
    const len = formatted.length;
    if (len <= 8) return 'text-[64px]';
    if (len === 9) return 'text-[56px]';
    if (len === 10) return 'text-[48px]';
    if (len === 11) return 'text-[42px]';
    if (len === 12) return 'text-[36px]';
    return 'text-[30px]';
  };

  // Copy active numeric output to Clipboard
  const handleCopyToClipboard = () => {
    if (displayValue === 'Error' || displayValue === 'NaN') return;
    
    try {
      navigator.clipboard.writeText(displayValue);
      setCopied(true);
      playClickSound(1.3);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  // Trigger history item recovery
  const handleSelectHistoryItem = (item: HistoryItem) => {
    // Extract sanitized numeric result
    const sanitizedResult = item.result.replace(/,/g, '');
    setDisplayValue(sanitizedResult);
    setCurrentEquation(item.equation);
    setPrevVal(null);
    setOperator(null);
    setIsResetDisplay(true);
    setIsHistoryOpen(false);
  };

  // Handle display swipe motion for digital backspace back swipes
  const handleDisplayTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleDisplayTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diffX = touchEndX - touchStartX.current;
    
    // Swipe gesture threshold (50px width swipe to backspace)
    if (Math.abs(diffX) > 50) {
      handleKeyPress('Backspace');
    }
    touchStartX.current = null;
  };

  const handleDisplayMouseDown = (e: React.MouseEvent) => {
    touchStartX.current = e.clientX;
  };

  const handleDisplayMouseUp = (e: React.MouseEvent) => {
    if (touchStartX.current === null) return;
    const diffX = e.clientX - touchStartX.current;
    if (Math.abs(diffX) > 50) {
      handleKeyPress('Backspace');
    }
    touchStartX.current = null;
  };

  // Toggle synthesized speaker sound settings
  const handleToggleSound = () => {
    const nextVal = toggleClickSound();
    setSoundEnabled(nextVal);
    // play immediate chime to confirm sound is active or quiet
    if (nextVal) {
      setTimeout(() => playClickSound(1.0), 50);
    }
  };

  return (
    <div className="min-h-screen bg-[#1c1c1e] text-stone-100 font-sans flex flex-col items-center justify-center p-4 md:p-6 select-none relative overflow-x-hidden antialiased">
      
      {/* Top Application Header Control Desk */}
      <div className="w-full max-w-sm mb-4 flex items-center justify-between z-10 px-2 font-display">
        <div className="flex flex-col">
          <h1 className="text-sm font-bold tracking-widest text-zinc-400 uppercase">iOS UI Engine</h1>
          <p className="text-[10px] text-zinc-500 font-medium">Responsive Client State</p>
        </div>
        
        {/* Toggle Panel buttons */}
        <div className="flex items-center space-x-1.5">
          {/* Sound switch */}
          <button
            onClick={handleToggleSound}
            title={soundEnabled ? "Mute audio ticks" : "Enable audio ticks"}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
              soundEnabled ? 'bg-zinc-800 text-orange-400' : 'bg-zinc-900/40 text-zinc-500 hover:text-zinc-400'
            }`}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>

          {/* Keyboard tip button */}
          <button
            onClick={() => setShowKeyboardGuide(!showKeyboardGuide)}
            title="Desktop keyboard map"
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
              showKeyboardGuide ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' : 'bg-zinc-900/40 text-zinc-500 hover:text-zinc-400'
            }`}
          >
            <Info size={16} />
          </button>

          {/* Bezel chassis toggle */}
          <button
            onClick={() => {
              playClickSound(1.0);
              setIsDeviceFrame(!isDeviceFrame);
            }}
            title={isDeviceFrame ? "Use Clean Screen Grid" : "Use Realistic Phone Chassis"}
            className="w-9 h-9 rounded-xl bg-zinc-900/40 hover:bg-zinc-800/80 text-zinc-400 flex items-center justify-center border border-zinc-800/50 transition-all active:scale-95"
          >
            {isDeviceFrame ? <Monitor size={15} /> : <Smartphone size={15} />}
          </button>
        </div>
      </div>

      {/* Auxiliary Desktop Keyboard Guide */}
      <AnimatePresence>
        {showKeyboardGuide && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="w-full max-w-sm mb-4 bg-zinc-900/90 border border-zinc-800 p-4 rounded-2xl z-10 font-sans text-xs text-zinc-300 shadow-xl"
          >
            <div className="flex justify-between items-center mb-2 pb-1 border-b border-zinc-800">
              <span className="font-semibold text-zinc-100">💻 Physical Keyboard Support</span>
              <button onClick={() => setShowKeyboardGuide(false)} className="text-zinc-500 hover:text-zinc-300">Close</button>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-zinc-400">
              <div><span className="text-zinc-200">0 - 9</span> : Digits</div>
              <div><span className="text-zinc-200">.</span> : Decimal Dot</div>
              <div><span className="text-zinc-200">+ - * /</span> : Operators</div>
              <div><span className="text-zinc-200">Backspace</span> : Delete</div>
              <div><span className="text-zinc-200">Enter / =</span> : Equation</div>
              <div><span className="text-zinc-200">Esc / C</span> : Clear All</div>
              <div><span className="text-zinc-200">S</span> : Sign Switch</div>
              <div><span className="text-zinc-200">%</span> : Percentage</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Container - Conditionally inside Phone Bezel or Plain grid */}
      <div 
        id="calculator-chassis-wrapper"
        className={`transition-all duration-500 ease-out flex items-center justify-center ${
          isDeviceFrame 
            ? 'relative w-[345px] h-[720px] bg-black rounded-[52px] ring-12 ring-[#2c2c2e] ios-bezel-shadow border-[6px] border-neutral-950 p-[8px]'
            : 'relative w-full max-w-[340px] h-[645px] bg-black rounded-[36px] overflow-hidden border border-zinc-800 shadow-2xl'
        }`}
      >
        {/* Realistic iPhone Bezel Details (Notch, screen glare overlays, volume/power tabs) */}
        {isDeviceFrame && (
          <>
            {/* Notch Speaker Pillar */}
            <div className="absolute top-[18px] left-1/2 -translate-x-1/2 w-32 h-[22px] bg-neutral-950 rounded-full z-40 flex items-center justify-center">
              <div className="w-12 h-[3px] bg-zinc-800 rounded-full" />
            </div>

            {/* Simulated Chassis Volume Up Tab */}
            <div className="absolute left-[-11px] top-[140px] w-[5px] h-[45px] bg-neutral-800 rounded-l-md border-y border-neutral-700/80" />
            {/* Simulated Chassis Volume Down Tab */}
            <div className="absolute left-[-11px] top-[195px] w-[5px] h-[45px] bg-neutral-800 rounded-l-md border-y border-neutral-700/80" />
            {/* Simulated Chassis Power Sleep Tab */}
            <div className="absolute right-[-11px] top-[150px] w-[5px] h-[65px] bg-neutral-800 rounded-r-md border-y border-neutral-700/80" />

            {/* Screen Reflective Diagonal Glow effect overlay */}
            <div className="absolute inset-2 bg-gradient-to-tr from-transparent via-white/[0.015] to-white/[0.045] rounded-[44px] pointer-events-none z-30" />
          </>
        )}

        {/* Active Calculator Screen Inner Container */}
        <div 
          id="calculator-inner-screen"
          className="relative w-full h-full bg-black flex flex-col justify-between overflow-hidden select-none"
          style={{ borderRadius: isDeviceFrame ? '42px' : '30px' }}
        >
          {/* Mock top safe area padding for iPhone and status bar */}
          <div className="flex flex-col bg-black">
            {isDeviceFrame ? <StatusBar /> : <div className="h-4" />}
            
            {/* Mock Header Menu & Modes Row */}
            <div className="flex justify-between items-center px-6 pt-3 pb-1 select-none text-zinc-400">
              {/* Sliding History menu activator button */}
              <button
                id="toggle-history-drawer"
                onClick={() => {
                  playClickSound(1.0);
                  setIsHistoryOpen(true);
                }}
                className="w-10 h-10 rounded-full bg-[#1c1c1e] hover:bg-[#2c2c2e] active:scale-90 flex items-center justify-center text-zinc-100 transition-all duration-100 relative group"
                title="View past logs"
              >
                <List size={18} />
                {history.length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-orange-500 rounded-full border-2 border-black" />
                )}
              </button>

              {/* Status Header Badge (e.g. Current scientific status placeholder or clean iOS styling) */}
              <div className="text-[10px] tracking-widest text-zinc-500 font-sans font-bold uppercase flex items-center gap-1">
                <Sparkles size={11} className="text-orange-500/90 animate-pulse" />
                <span>Standard v2</span>
              </div>

              {/* Right Button: Tap indicator to show status list of history directly */}
              <button
                onClick={() => {
                  playClickSound(1.0);
                  setIsHistoryOpen(true);
                }}
                className="w-10 h-10 rounded-full bg-[#1c1c1e] hover:bg-[#2c2c2e] active:scale-90 flex items-center justify-center text-zinc-100 transition-all duration-100"
                title="Calculation History"
              >
                <History size={16} />
              </button>
            </div>
          </div>

          {/* Liquid Responsive Display Workspace */}
          <div 
            id="calculator-display-workspace"
            onTouchStart={handleDisplayTouchStart}
            onTouchEnd={handleDisplayTouchEnd}
            onMouseDown={handleDisplayMouseDown}
            onMouseUp={handleDisplayMouseUp}
            className="flex-1 flex flex-col justify-end px-6 pb-2 select-text cursor-default group relative"
          >
            {/* Gesture Tip Cue (Appears briefly on hover if viewport allows) */}
            <div className="absolute top-1 left-6 z-10 text-[9px] font-medium text-stone-600 uppercase tracking-widest font-sans opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
              Swipe horizontal to delete
            </div>

            {/* Dynamic Formula Tracking output on top */}
            <div className="text-right h-7 select-none pr-1.5 flex items-center justify-end overflow-x-auto whitespace-nowrap scrollbar-none font-sans text-xs text-[#8e8e93] uppercase tracking-widest leading-none mb-1">
              {currentEquation || "Basic Mode"}
            </div>

            {/* Primary numeric input/result display */}
            <div className="relative flex justify-end items-end w-full">
              <span 
                id="display-value-text"
                onClick={handleCopyToClipboard}
                className={`font-sans font-light text-white select-all text-right pr-1 tracking-tighter leading-none overflow-x-auto whitespace-nowrap scrollbar-none cursor-pointer transition-all duration-150 ${getDisplayFontSizeClass(displayValue)} h-[72px] flex items-end justify-end`}
              >
                {formatDisplay(displayValue)}
              </span>

              {/* Clipboard feedback tooltip */}
              <AnimatePresence>
                {copied && (
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 12 }}
                    className="absolute -top-10 right-4 bg-zinc-800 text-white border border-zinc-700/80 font-sans font-semibold text-[10px] px-2.5 py-1 rounded-md shadow-md flex items-center gap-1.5"
                  >
                    <Check size={10} className="text-green-400" />
                    <span>Copied!</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
             {/* Tactical Button Dashboard Matrix */}
          <div id="calculator-buttons-grid" className="px-5 pb-7 pt-2 select-none">
            <div className="grid grid-cols-4 gap-3">
              
              {/* Row 1 */}
              <button
                id="btn-backspace"
                onClick={() => handleKeyPress('Backspace')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  activeKeyHighlight === 'Backspace'
                    ? 'bg-zinc-300 scale-95 text-black' 
                    : 'bg-[#a5a5a5] hover:bg-[#b5b5b5] text-black active:bg-[#d5d5d5]'
                }`}
              >
                {/* Custom backspace shape with X inside */}
                <span className="flex items-center justify-center -ml-0.5">
                  <Delete size={22} className="stroke-[2.2]" />
                </span>
              </button>
              
              <button
                id="btn-clear"
                onClick={() => handleKeyPress(displayValue !== '0' ? 'C' : 'AC')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-2xl font-medium tracking-wide ${
                  activeKeyHighlight === 'AC' || activeKeyHighlight === 'C'
                    ? 'bg-zinc-300 scale-95 text-black' 
                    : 'bg-[#a5a5a5] hover:bg-[#b5b5b5] text-black active:bg-[#d5d5d5]'
                }`}
              >
                {displayValue !== '0' ? 'C' : 'AC'}
              </button>
              
              <button
                id="btn-percent"
                onClick={() => handleKeyPress('%')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-2xl font-medium ${
                  activeKeyHighlight === '%'
                    ? 'bg-zinc-300 scale-95 text-black' 
                    : 'bg-[#a5a5a5] hover:bg-[#b5b5b5] text-black active:bg-[#d5d5d5]'
                }`}
              >
                %
              </button>
              
              <button
                id="btn-divide"
                onClick={() => handleKeyPress('÷')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-3xl font-medium ${
                  operator === '÷' && isResetDisplay
                    ? 'bg-white text-[#ff9f0a] scale-95 glow-active' 
                    : 'bg-[#ff9f0a] hover:bg-[#ffb03a] text-white active:bg-[#cc7f08]'
                }`}
              >
                ÷
              </button>

              {/* Row 2 */}
              <button
                id="btn-7"
                onClick={() => handleKeyPress('7')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-3xl font-medium ${
                  activeKeyHighlight === '7'
                    ? 'bg-[#555555] scale-95' 
                    : 'bg-[#333333] hover:bg-[#444444] text-white active:bg-[#555555]'
                }`}
              >
                7
              </button>
              
              <button
                id="btn-8"
                onClick={() => handleKeyPress('8')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-3xl font-medium ${
                  activeKeyHighlight === '8'
                    ? 'bg-[#555555] scale-95' 
                    : 'bg-[#333333] hover:bg-[#444444] text-white active:bg-[#555555]'
                }`}
              >
                8
              </button>
              
              <button
                id="btn-9"
                onClick={() => handleKeyPress('9')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-3xl font-medium ${
                  activeKeyHighlight === '9'
                    ? 'bg-[#555555] scale-95' 
                    : 'bg-[#333333] hover:bg-[#444444] text-white active:bg-[#555555]'
                }`}
              >
                9
              </button>
              
              <button
                id="btn-multiply"
                onClick={() => handleKeyPress('×')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-3xl font-medium ${
                  operator === '×' && isResetDisplay
                    ? 'bg-white text-[#ff9f0a] scale-95 glow-active' 
                    : 'bg-[#ff9f0a] hover:bg-[#ffb03a] text-white active:bg-[#cc7f08]'
                }`}
              >
                ×
              </button>

              {/* Row 3 */}
              <button
                id="btn-4"
                onClick={() => handleKeyPress('4')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-3xl font-medium ${
                  activeKeyHighlight === '4'
                    ? 'bg-[#555555] scale-95' 
                    : 'bg-[#333333] hover:bg-[#444444] text-white active:bg-[#555555]'
                }`}
              >
                4
              </button>
              
              <button
                id="btn-5"
                onClick={() => handleKeyPress('5')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-3xl font-medium ${
                  activeKeyHighlight === '5'
                    ? 'bg-[#555555] scale-95' 
                    : 'bg-[#333333] hover:bg-[#444444] text-white active:bg-[#555555]'
                }`}
              >
                5
              </button>
              
              <button
                id="btn-6"
                onClick={() => handleKeyPress('6')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-3xl font-medium ${
                  activeKeyHighlight === '6'
                    ? 'bg-[#555555] scale-95' 
                    : 'bg-[#333333] hover:bg-[#444444] text-white active:bg-[#555555]'
                }`}
              >
                6
              </button>
              
              <button
                id="btn-subtract"
                onClick={() => handleKeyPress('-')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-3xl font-medium ${
                  operator === '-' && isResetDisplay
                    ? 'bg-white text-[#ff9f0a] scale-95 glow-active' 
                    : 'bg-[#ff9f0a] hover:bg-[#ffb03a] text-white active:bg-[#cc7f08]'
                }`}
              >
                —
              </button>

              {/* Row 4 */}
              <button
                id="btn-1"
                onClick={() => handleKeyPress('1')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-3xl font-medium ${
                  activeKeyHighlight === '1'
                    ? 'bg-[#555555] scale-95' 
                    : 'bg-[#333333] hover:bg-[#444444] text-white active:bg-[#555555]'
                }`}
              >
                1
              </button>
              
              <button
                id="btn-2"
                onClick={() => handleKeyPress('2')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-3xl font-medium ${
                  activeKeyHighlight === '2'
                    ? 'bg-[#555555] scale-95' 
                    : 'bg-[#333333] hover:bg-[#444444] text-white active:bg-[#555555]'
                }`}
              >
                2
              </button>
              
              <button
                id="btn-3"
                onClick={() => handleKeyPress('3')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-3xl font-medium ${
                  activeKeyHighlight === '3'
                    ? 'bg-[#555555] scale-95' 
                    : 'bg-[#333333] hover:bg-[#444444] text-white active:bg-[#555555]'
                }`}
              >
                3
              </button>
              
              <button
                id="btn-add"
                onClick={() => handleKeyPress('+')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-3xl font-medium ${
                  operator === '+' && isResetDisplay
                    ? 'bg-white text-[#ff9f0a] scale-95 glow-active' 
                    : 'bg-[#ff9f0a] hover:bg-[#ffb03a] text-white active:bg-[#cc7f08]'
                }`}
              >
                +
              </button>

              {/* Row 5 - CUSTOM iOS LAYOUT (No double width 0, +/- is bottom left) */}
              <button
                id="btn-sign"
                onClick={() => handleKeyPress('+/-')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-2xl font-medium ${
                  activeKeyHighlight === '+/-'
                    ? 'bg-[#c5c5c5] scale-95 text-black' 
                    : 'bg-[#a5a5a5] hover:bg-[#b5b5b5] text-black active:bg-[#d5d5d5]'
                }`}
              >
                +/&minus;
              </button>
              
              <button
                id="btn-0"
                onClick={() => handleKeyPress('0')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-3xl font-medium ${
                  activeKeyHighlight === '0'
                    ? 'bg-[#555555] scale-95' 
                    : 'bg-[#333333] hover:bg-[#444444] text-white active:bg-[#555555]'
                }`}
              >
                0
              </button>
              
              <button
                id="btn-decimal"
                onClick={() => handleKeyPress('.')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-3xl font-medium ${
                  activeKeyHighlight === '.'
                    ? 'bg-[#555555] scale-95' 
                    : 'bg-[#333333] hover:bg-[#444444] text-white active:bg-[#555555]'
                }`}
              >
                .
              </button>
              
              <button
                id="btn-equals"
                onClick={() => handleKeyPress('=')}
                className={`w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer font-sans text-3xl font-medium bg-[#ff9f0a] hover:bg-[#ffb03a] text-white active:bg-[#cc7f08] ${
                  activeKeyHighlight === '=' ? 'scale-95' : ''
                }`}
              >
                =
              </button>

            </div>
          </div>

          {/* iOS Bottom virtual physical Home indicator bar */}
          {isDeviceFrame && (
            <div className="absolute bottom-[6px] left-1/2 -translate-x-1/2 w-[120px] h-[4px] bg-white rounded-full z-10 opacity-70 pointer-events-none" />
          )}

          {/* Fully styled History Panel Slider inside safe screen area */}
          <HistoryDrawer
            isOpen={isHistoryOpen}
            onClose={() => setIsHistoryOpen(false)}
            history={history}
            onClear={() => {
              setHistory([]);
              setIsHistoryOpen(false);
            }}
            onSelect={handleSelectHistoryItem}
          />
        </div>
      </div>

      {/* Aesthetic Technical Footer label */}
      <p className="mt-4 text-[10px] text-zinc-500 tracking-widest uppercase font-mono font-semibold select-none text-center">
        Full-Precision Floating Point Engine — Tap Screen Display To Copy
      </p>

      {/* Aside Label for Context */}
      <div className="absolute bottom-12 right-12 text-right hidden lg:block pointer-events-none">
        <div className="text-xs font-semibold uppercase tracking-widest text-[#8e8e93] mb-2">Project Phase 01</div>
        <div className="text-xl font-light text-white opacity-60">Minimal Utility Interface</div>
        <div className="h-[1px] w-48 bg-white opacity-20 mt-4 ml-auto"></div>
      </div>
    </div>
  );
}
