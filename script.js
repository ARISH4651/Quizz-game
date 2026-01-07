
// ===== QUIZ DATA =====
const quizQuestions = [
    {
        question: "Which planet is known as the Red Planet?",
        options: ["Venus", "Mars", "Jupiter", "Saturn"],
        correct: 1
    },
    {
        question: "What is the capital of Japan?",
        options: ["Seoul", "Beijing", "Tokyo", "Bangkok"],
        correct: 2
    },
    {
        question: "Who painted the Mona Lisa?",
        options: ["Vincent van Gogh", "Pablo Picasso", "Leonardo da Vinci", "Michelangelo"],
        correct: 2
    },
    {
        question: "What is the largest ocean on Earth?",
        options: ["Atlantic Ocean", "Indian Ocean", "Arctic Ocean", "Pacific Ocean"],
        correct: 3
    },
    {
        question: "What is the speed of light?",
        options: ["299,792 km/s", "150,000 km/s", "400,000 km/s", "250,000 km/s"],
        correct: 0
    }
];

// ===== GAME STATE =====
let currentQuestion = 0;
let score = 0;
let streak = 0;
let maxStreak = 0;
let timeLeft = 15;
let timerInterval = null;
let questionStartTime = 0;   
let responseTimes = [];
let correctAnswers = 0;
let wrongAnswers = 0;
let hesitationCount = 0;

// ===== DOM ELEMENTS =====
const welcomeScreen = document.getElementById('welcomeScreen');
const quizScreen = document.getElementById('quizScreen');
const resultsScreen = document.getElementById('resultsScreen');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');

const scoreDisplay = document.getElementById('scoreDisplay');
const streakDisplay = document.getElementById('streakCount');
const streakFire = document.getElementById('streakFire');
const timerDisplay = document.getElementById('timerDisplay');
const timerNumber = document.getElementById('timerNumber');
const timerCircle = document.getElementById('timerCircle');

const currentQDisplay = document.getElementById('currentQ');
const progressPercent = document.getElementById('progressPercent');
const progressFill = document.getElementById('progressFill');

const questionCard = document.getElementById('questionCard');
const questionNum = document.getElementById('questionNum');
const questionText = document.getElementById('questionText');
const optionsGrid = document.getElementById('optionsGrid');

const aiToast = document.getElementById('aiToast');
const aiMessage = document.getElementById('aiMessage');

const accuracyStat = document.getElementById('accuracyStat');
const finalScore = document.getElementById('finalScore');
const avgSpeed = document.getElementById('avgSpeed');
const aiSummary = document.getElementById('aiSummary');

// ===== GROQ AI CONFIGURATION =====


// ===== EVENT LISTENERS =====
startBtn.addEventListener('click', startQuiz);
restartBtn.addEventListener('click', resetQuiz);

// ===== SOUND EFFECTS (Web Audio API) =====
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    switch(type) {
        case 'correct':
            oscillator.frequency.value = 800;
            oscillator.type = 'sine';
            gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
            oscillator.start();
            oscillator.stop(audioCtx.currentTime + 0.3);
            break;
        case 'wrong':
            oscillator.frequency.value = 200;
            oscillator.type = 'sawtooth';
            gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
            oscillator.start();
            oscillator.stop(audioCtx.currentTime + 0.2);
            break;
        case 'click':
            oscillator.frequency.value = 600;
            oscillator.type = 'square';
            gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
            oscillator.start();
            oscillator.stop(audioCtx.currentTime + 0.05);
            break;
    }
}

// ===== ANIMATIONS =====
function animateScreenTransition(hideScreen, showScreen) {
    gsap.to(hideScreen, {
        opacity: 0,
        duration: 0.5,
        onComplete: () => {
            hideScreen.classList.remove('active');
            showScreen.classList.add('active');
            gsap.fromTo(showScreen, 
                { opacity: 0, scale: 0.95 },
                { opacity: 1, scale: 1, duration: 0.5, ease: 'power2.out' }
            );
        }
    });
}

