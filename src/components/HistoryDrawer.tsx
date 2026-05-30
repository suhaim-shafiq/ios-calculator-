/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion, AnimatePresence } from 'motion/react';
import { HistoryItem } from '../types';
import { Trash2, X, Clipboard, ArrowLeftRight } from 'lucide-react';
import { playClickSound } from '../utils/audio';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryItem[];
  onClear: () => void;
  onSelect: (item: HistoryItem) => void;
}

export default function HistoryDrawer({
  isOpen,
  onClose,
  history,
  onClear,
  onSelect,
}: HistoryDrawerProps) {
  
  const handleItemClick = (item: HistoryItem) => {
    playClickSound(1.2);
    onSelect(item);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              playClickSound(0.9);
              onClose();
            }}
            className="absolute inset-0 bg-black z-40 rounded-3xl"
          />

          {/* Drawer Body - Glassmorphism Slate */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 24, stiffness: 220 }}
            className="absolute left-0 top-0 bottom-0 w-[84%] bg-stone-900/95 backdrop-blur-xl border-r border-white/10 z-50 rounded-l-3xl flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex justify-between items-center px-5 pt-12 pb-4 border-b border-white/5">
              <h2 className="text-white text-lg font-bold font-sans tracking-wide">
                Calculation History
              </h2>
              <button
                id="close-history-btn"
                onClick={() => {
                  playClickSound(1.0);
                  onClose();
                }}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/80 hover:bg-white/20 active:scale-95 transition-all"
              >
                <X size={16} />
              </button>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto px-5 py-4 scrollbar-thin scrollbar-thumb-white/10 divide-y divide-white/5">
              {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center py-10">
                  <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mb-3">
                    <Clipboard className="text-white/40" size={24} />
                  </div>
                  <p className="text-white/60 font-medium text-sm">No History Yet</p>
                  <p className="text-white/40 text-xs px-4 mt-1">
                    Calculations you perform will appear here for easy access.
                  </p>
                </div>
              ) : (
                history.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleItemClick(item)}
                    className="group py-4 text-right cursor-pointer hover:bg-white/5 active:bg-white/10 px-3 rounded-lg -mx-3 transition-colors duration-150 relative overflow-hidden"
                  >
                    <div className="text-white/40 text-xs font-mono font-medium tracking-wide mb-1 leading-normal overflow-x-auto whitespace-nowrap scrollbar-none">
                      {item.equation}
                    </div>
                    <div className="text-white text-xl font-mono font-semibold truncate leading-tight mt-0.5">
                      {item.result}
                    </div>
                    
                    {/* Hover indicator to insert */}
                    <div className="absolute left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-orange-500/10 border border-orange-500/20 text-orange-500 rounded p-1 text-[10px] uppercase font-bold tracking-wider flex items-center gap-1">
                      <ArrowLeftRight size={10} />
                      <span>Use</span>
                    </div>
                    
                    {/* Time display */}
                    <div className="text-[9px] text-white/20 uppercase tracking-widest mt-1">
                      {item.timestamp}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer with Clear All Button */}
            {history.length > 0 && (
              <div className="p-4 border-t border-white/5 bg-black/20 rounded-bl-3xl">
                <button
                  id="clear-all-history-btn"
                  onClick={() => {
                    playClickSound(0.85);
                    onClear();
                  }}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl text-sm font-semibold border border-red-500/15 transition-all active:scale-[0.98]"
                >
                  <Trash2 size={16} />
                  <span>Clear All History</span>
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
