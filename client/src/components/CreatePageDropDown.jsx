import React, { useState, useRef, useEffect } from 'react';
import { AiFillCaretDown } from 'react-icons/ai';

// Human-readable labels for model IDs
const MODEL_LABELS = {
  'stable-diffusion-2-1': 'Stable Diffusion 2.1',
  'sdxl-wrong-lora': 'SDXL',
  'dall-e-2': 'DALL·E 2',
};

const CreatePageDropDown = ({ data, handleChange, form, setForm }) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setIsOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const displayName = MODEL_LABELS[form.model] || form.model;

  return (
    <div ref={ref} className="relative">
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className="metallic-btn flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap min-w-[140px] justify-between"
      >
        <span className="relative z-10 truncate">{displayName}</span>
        <AiFillCaretDown
          className={`relative z-10 shrink-0 text-zinc-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          size={12}
        />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-[calc(100%+8px)] left-0 glass-panel rounded-xl p-1.5 z-50 min-w-[180px] animate-slide-in-up shadow-2xl border border-white/10">
          {data.map((opt, index) => (
            <button
              key={index}
              type="button"
              onClick={() => { setForm({ ...form, model: opt }); setIsOpen(false); }}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors duration-150 flex items-center justify-between gap-3 group
                ${form.model === opt
                  ? 'bg-white/10 text-white font-medium'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-white'}`}
            >
              <span className="truncate">{MODEL_LABELS[opt] || opt}</span>
              {form.model === opt && (
                <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default CreatePageDropDown;