function animateQuestionTransition() {
    // Exit animation for current question
    gsap.to(questionCard, {
        y: -30,
        opacity: 0,
        filter: 'blur(10px)',
        duration: 0.3,
        ease: 'power2.in',
        onComplete: () => {
            loadQuestion();
            // Enter animation for new question
            gsap.fromTo(questionCard,
                { y: 30, opacity: 0, filter: 'blur(10px)', scale: 0.95 },
                { y: 0, opacity: 1, filter: 'blur(0px)', scale: 1, duration: 0.5, ease: 'power2.out' }
            );
        }
    });
}

function animateOptionHover(option) {
    gsap.to(option, {
        y: -4,
        duration: 0.2,
        ease: 'power2.out'
    });
}

function animateOptionLeave(option) {
    gsap.to(option, {
        y: 0,
        duration: 0.2,
        ease: 'power2.out'
    });
}

function showAIToast(message) {
    aiMessage.textContent = message;
    aiToast.classList.add('show');
    
    gsap.fromTo(aiToast,
        { scale: 0.8, opacity: 0 },
        { 
            scale: 1, 
            opacity: 1, 
            duration: 0.4, 
            ease: 'back.out(1.7)',
            onComplete: () => {
                setTimeout(() => {
                    gsap.to(aiToast, {
                        scale: 0.8,
                        opacity: 0,
                        duration: 0.3,
                        ease: 'back.in(1.7)',
                        onComplete: () => aiToast.classList.remove('show')
                    });
                }, 2000);
            }
        }
    );
}

function celebrateCorrectAnswer() {
    // Confetti burst
    confetti({
        particleCount: 50,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#00ffff', '#9d4edd', '#ccff00']
    });
    
    playSound('correct');
}

function vibrateWrongAnswer(option) {
    // Vibration effect (if supported)
    if (navigator.vibrate) {
        navigator.vibrate([50, 30, 50]);
    }
    
    playSound('wrong');
}

// ===== TIMER FUNCTIONS =====
function startTimer() {
    timeLeft = 30;
    updateTimerDisplay();
    
    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerDisplay();
        
        // Check for hesitation (if time drops below 5 and they haven't answered)
        if (timeLeft === 5) {
            hesitationCount++;
            timerCircle.classList.add('warning');
        }
        
        if (timeLeft <= 3) {
            timerCircle.classList.add('danger');
            timerCircle.classList.remove('warning');
        }
        
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            handleTimeout();
        }
    }, 1000);
}

function updateTimerDisplay() {
    timerDisplay.textContent = `${timeLeft}s`;
    timerNumber.textContent = timeLeft;
    
    // Circular progress
    const circumference = 283; // 2 * PI * 45
    const progress = (timeLeft / 15) * circumference;
    timerCircle.style.strokeDashoffset = circumference - progress;
}

function stopTimer() {
    clearInterval(timerInterval);
    timerCircle.classList.remove('warning', 'danger');
}

function handleTimeout() {
    wrongAnswers++;
    streak = 0;
    updateStreak();
    showAIToast("Time's up! Stay sharp! ⚡");
    
    setTimeout(() => {
        nextQuestion();
    }, 1500);
}

// ===== QUIZ LOGIC =====
function startQuiz() {
    playSound('click');
    animateScreenTransition(welcomeScreen, quizScreen);
    resetGameState();
    animateQuestionTransition();
}

function resetGameState() {
    currentQuestion = 0;
    score = 0;
    streak = 0;
    maxStreak = 0;
    correctAnswers = 0;
    wrongAnswers = 0;
    responseTimes = [];
    hesitationCount = 0;
    
    updateScore();
    updateStreak();
    updateProgress();
}

