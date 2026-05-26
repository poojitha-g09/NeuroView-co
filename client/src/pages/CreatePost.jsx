import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getRandomPrompt, downloadImage } from '../utils';
import Loader from '../components/Loader';
import LiquidMetalButton from '../components/LiquidMetalButton';
import { BiSolidError } from 'react-icons/bi';
import { FiZap, FiDownload, FiShare2, FiEdit3, FiImage, FiChevronLeft, FiMic, FiSlash, FiX } from 'react-icons/fi';
import { MdOutlineBlock } from 'react-icons/md';
import ColorThief from 'colorthief';
import CreatePageDropDown from '../components/CreatePageDropDown';
import ImageEditorModal from '../components/ImageEditorModal';
import useSpeechToText from '../hooks/useSpeechToText';
import Confetti from '../components/Confetti';
import SignalLinesLoader from '../components/SignalLinesLoader';
import { useAuth } from '../contexts/AuthContext';

const STYLE_PRESETS = [
  { name: 'Realistic', prompt: 'photorealistic, 8k, highly detailed, cinematic lighting, photography', icon: '📸' },
  { name: 'Anime', prompt: 'anime style, studio ghibli, vibrant, cel shaded, highly detailed', icon: '🌸' },
  { name: 'Cyberpunk', prompt: 'cyberpunk, neon lights, futuristic, sci-fi, dark atmosphere, highly detailed', icon: '🏙️' },
  { name: 'Watercolor', prompt: 'watercolor painting, artistic, soft colors, splash art, wet on wet', icon: '🎨' },
  { name: '3D Render', prompt: '3d render, unreal engine 5, octane render, ray tracing, sharp focus', icon: '🧊' },
  { name: 'Pop Art', prompt: 'pop art, comic book style, bold colors, halftone pattern', icon: '💥' },
];

