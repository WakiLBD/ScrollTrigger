// ==========================================
// 🏛️ MODULE 1: DOM Elements & Configuration
// ==========================================
const DOM = {
    canvas: document.getElementById("matcha-canvas"),
    ctx: document.getElementById("matcha-canvas").getContext("2d"),
    scrollWrapper: document.querySelector(".scroll-wrapper"),
    preloader: document.getElementById("preloader"),
    progressBar: document.getElementById("progress-bar"),
    loadingText: document.getElementById("loading-text"),
};

const CONFIG = {
    totalFrames: 197, 
    imagePrefix: "./images/ezgif-frame-", 
    imageExt: ".jpg",
};

// গ্লোবাল ক্যাশে মেমরি (ব্রাউজার ক্র্যাশ রোধ করতে)
const imageCache = [];
let loadedCount = 0;

// ==========================================
// 🧠 MODULE 2: Advanced Preloading 
// (Error 2 & 4 Solution: Promise.all + Real Caching)
// ==========================================
const preloadImages = async () => {
    const promises = [];

    for (let i = 1; i <= CONFIG.totalFrames; i++) {
        const indexStr = i.toString().padStart(3, '0'); // 001, 002 ফরম্যাট
        const imgSrc = `${CONFIG.imagePrefix}${indexStr}${CONFIG.imageExt}`;

        // প্রতিটি ইমেজের জন্য একটি Promise তৈরি
        promises.push(new Promise((resolve) => {
            const img = new Image();
            img.src = imgSrc;

            // ছবি পুরোপুরি ফিজিক্যালি ডাউনলোড হলে
            img.onload = () => {
                loadedCount++;
                updateProgress(loadedCount, CONFIG.totalFrames);
                imageCache[i - 1] = img; // সিরিয়াল অনুযায়ী ক্যাশে সেভ করা
                resolve();
            };

            // যদি কোনো ছবি মিসিং থাকে, ওয়েবসাইট যেন আটকে না যায় (Robustness)
            img.onerror = () => {
                console.warn(`⚠️ Frame ${i} missing! Skipping safely.`);
                loadedCount++;
                resolve(); // ফেইল হলেও প্রমিজ রিসলভ করা হবে যাতে সাইট লোড হয়
            };
        }));
    }

    // Promise.all নিশ্চিত করবে যে ১৯৭টি ছবি না আসা পর্যন্ত সাইট ওপেন হবে না
    await Promise.all(promises);
    initWebsite(); // সব রেডি হলে ওয়েবসাইট চালু
};

const updateProgress = (loaded, total) => {
    const percent = Math.floor((loaded / total) * 100);
    DOM.progressBar.style.width = `${percent}%`;
    DOM.loadingText.innerText = `Brewing Magic... ${percent}%`;
};

// ==========================================
// 🧠 MODULE 3: Retina Display Canvas Scaling 
// (Error 3 Solution: Pixel Ratio Fix)
// ==========================================
const setupCanvasQuality = () => {
    if (!imageCache[0]) return;
    
    // ক্যানভাসের ইন্টারনাল সাইজ হবে ছবির অরিজিনাল সাইজ (High-Res)
    // কিন্তু CSS (max-width) ক্যানভাসকে ছোট করে সুন্দর বক্সে দেখাবে। এতে ছবি ফাটবে না।
    DOM.canvas.width = imageCache[0].naturalWidth;
    DOM.canvas.height = imageCache[0].naturalHeight;
};

// ==========================================
// 🎨 MODULE 4: Render Engine
// ==========================================
const drawFrame = (frameIndex) => {
    const img = imageCache[frameIndex];
    if (img) {
        // পুরোনো ফ্রেম মুছে নতুন ফ্রেম ড্র করা
        DOM.ctx.clearRect(0, 0, DOM.canvas.width, DOM.canvas.height);
        DOM.ctx.drawImage(img, 0, 0);
    }
};

// ==========================================
// 🧠 MODULE 5: Scroll Engine 
// (Error 1 Solution: Container-bound + requestAnimationFrame)
// ==========================================
let isTicking = false; // Memory leak ও ফ্লাকচুয়েশন থামানোর ফ্ল্যাগ

const handleScroll = () => {
    // Scroll event ফায়ার হলে ব্রাউজার ফ্রি হওয়া পর্যন্ত অপেক্ষা করবে
    if (!isTicking) {
        window.requestAnimationFrame(() => {
            calculateAndDraw();
            isTicking = false;
        });
        isTicking = true;
    }
};

const calculateAndDraw = () => {
    // Container-bound math: শুধুমাত্র '.scroll-wrapper' এর পজিশন চেক করা হবে
    // পেজের নিচে হাজারটা মেনু/ফুটার থাকলেও অ্যানিমেশনের হিসাবে ভুল হবে না।
    const rect = DOM.scrollWrapper.getBoundingClientRect();
    
    // র‍্যাপারটি কতটুকু স্ক্রল করার জায়গা দিচ্ছে
    const scrollableDistance = rect.height - window.innerHeight;
    
    // কত শতাংশ স্ক্রল হয়েছে (0 থেকে 1 এর মধ্যে)
    let scrollFraction = -rect.top / scrollableDistance;
    
    // ভ্যালু যেন কখনোই 0 এর নিচে বা 1 এর উপরে না যায় (Clamping)
    scrollFraction = Math.max(0, Math.min(1, scrollFraction));
    
    // ফ্রেম ইনডেক্স বের করা (0 থেকে 196)
    const frameIndex = Math.min(
        CONFIG.totalFrames - 1,
        Math.floor(scrollFraction * CONFIG.totalFrames)
    );
    
    drawFrame(frameIndex);
};

// ==========================================
// 🚀 MODULE 6: Initialization (The Magic Trigger)
// ==========================================
const initWebsite = () => {
    // ১. লোডার স্মুথলি গায়েব করা
    DOM.preloader.style.opacity = '0';
    
    setTimeout(() => {
        DOM.preloader.style.display = 'none';
        
        // ২. ক্যানভাস কোয়ালিটি সেট করা এবং প্রথম ছবি (Frame 0) ড্র করা
        setupCanvasQuality();
        drawFrame(0);
        
        // ৩. স্ক্রল ইভেন্ট চালু করা (passive: true দিলে মোবাইলে স্ক্রলিং মাখনের মতো হয়)
        window.addEventListener('scroll', handleScroll, { passive: true });
        
        // ৪. ইউজার উইন্ডো রিসাইজ করলে ক্যানভাস যেন নষ্ট না হয়
        window.addEventListener('resize', () => {
            setupCanvasQuality();
            calculateAndDraw();
        });

    }, 800); // .8s CSS transition এর সাথে মিল রেখে
};

// ==========================================
// 🎬 Start the Sequence!
// ==========================================
window.addEventListener('DOMContentLoaded', preloadImages);