/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Wifi, Battery } from 'lucide-react';

export default function StatusBar() {
  const [time, setTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = now.getMinutes().toString().padStart(2, '0');
      const isAmPm = true; // Make it 12-hour format or 24-hour style
      
      let ampm = '';
      if (isAmPm) {
        ampm = hours >= 12 ? ' PM' : ' AM';
        hours = hours % 12;
        hours = hours ? hours : 12; // conversion of '0' hour to '12'
      }
      
      setTime(`${hours}:${minutes}${ampm.toLowerCase()}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div id="ios-status-bar" className="flex justify-between items-center px-6 py-2 select-none text-white text-[11px] font-sans h-8 tracking-wider font-semibold z-10 w-full bg-black/45">
      {/* Time */}
      <span className="font-sans text-xs font-semibold">{time || '9:41 am'}</span>
      
      {/* Right Side Icons */}
      <div className="flex items-center space-x-1.5">
        {/* Cellular Signal Bars */}
        <div className="flex items-end space-x-[2px] h-[9px]">
          <div className="w-[3px] h-[3px] bg-white rounded-full"></div>
          <div className="w-[3px] h-[5px] bg-white rounded-full"></div>
          <div className="w-[3px] h-[7px] bg-white rounded-full"></div>
          <div className="w-[3px] h-[9px] bg-white rounded-full"></div>
        </div>
        
        {/* Wi-Fi Icon */}
        <Wifi size={11} className="stroke-[2.5]" />
        
        {/* Battery Container */}
        <div className="flex items-center">
          <Battery size={13} className="stroke-[2] text-white" />
        </div>
      </div>
    </div>
  );
}