const CreatePost = () => {
  const BASE_URL = process.env.REACT_APP_BASE_URL;
  const POST_DATA_API = BASE_URL + "/posts";
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const textareaRef = useRef(null);
  const negativeRef = useRef(null);

  const { isListening, transcript, startListening, stopListening, hasSupport } = useSpeechToText();

  const [form, setForm] = useState({
    name: '',
    prompt: '',
    photo: '',
    model: 'stable-diffusion-2-1',
    blobObj: ''
  });

  const [negativePrompt, setNegativePrompt] = useState('');
  const [showNegative, setShowNegative] = useState(false);
  const [loading, setLoading] = useState(false);
  const [generatingImg, setGeneratingImg] = useState(false);
  const [isLeftDrawerOpen, setIsLeftDrawerOpen] = useState(false);
  const [errorHandler, setErrorHandler] = useState({ isError: false, status: '' });
  const [sessionHistory, setSessionHistory] = useState([]);
  const [filters, setFilters] = useState({ brightness: 100, contrast: 100, saturation: 100, sepia: 0, blur: 0, hueRotate: 0 });
  const [showEditorModal, setShowEditorModal] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [models] = useState(['stable-diffusion-2-1', 'sdxl-wrong-lora']);

  // Auto-fill username from auth context
  useEffect(() => {
    if (user?.username) {
      setForm(prev => ({ ...prev, name: user.username }));
    }
  }, [user]);

  useEffect(() => {
    if (transcript) {
      setForm(prev => {
        const newPrompt = prev.prompt ? `${prev.prompt} ${transcript}` : transcript;
        return { ...prev, prompt: newPrompt };
      });
      handleResize();
    }
  }, [transcript]);

  useEffect(() => {
    if (location.state) {
      const { prompt, model, parentId } = location.state;
      setForm(prev => ({
        ...prev,
        prompt: prompt || '',
        model: model || 'stable-diffusion-2-1',
        parentId: parentId || null
      }));
      toast.success("Remixing prompt loaded!");
      setTimeout(handleResize, 100);
    }
  }, [location.state]);

  const handleResize = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 250)}px`;
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (e.target.name === 'prompt') handleResize();
  };

  const resetFilters = () => setFilters({ brightness: 100, contrast: 100, saturation: 100, sepia: 0, blur: 0, hueRotate: 0 });

  const getFilterStyle = () => ({
    filter: `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturation}%) sepia(${filters.sepia}%) blur(${filters.blur}px) hue-rotate(${filters.hueRotate}deg)`
  });

  const handleDownload = async () => {
    if (!form.photo) return;
    if (Object.values(filters).every((v, i) => v === [100, 100, 100, 0, 0, 0][i])) {
      downloadImage(Date.now(), form.photo);
      return;
    }
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = form.photo;
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.filter = getFilterStyle().filter;
      ctx.drawImage(img, 0, 0);
      const link = document.createElement('a');
      link.download = `neuroview-${Date.now()}.png`;
      link.href = canvas.toDataURL();
      link.click();
    };
  };

  const handleSurpriseMe = () => {
    const randomPrompt = getRandomPrompt(form.prompt);
    setForm({ ...form, prompt: randomPrompt });
    setTimeout(handleResize, 50);
  };

  const handleMagicPrompt = () => {
    if (!form.prompt) return toast.error("Enter a basic prompt first!");
    const magicSuffix = ", highly detailed, 8k resolution, cinematic lighting, masterpiece, sharp focus, trending on artstation";
    setForm({ ...form, prompt: form.prompt + magicSuffix });
    toast.success("Magic applied! ✨");
    setTimeout(handleResize, 50);
  };

  const handleStyleApply = (stylePrompt) => {
    setForm({ ...form, prompt: form.prompt ? form.prompt + ", " + stylePrompt : stylePrompt });
    toast.success("Style appended!");
    setTimeout(handleResize, 50);
  };

  const generateImage = async () => {
    if (form.prompt && form.model) {
      setGeneratingImg(true);
      setErrorHandler({ isError: false, status: '' });
      setIsLeftDrawerOpen(false);

      let finalPrompt = form.prompt;
      if (negativePrompt) finalPrompt += ` ### NOT ${negativePrompt}`;

      try {
        const response = await fetch(`${BASE_URL}/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: finalPrompt, model: form.model }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || response.statusText);
        }

        const data = await response.json();
        const imageUrl = data.photo;
        setForm(prev => ({ ...prev, photo: imageUrl }));
        setSessionHistory(prev => [imageUrl, ...prev].slice(0, 5));
        resetFilters();

        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 2000);

        const img = new Image();
        img.crossOrigin = "Anonymous";
        img.src = imageUrl;
        img.onload = () => {
          const colorThief = new ColorThief();
          const palette = colorThief.getPalette(img, 5);
          const hexPalette = palette.map(rgb => `#${rgb[0].toString(16).padStart(2, '0')}${rgb[1].toString(16).padStart(2, '0')}${rgb[2].toString(16).padStart(2, '0')}`);
          setForm(prev => ({ ...prev, colors: hexPalette }));
        };
      } catch (error) {
        toast.error(`Error: ${error.message}`);
        setErrorHandler({ isError: true, status: error.message });
      } finally {
        setGeneratingImg(false);
      }
    } else {
      toast.error('Please provide a prompt');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.prompt && form.photo && form.name) {
      setLoading(true);
      try {
        fetch(form.photo)
          .then(response => response.blob())
          .then(blob => {
            const convertedFile = new File([blob], `${form.name}.jpg`, { type: 'image/*' });
            const formData = new FormData();
            formData.append('photoFile', convertedFile);
            formData.append('name', form.name);
            formData.append('prompt', form.prompt);
            formData.append('model', form.model);
            if (form.parentId) formData.append('parentId', form.parentId);
            if (form.colors) formData.append('colors', JSON.stringify(form.colors));

            const token = localStorage.getItem('token');
            fetch(POST_DATA_API, {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${token}` },
              body: formData
            })
              .then(response => {
                if (response.status === 401) throw new Error("Please login to share posts!");
                if (!response.ok) throw new Error("Failed to share post");
                return response.json();
              })
              .then(() => {
                toast.success("Shared Successfully!");
                setLoading(false);
                navigate('/');
              })
              .catch(error => {
                toast.error(error.message || error);
                setLoading(false);
              });
          });
      } catch (error) { toast.error(error); }
    } else {
      if (!form.name) toast.error("Could not detect username. Please log in again.");
      else toast.error("Generate an image first.");
    }
  };

  return (
    <section className="relative min-h-[85vh] flex flex-col items-center justify-start pt-6 pb-20 overflow-visible px-4">
      <Confetti trigger={showConfetti} />

      <div className="w-full max-w-5xl z-20 flex flex-col gap-8 transition-all duration-1000">

        {/* Hero Header */}
        <div className="text-center space-y-3 pt-8">
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter liquid-glow-text pb-2">Imagine Anything.</h1>
          <p className="text-zinc-500 text-lg md:text-xl font-light tracking-wide">
            Type your vision — <span className="text-zinc-300">synthesize a new reality</span>.
          </p>
          {/* Posting as badge */}
          {user?.username && (
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-zinc-400 text-xs font-mono">
              <div className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-[9px] font-bold">
                {user.username[0].toUpperCase()}
              </div>
              Posting as <span className="text-white font-medium">{user.username}</span>
            </div>
          )}
        </div>

        {/* Main Prompt Container */}
        <div className="hero-prompt-container p-6 md:p-8 prompt-bar-float">

          {/* Prompt textarea + right buttons */}
          <div className="flex gap-4 items-start">
            <textarea
              ref={textareaRef}
              name="prompt"
              value={form.prompt}
              onChange={handleChange}
              placeholder="A futuristic city painted by Van Gogh..."
              className="hero-prompt-input"
              rows={1}
            />
            <div className="flex flex-col gap-2 shrink-0">
              {/* Mic button */}
              {hasSupport && (
                <button
                  onClick={isListening ? stopListening : startListening}
                  className={`p-3.5 rounded-full transition-all flex items-center justify-center metallic-btn ${isListening ? 'ring-2 ring-red-500/60' : ''}`}
                  title="Voice Dictation"
                >
                  <FiMic size={20} className={`relative z-10 ${isListening ? 'text-red-400 animate-bounce' : 'text-white'}`} />
                </button>
              )}
              {/* Negative Prompt toggle */}
              <button
                onClick={() => { setShowNegative(v => !v); setTimeout(() => negativeRef.current?.focus(), 100); }}
                className={`p-3.5 rounded-full transition-all flex items-center justify-center metallic-btn ${showNegative ? 'ring-2 ring-orange-500/60' : ''}`}
                title="Negative Prompt"
              >
                <MdOutlineBlock size={20} className={`relative z-10 ${showNegative ? 'text-orange-400' : 'text-white'}`} />
              </button>
              {/* Magic enhance */}
              <button
                onClick={handleMagicPrompt}
                className="p-3.5 rounded-full metallic-btn flex items-center justify-center"
                title="Enhance with Magic"
              >
                <FiZap size={20} className="relative z-10 text-white" />
              </button>
            </div>
          </div>

          {/* Negative Prompt — slide in */}
          {showNegative && (
            <div className="mt-4 animate-slide-in-up">
              <div className="flex items-center gap-2 mb-2">
                <MdOutlineBlock className="text-orange-400 w-4 h-4" />
                <span className="text-xs text-orange-300 uppercase tracking-widest font-bold">Negative Prompt</span>
                <button onClick={() => { setShowNegative(false); setNegativePrompt(''); }} className="ml-auto text-zinc-600 hover:text-white transition-colors">
                  <FiX size={14} />
                </button>
              </div>
              <textarea
                ref={negativeRef}
                value={negativePrompt}
                onChange={(e) => setNegativePrompt(e.target.value)}
                placeholder="ugly, blurry, low quality, watermark, text..."
                className="input-modern bg-black/40 min-h-[72px] resize-none text-sm"
              />
            </div>
          )}

          {/* Bottom bar: Styles | Model | Surprise Me | Synthesize */}
          <div className="flex flex-wrap justify-between items-center mt-6 pt-5 border-t border-white/5 gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              {/* Styles drawer trigger */}
              <button
                onClick={() => setIsLeftDrawerOpen(true)}
                className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors px-3 py-2 rounded-lg hover:bg-white/5 metallic-btn"
              >
                <FiImage className="relative z-10" />
                <span className="relative z-10">Styles</span>
              </button>

              {/* Model selector — inline */}
              <div className="flex items-center gap-2">
                <CreatePageDropDown data={models} handleChange={handleChange} form={form} setForm={setForm} />
              </div>
            </div>

            <div className="flex gap-3 items-center">
              <button
                onClick={handleSurpriseMe}
                className="text-xs font-semibold uppercase tracking-wider text-zinc-500 hover:text-white transition-colors px-4 py-2.5 rounded-full hover:bg-white/5"
              >
                Surprise Me
              </button>
              <LiquidMetalButton onClick={generateImage} className="px-10 py-3 rounded-full">
                <span className="relative z-10 font-semibold tracking-wide">Synthesize</span>
              </LiquidMetalButton>
            </div>
          </div>
        </div>
      </div>

      {/* Generated / Generating / Error Display */}
      {(generatingImg || form.photo || errorHandler.isError) && (
        <div className="z-40 w-full max-w-4xl mx-auto px-4 flex flex-col items-center gap-8 mt-10">

          {generatingImg && (
            <div className="flex flex-col items-center gap-6 w-full max-w-2xl mx-auto h-[350px]">
              <SignalLinesLoader className="w-full h-full min-h-[300px]" />
              <div className="text-center mt-[-20px] relative z-10 pointer-events-none">
                <h2 className="text-2xl font-light text-zinc-200 tracking-widest uppercase animate-pulse">Synthesizing...</h2>
                <p className="text-zinc-600 font-mono text-sm mt-2">Model: {form.model}</p>
              </div>
            </div>
          )}

          {!generatingImg && errorHandler.isError && (
            <div className="bg-red-950/40 border border-red-500/50 p-10 rounded-3xl backdrop-blur-xl flex flex-col items-center text-center gap-4 shadow-2xl shadow-red-500/20">
              <BiSolidError className="text-red-500 text-6xl" />
              <h3 className="text-white text-2xl font-bold">Synthesis Failed</h3>
              <p className="text-red-300 bg-red-900/40 px-4 py-2 rounded-lg font-mono text-sm max-w-md">{errorHandler.status}</p>
              <button onClick={() => { setErrorHandler({ isError: false, status: '' }); setForm({ ...form, photo: '' }); }} className="mt-4 text-zinc-400 hover:text-white underline text-sm">
                Dismiss
              </button>
            </div>
          )}

          {!generatingImg && form.photo && (
            <div className="relative w-full rounded-2xl overflow-hidden glass-panel shadow-[0_30px_100px_rgba(0,0,0,0.8)] border-white/20 theater-mode group">
              <div className="theater-lighting"></div>
              <img src={form.photo} alt="Generated" className="w-full h-auto rounded-2xl" style={getFilterStyle()} />

              {/* Floating Toolbar */}
              <div className="absolute top-5 right-5 flex flex-col gap-2">
                <button
                  onClick={() => setShowEditorModal(true)}
                  className="w-11 h-11 rounded-full metallic-btn flex items-center justify-center hover:scale-110 transition-transform shadow-xl"
                  title="Edit Image"
                >
                  <FiEdit3 size={18} className="relative z-10 text-white" />
                </button>
                <button
                  onClick={handleDownload}
                  className="w-11 h-11 rounded-full metallic-btn flex items-center justify-center hover:scale-110 transition-transform shadow-xl"
                  title="Download"
                >
                  <FiDownload size={18} className="relative z-10 text-white" />
                </button>
              </div>

              {/* Bottom Share Bar */}
              <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between p-4 bg-black/70 backdrop-blur-xl border border-white/10 rounded-2xl">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-[9px] font-bold shrink-0">
                      {form.name?.[0]?.toUpperCase() || '?'}
                    </div>
                    <p className="text-zinc-300 text-xs font-medium">{form.name}</p>
                  </div>
                  <p className="text-zinc-500 text-xs truncate max-w-[180px] sm:max-w-sm">{form.prompt}</p>
                </div>
                <LiquidMetalButton onClick={handleSubmit} disabled={loading} className="py-2 px-6 rounded-xl text-sm shrink-0 ml-4">
                  <span className="relative z-10">{loading ? 'Publishing...' : <><FiShare2 className="inline mr-1.5 relative z-10" />Publish</>}</span>
                </LiquidMetalButton>
              </div>
            </div>
          )}

          {/* Session History */}
          {sessionHistory.length > 1 && !generatingImg && (
            <div className="w-full">
              <p className="text-xs text-zinc-600 uppercase tracking-widest font-mono mb-3">Session History</p>
              <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
                {sessionHistory.map((img, idx) => (
                  <img
                    key={idx}
                    src={img}
                    onClick={() => setForm(prev => ({ ...prev, photo: img }))}
                    className={`w-20 h-20 rounded-xl object-cover cursor-pointer border-2 transition-all hover:scale-105 shrink-0 ${form.photo === img ? 'border-white/40' : 'border-white/5'}`}
                    alt=""
                  />
                ))}
              </div>
            </div>
          )}

          {form.photo && !generatingImg && (
            <button onClick={() => setForm({ ...form, photo: '' })} className="text-zinc-600 hover:text-white transition-colors flex items-center gap-2 text-sm mb-10">
              <FiChevronLeft /> Clear Image
            </button>
          )}
        </div>
      )}

      {/* Left Drawer: Styles */}
      <div className={`glass-drawer glass-drawer-left ${isLeftDrawerOpen ? 'open' : ''} p-6 flex flex-col gap-6`}>
        <div className="flex justify-between items-center border-b border-white/10 pb-4">
          <h3 className="text-white font-bold text-lg flex items-center gap-2"><FiImage className="text-white/60" /> Style Presets</h3>
          <button onClick={() => setIsLeftDrawerOpen(false)} className="text-zinc-500 hover:text-white p-1">
            <FiChevronLeft size={22} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-1">
          {STYLE_PRESETS.map((style) => (
            <button
              key={style.name}
              onClick={() => { handleStyleApply(style.prompt); setIsLeftDrawerOpen(false); }}
              className="w-full text-left p-4 rounded-xl bg-white/[0.03] border border-white/5 hover:bg-white/[0.07] hover:border-white/20 transition-all group flex items-center gap-4"
            >
              <span className="text-2xl opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all">{style.icon}</span>
              <div>
                <p className="text-white font-medium text-sm">{style.name}</p>
                <p className="text-zinc-600 text-xs line-clamp-1 mt-0.5">{style.prompt}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {showEditorModal && form.photo && (
        <ImageEditorModal
          imageUrl={form.photo}
          onSave={(editedUrl) => { setForm(prev => ({ ...prev, photo: editedUrl })); setShowEditorModal(false); }}
          onClose={() => setShowEditorModal(false)}
        />
      )}
    </section>
  );
};

export default CreatePost;