function loadQuestion() {
    const q = quizQuestions[currentQuestion];
    questionNum.textContent = currentQuestion + 1;
    questionText.textContent = q.question;
    
    // Clear and rebuild options
    optionsGrid.innerHTML = '';
    
    q.options.forEach((option, index) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.textContent = option;
        btn.dataset.index = index;
        
        // Hover effects
        btn.addEventListener('mouseenter', () => {
            animateOptionHover(btn);
            playSound('click');
        });
        btn.addEventListener('mouseleave', () => animateOptionLeave(btn));
        
        btn.addEventListener('click', () => handleAnswer(index, btn));
        
        optionsGrid.appendChild(btn);
    });
    
    // Stagger animation for options
    gsap.fromTo('.option-btn',
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.3, stagger: 0.1, ease: 'power2.out' }
    );
    
    questionStartTime = Date.now();
    startTimer();
    updateProgress();
}

function handleAnswer(selectedIndex, selectedBtn) {
    stopTimer();
    
    const responseTime = (Date.now() - questionStartTime) / 1000;
    responseTimes.push(responseTime);
    
    const q = quizQuestions[currentQuestion];
    const isCorrect = selectedIndex === q.correct;
    
    // Disable all options
    document.querySelectorAll('.option-btn').forEach(btn => {
        btn.classList.add('disabled');
    });
    
    if (isCorrect) {
        correctAnswers++;
        streak++;
        maxStreak = Math.max(maxStreak, streak);
        
        // Calculate score with streak multiplier
        const points = 100 * Math.min(streak, 3);
        score += points;
        
        selectedBtn.classList.add('correct');
        celebrateCorrectAnswer();
        updateScore();
        updateStreak();
        
        // Generate AI feedback
        generateAIFeedback('correct', responseTime);
        
    } else {
        wrongAnswers++;
        streak = 0;
        
        selectedBtn.classList.add('wrong');
        vibrateWrongAnswer(selectedBtn);
        
        // Show correct answer
        const correctBtn = document.querySelector(`.option-btn[data-index="${q.correct}"]`);
        setTimeout(() => {
            correctBtn.classList.add('correct');
        }, 300);
        
        updateStreak();
        
        // Generate AI feedback
        generateAIFeedback('wrong', responseTime);
    }
    
    setTimeout(() => {
        nextQuestion();
    }, 2500);
}

function nextQuestion() {
    currentQuestion++;
    
    if (currentQuestion < quizQuestions.length) {
        animateQuestionTransition();
    } else {
        endQuiz();
    }
}

function endQuiz() {
    stopTimer();
    animateScreenTransition(quizScreen, resultsScreen);
    displayResults();
    generateFinalAISummary();
}

function updateScore() {
    gsap.to(scoreDisplay, {
        textContent: score,
        duration: 0.5,
        snap: { textContent: 1 },
        ease: 'power2.out'
    });
}

function updateStreak() {
    streakDisplay.textContent = streak;
    
    if (streak > 0) {
        streakFire.classList.add('active');
        gsap.fromTo(streakFire,
            { scale: 0.5 },
            { scale: 1, duration: 0.3, ease: 'back.out(1.7)' }
        );
    } else {
        streakFire.classList.remove('active');
    }
}

function updateProgress() {
    const progress = ((currentQuestion + 1) / quizQuestions.length) * 100;
    currentQDisplay.textContent = currentQuestion + 1;
    progressPercent.textContent = `${Math.round(progress)}%`;
    progressFill.style.width = `${progress}%`;
}

function displayResults() {
    const accuracy = Math.round((correctAnswers / quizQuestions.length) * 100);
    const avgResponseTime = (responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length).toFixed(1);
    
    // Animate stats appearing
    gsap.fromTo(['.stat-card', '.ai-summary'],
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.1, ease: 'power2.out' }
    );
    
    // Animate values counting up
    gsap.to(accuracyStat, {
        textContent: `${accuracy}%`,
        duration: 1,
        ease: 'power2.out'
    });
    
    gsap.to(finalScore, {
        textContent: score,
        duration: 1,
        snap: { textContent: 1 },
        ease: 'power2.out'
    });
    
    avgSpeed.textContent = `${avgResponseTime}s`;
}

