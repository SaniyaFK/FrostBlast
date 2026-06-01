/* ==========================================================================
   FROSTBLAST SCRIPTS - ANIMATION CORE & LOGIC
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    // 1. DOM ELEMENTS SELECTION
    const canvas = document.getElementById("animation-canvas");
    const ctx = canvas.getContext("2d");
    const preloader = document.getElementById("preloader");
    const progressBarFill = document.getElementById("progress-bar-fill");
    const loadingText = document.getElementById("loading-text");
    const loadingPercentage = document.getElementById("loading-percentage");
    const headerNav = document.getElementById("header-nav");
    
    // Interactive Panel Controls
    const displayFrameNum = document.getElementById("display-frame-num");
    const toggleAutoplay = document.getElementById("toggle-autoplay");
    const toggleEasing = document.getElementById("toggle-easing");
    const frameScrubber = document.getElementById("frame-scrubber");
    const sliderPercentage = document.getElementById("slider-percentage");
    
    // Story Cards & Anchors
    const storyCards = document.querySelectorAll(".story-card");
    const animationSection = document.getElementById("animation-section");
    
    // 2. CONFIGURATION & CONSTANTS
    const TOTAL_FRAMES = 240;
    const FRAME_PATHS = [];
    const images = [];
    
    // Generate image paths: frames/ezgif-frame-001.jpg -> frames/ezgif-frame-240.jpg
    for (let i = 1; i <= TOTAL_FRAMES; i++) {
        const frameNum = String(i).padStart(3, "0");
        FRAME_PATHS.push(`frames/ezgif-frame-${frameNum}.jpg`);
    }

    // Easing & Render Engine State
    let loadedCount = 0;
    let targetFrame = 1;
    let currentFrame = 1;
    let isAutoplay = false;
    let useEasing = true;
    const easingFactor = 0.08; // Lower is smoother/slower, higher is faster/snappier
    
    let autoplayDirection = 1;
    let autoplaySpeed = 0.5; // Increments per frame loop

    // 3. ASYNCHRONOUS IMAGE PRELOADER (Self-Healing Fallback Loader)
    function preloadImages() {
        return new Promise((resolve) => {
            let usePublicFallback = false;
            let initialLoadStarted = false;

            function startLoad(prefix) {
                loadedCount = 0;
                images.length = 0; // Clear the array for rebuild
                initialLoadStarted = true;

                for (let i = 1; i <= TOTAL_FRAMES; i++) {
                    const frameNum = String(i).padStart(3, "0");
                    const img = new Image();
                    img.src = `${prefix}ezgif-frame-${frameNum}.jpg`;

                    img.onload = () => {
                        // If we had to switch to fallback, ignore late loads from the failed attempt
                        if (prefix === "frames/" && usePublicFallback) return;

                        loadedCount++;
                        const percent = Math.floor((loadedCount / TOTAL_FRAMES) * 100);
                        
                        // Update Preloader UI
                        if (progressBarFill) progressBarFill.style.width = `${percent}%`;
                        if (loadingPercentage) loadingPercentage.textContent = `${percent}%`;
                        
                        if (loadingText) {
                            if (percent < 30) {
                                loadingText.textContent = "Booting Cryo-Thermal Cores...";
                            } else if (percent < 60) {
                                loadingText.textContent = "Caching High-Res Frame Assets...";
                            } else if (percent < 90) {
                                loadingText.textContent = "Stabilizing Lerp Interpolators...";
                            } else {
                                loadingText.textContent = "Flow Rates Peak. System Active.";
                            }
                        }

                        if (loadedCount === TOTAL_FRAMES) {
                            setTimeout(() => {
                                fadeOutPreloader();
                                resolve();
                            }, 500); // Small cushion for visual satisfaction
                        }
                    };

                    img.onerror = () => {
                        // If we are currently loading with "frames/" prefix and we fail, trigger the "public/frames/" fallback
                        if (prefix === "frames/" && !usePublicFallback) {
                            console.warn(`Frame ${frameNum} failed to load from frames/. Retrying with public/frames/ fallback...`);
                            usePublicFallback = true;
                            // Restart the load with the fallback prefix
                            startLoad("public/frames/");
                        } else {
                            // If the fallback also fails, increment to prevent loader lockup
                            loadedCount++;
                            if (loadedCount === TOTAL_FRAMES) {
                                fadeOutPreloader();
                                resolve();
                            }
                        }
                    };

                    images.push(img);
                }
            }

            // Initialize initial load with standard relative Vite server prefix
            startLoad("frames/");
        });
    }

    function fadeOutPreloader() {
        preloader.classList.add("fade-out");
        // Trigger initial canvas render
        resizeCanvas();
        requestAnimationFrame(renderLoop);
    }

    // 4. RESPONSIVE ASPECT-RATIO CANVAS DRAWER
    function resizeCanvas() {
        if (images.length === 0) return;
        
        // Match screen pixel density for sharp rendering
        const devicePixelRatio = window.devicePixelRatio || 1;
        canvas.width = window.innerWidth * devicePixelRatio;
        canvas.height = window.innerHeight * devicePixelRatio;
        
        drawFrame(Math.round(currentFrame));
    }

    function drawFrame(frameIndex) {
        const imgIndex = Math.max(0, Math.min(TOTAL_FRAMES - 1, frameIndex - 1));
        const img = images[imgIndex];
        
        if (!img || !img.complete) return;

        // Implement object-fit: cover logic on 2D Canvas context
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        const imgWidth = img.width;
        const imgHeight = img.height;

        const canvasRatio = canvasWidth / canvasHeight;
        const imgRatio = imgWidth / imgHeight;

        let drawWidth, drawHeight, offsetX, offsetY;

        if (canvasRatio > imgRatio) {
            // Screen is wider than image aspect ratio
            drawWidth = canvasWidth;
            drawHeight = canvasWidth / imgRatio;
            offsetX = 0;
            offsetY = (canvasHeight - drawHeight) / 2;
        } else {
            // Screen is taller than image aspect ratio
            drawWidth = canvasHeight * imgRatio;
            drawHeight = canvasHeight;
            offsetX = (canvasWidth - drawWidth) / 2;
            offsetY = 0;
        }

        ctx.clearRect(0, 0, canvasWidth, canvasHeight);
        ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
    }

    // 5. RENDERING ENGINE & LERP LOOP
    function renderLoop() {
        if (isAutoplay) {
            // Autoplay mode
            targetFrame += autoplaySpeed * autoplayDirection;
            if (targetFrame >= TOTAL_FRAMES) {
                targetFrame = TOTAL_FRAMES;
                autoplayDirection = -1; // Reverse loop for premium hover scrub feel
            } else if (targetFrame <= 1) {
                targetFrame = 1;
                autoplayDirection = 1;
            }
            
            // Sync slider and status
            if (frameScrubber) frameScrubber.value = Math.round(targetFrame);
            updateDashboardUI(Math.round(targetFrame));
        }

        // Apply Linear Interpolation (Lerp)
        if (useEasing) {
            const diff = targetFrame - currentFrame;
            if (Math.abs(diff) > 0.01) {
                currentFrame += diff * easingFactor;
            } else {
                currentFrame = targetFrame;
            }
        } else {
            // Snap directly without smooth blending
            currentFrame = targetFrame;
        }

        // Draw and update triggers
        drawFrame(Math.round(currentFrame));
        updateDashboardUI(Math.round(currentFrame));
        checkStoryTriggers(Math.round(currentFrame));

        requestAnimationFrame(renderLoop);
    }

    // 6. SCROLL AND RATIO TRACKING
    function handleScroll() {
        if (isAutoplay) return; // Scroll is locked out of scrubbing if autopilot is active

        const rect = animationSection.getBoundingClientRect();
        const sectionHeight = rect.height - window.innerHeight;
        const scrolledDistance = -rect.top;

        if (scrolledDistance >= 0 && scrolledDistance <= sectionHeight) {
            // Calculate exact percentage through active scroll zone
            const scrollPercent = scrolledDistance / sectionHeight;
            
            // Map percentage to target frame (1 to 240)
            targetFrame = 1 + scrollPercent * (TOTAL_FRAMES - 1);
            
            // Sync dashboard components
            if (frameScrubber) frameScrubber.value = Math.round(targetFrame);
            updateDashboardUI(Math.round(targetFrame));
        } else if (rect.top > 0) {
            targetFrame = 1;
        } else if (rect.bottom < window.innerHeight) {
            targetFrame = TOTAL_FRAMES;
        }

        // Transition nav-header on scroll
        if (headerNav) {
            if (window.scrollY > 50) {
                headerNav.classList.add("scrolled");
            } else {
                headerNav.classList.remove("scrolled");
            }
        }
    }

    // 7. STORY CARDS TRIGGERS CONTROLLER
    function checkStoryTriggers(frameIndex) {
        storyCards.forEach((card) => {
            const start = parseInt(card.getAttribute("data-frame-start"), 10);
            const end = parseInt(card.getAttribute("data-frame-end"), 10);

            if (frameIndex >= start && frameIndex <= end) {
                card.classList.add("active");
            } else {
                card.classList.remove("active");
            }
        });
    }

    // 8. INTERACTIVE PANEL EVENTS & SYNC
    function updateDashboardUI(frameIndex) {
        if (displayFrameNum) {
            const paddedFrame = String(Math.round(frameIndex)).padStart(3, "0");
            displayFrameNum.textContent = `${paddedFrame} / ${TOTAL_FRAMES}`;
        }
        
        if (sliderPercentage) {
            const percent = Math.round(((frameIndex - 1) / (TOTAL_FRAMES - 1)) * 100);
            sliderPercentage.textContent = `${percent}%`;
        }
    }

    // Autoplay Checkbox Toggle
    if (toggleAutoplay) {
        toggleAutoplay.addEventListener("change", (e) => {
            isAutoplay = e.target.checked;
            if (isAutoplay) {
                // Reset to current position
                targetFrame = currentFrame;
            }
        });
    }

    // Easing Checkbox Toggle
    if (toggleEasing) {
        toggleEasing.addEventListener("change", (e) => {
            useEasing = e.target.checked;
        });
    }

    // Manual Scrubbing Input Event
    if (frameScrubber) {
        frameScrubber.addEventListener("input", (e) => {
            if (isAutoplay) {
                // Force disable autopilot if user starts scrubbing manually
                isAutoplay = false;
                if (toggleAutoplay) toggleAutoplay.checked = false;
            }

            const selectedFrame = parseInt(e.target.value, 10);
            targetFrame = selectedFrame;
            
            // Sync scrollbar position to manual scrubber selection!
            const rect = animationSection.getBoundingClientRect();
            const docScrollY = window.scrollY;
            
            // Scroll height calculations
            const sectionTop = rect.top + docScrollY;
            const sectionHeight = rect.height - window.innerHeight;
            
            const scrollPercent = (selectedFrame - 1) / (TOTAL_FRAMES - 1);
            const targetScrollY = sectionTop + scrollPercent * sectionHeight;

            // Smooth scroll to synchronised frame spot
            window.scrollTo({
                top: targetScrollY,
                behavior: "auto" // Auto lets it snap instantly to prevent weird loop fight
            });
        });
    }

    // 9. WINDOW & RESIZE LISTENERS
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("scroll", handleScroll);

    // Initializer call
    preloadImages();
});