function resetQuiz() {
    playSound('click');
    currentQuestion = 0;
    animateScreenTransition(resultsScreen, welcomeScreen);
}

// ===== AI INTEGRATION =====
async function generateAIFeedback(type, responseTime) {
    const prompt = `You are a competitive quiz game coach. User just answered ${type === 'correct' ? 'CORRECTLY' : 'INCORRECTLY'} in ${responseTime.toFixed(1)}s.
Current streak: ${streak}
Total correct: ${correctAnswers}
Total wrong: ${wrongAnswers}

Generate ONE ultra-short motivational message (MAX 8 words) that:
- Feels competitive and energetic
- Pushes engagement
- Matches fast-paced quiz tone
- NO emojis, NO punctuation at the end

Examples: "Lightning fast brilliant", "Stay sharp next one harder", "Streak breaking keep pushing"`;

    try {
        const response = await fetch(GROQ_API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${GROQ_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'mixtral-8x7b-32768',
                messages: [{ role: 'user', content: prompt }],
                max_tokens: 20,
                temperature: 0.8
            })
        });
        
        const data = await response.json();
        const message = data.choices[0].message.content.trim();
        showAIToast(message);
    } catch (error) {
        console.error('AI Error:', error);
        // Fallback messages
        const fallbacks = type === 'correct' 
            ? ["Crushing it!", "Beast mode activated!", "Unstoppable force!", "Pure genius!"]
            : ["Shake it off!", "Comeback time!", "Focus up!", "Next one yours!"];
        showAIToast(fallbacks[Math.floor(Math.random() * fallbacks.length)]);
    }
}

async function generateFinalAISummary() {
    const accuracy = Math.round((correctAnswers / quizQuestions.length) * 100);
    const avgResponseTime = (responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length).toFixed(1);
    
    const prompt = `You are a competitive quiz game analyst. Performance summary:
- Accuracy: ${accuracy}%
- Correct: ${correctAnswers}
- Wrong: ${wrongAnswers}
- Max streak: ${maxStreak}
- Avg response time: ${avgResponseTime}s
- Hesitations: ${hesitationCount}
- Final score: ${score}

Generate ONE personalized performance analysis (MAX 20 words) that:
- Feels like a competitive coach
- Highlights key strength or weakness
- Motivates to play again
- Professional but energetic tone`;

    try {
        const response = await fetch(GROQ_API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${GROQ_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'mixtral-8x7b-32768',
                messages: [{ role: 'user', content: prompt }],
                max_tokens: 50,
                temperature: 0.7
            })
        });
        
        const data = await response.json();
        const summary = data.choices[0].message.content.trim();
        
        // Animate typing effect
        typeWriter(aiSummary, summary, 30);
    } catch (error) {
        console.error('AI Error:', error);
        aiSummary.textContent = accuracy >= 80 
            ? "Exceptional performance! Your speed and accuracy are championship level. Ready for the next challenge?"
            : "Solid effort! Focus on speed without sacrificing accuracy. You've got the potential—unleash it!";
    }
}

function typeWriter(element, text, speed) {
    element.textContent = '';
    let i = 0;
    
    function type() {
        if (i < text.length) {
            element.textContent += text.charAt(i);
            i++;
            setTimeout(type, speed);
        }
    }
    
    type();
}

// ===== INITIALIZE =====
document.addEventListener('DOMContentLoaded', () => {
    // Add subtle parallax to background
    document.addEventListener('mousemove', (e) => {
        const x = (e.clientX / window.innerWidth - 0.5) * 20;
        const y = (e.clientY / window.innerHeight - 0.5) * 20;
        
        gsap.to('.bg-gradient', {
            x: x,
            y: y,
            duration: 1,
            ease: 'power2.out'
        });
    });
});
