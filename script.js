// ===== ADAPTIVE DIFFICULTY QUIZ DATA =====
const questionBank = {
    easy: [
        {
            question: "Which planet is known as the Red Planet?",
            options: ["Venus", "Mars", "Jupiter", "Saturn"],
            correct: 1,
            difficulty: "easy",
            points: 5
        },
        {
            question: "What is the capital of France?",
            options: ["Berlin", "Madrid", "Paris", "Rome"],
            correct: 2,
            difficulty: "easy",
            points: 5
        },
        {
            question: "How many continents are there?",
            options: ["5", "6", "7", "8"],
            correct: 2,
            difficulty: "easy",
            points: 5
        },
        {
            question: "What color is the sky on a clear day?",
            options: ["Green", "Blue", "Red", "Yellow"],
            correct: 1,
            difficulty: "easy",
            points: 5
        },
        {
            question: "What is 10 + 10?",
            options: ["15", "20", "25", "30"],
            correct: 1,
            difficulty: "easy",
            points: 5
        }
    ],
    medium: [
        {
            question: "What is the capital of Japan?",
            options: ["Seoul", "Beijing", "Tokyo", "Bangkok"],
            correct: 2,
            difficulty: "medium",
            points: 10
        },
        {
            question: "Who painted the Mona Lisa?",
            options: ["Vincent van Gogh", "Pablo Picasso", "Leonardo da Vinci", "Michelangelo"],
            correct: 2,
            difficulty: "medium",
            points: 10
        },
        {
            question: "What is the largest ocean on Earth?",
            options: ["Atlantic Ocean", "Indian Ocean", "Arctic Ocean", "Pacific Ocean"],
            correct: 3,
            difficulty: "medium",
            points: 10
        },
        {
            question: "In which year did World War II end?",
            options: ["1943", "1944", "1945", "1946"],
            correct: 2,
            difficulty: "medium",
            points: 10
        },
        {
            question: "What is the chemical symbol for gold?",
            options: ["Go", "Au", "Gd", "Ag"],
            correct: 1,
            difficulty: "medium",
            points: 10
        }
    ],
    hard: [
        {
            question: "What is the speed of light in a vacuum?",
            options: ["299,792 km/s", "150,000 km/s", "400,000 km/s", "250,000 km/s"],
            correct: 0,
            difficulty: "hard",
            points: 15
        },
        {
            question: "Which programming paradigm does Haskell primarily use?",
            options: ["Object-oriented", "Functional", "Procedural", "Logic"],
            correct: 1,
            difficulty: "hard",
            points: 15
        },
        {
            question: "What is the derivative of x² with respect to x?",
            options: ["x", "2x", "x³", "2x²"],
            correct: 1,
            difficulty: "hard",
            points: 15
        },
        {
            question: "Which neurotransmitter is primarily affected by SSRIs?",
            options: ["Dopamine", "GABA", "Serotonin", "Acetylcholine"],
            correct: 2,
            difficulty: "hard",
            points: 15
        },
        {
            question: "What is the time complexity of QuickSort in the worst case?",
            options: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"],
            correct: 2,
            difficulty: "hard",
            points: 15
        }
    ]
};

// Generate quiz based on adaptive difficulty
let quizQuestions = [];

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
let totalQuestions = 5;
let currentDifficulty = 'medium'; // Start at medium
let difficultyHistory = [];
let performanceProfile = {
    accuracy: 0,
    avgSpeed: 0,
    fastAnswers: 0,
    slowAnswers: 0,
    perfectRun: true
};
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
        case 'level':
            // Ascending arpeggio for level up
            [600, 750, 900, 1200].forEach((freq, i) => {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.frequency.value = freq;
                osc.type = 'sine';
                gain.gain.setValueAtTime(0.2, audioCtx.currentTime + i * 0.1);
                gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + i * 0.1 + 0.2);
                osc.start(audioCtx.currentTime + i * 0.1);
                osc.stop(audioCtx.currentTime + i * 0.1 + 0.2);
            });
            break;
    }
}

function showPointsGain(points, element) {
    const pointsEl = document.createElement('div');
    pointsEl.className = 'points-gain';
    pointsEl.textContent = `+${points}`;
    pointsEl.style.position = 'absolute';
    pointsEl.style.left = element.offsetLeft + element.offsetWidth / 2 + 'px';
    pointsEl.style.top = element.offsetTop + 'px';
    document.getElementById('quizScreen').appendChild(pointsEl);
    
    gsap.fromTo(pointsEl,
        { opacity: 1, y: 0, scale: 0.5 },
        { 
            opacity: 0, 
            y: -80, 
            scale: 1.5, 
            duration: 1.2, 
            ease: 'power2.out',
            onComplete: () => pointsEl.remove()
        }
    );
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

// ===== ADAPTIVE DIFFICULTY ENGINE =====
function generateAdaptiveQuiz() {
    quizQuestions = [];
    difficultyHistory = [currentDifficulty];
    
    // Start with current difficulty
    for (let i = 0; i < totalQuestions; i++) {
        const difficulty = i === 0 ? currentDifficulty : 'medium';
        const pool = questionBank[difficulty];
        const randomQ = pool[Math.floor(Math.random() * pool.length)];
        quizQuestions.push({...randomQ});
    }
}

function adjustDifficulty() {
    const currentAccuracy = correctAnswers / (currentQuestion + 1);
    const recentSpeed = responseTimes.length >= 2 
        ? responseTimes.slice(-2).reduce((a, b) => a + b, 0) / 2 
        : 999;
    
    let newDifficulty = currentDifficulty;
    let reason = '';
    
    // Adaptive logic
    if (currentAccuracy >= 0.8 && recentSpeed < 5 && streak >= 2) {
        newDifficulty = 'hard';
        reason = '🔥 Crushing it! Unlocking HARD mode...';
    } else if (currentAccuracy <= 0.4 || (wrongAnswers >= 2 && currentQuestion < 3)) {
        newDifficulty = 'easy';
        reason = '💪 Adjusting difficulty - let\'s build momentum!';
    } else {
        newDifficulty = 'medium';
        reason = currentDifficulty !== 'medium' ? '⚖️ Balancing challenge...' : '';
    }
    
    if (newDifficulty !== currentDifficulty && reason) {
        currentDifficulty = newDifficulty;
        difficultyHistory.push(newDifficulty);
        showDifficultyTransition(reason);
    }
    
    // Replace upcoming questions
    for (let i = currentQuestion + 1; i < totalQuestions; i++) {
        const pool = questionBank[newDifficulty];
        quizQuestions[i] = {...pool[Math.floor(Math.random() * pool.length)]};
    }
}

function showDifficultyTransition(message) {
    const transition = document.createElement('div');
    transition.className = 'difficulty-transition';
    transition.textContent = message;
    document.body.appendChild(transition);
    
    gsap.fromTo(transition, 
        { opacity: 0, y: 50, scale: 0.8 },
        { 
            opacity: 1, 
            y: 0, 
            scale: 1, 
            duration: 0.5, 
            ease: 'back.out(1.7)',
            onComplete: () => {
                setTimeout(() => {
                    gsap.to(transition, {
                        opacity: 0,
                        y: -30,
                        duration: 0.4,
                        onComplete: () => transition.remove()
                    });
                }, 2500);
            }
        }
    );
    
    playSound('level');
}

// ===== QUIZ LOGIC =====
function startQuiz() {
    playSound('click');
    animateScreenTransition(welcomeScreen, quizScreen);
    resetGameState();
    generateAdaptiveQuiz(); // Generate quiz based on difficulty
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
    currentDifficulty = 'medium'; // Reset to medium
    difficultyHistory = [];
    performanceProfile = {
        accuracy: 0,
        avgSpeed: 0,
        fastAnswers: 0,
        slowAnswers: 0,
        perfectRun: true
    };
    
    updateScore();
    updateStreak();
    updateProgress();
}

function loadQuestion() {
    const q = quizQuestions[currentQuestion];
    questionNum.textContent = currentQuestion + 1;
    
    // Add difficulty badge to question
    const difficultyBadge = getDifficultyBadge(q.difficulty);
    questionText.innerHTML = `${difficultyBadge} ${q.question}`;
    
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

function getDifficultyBadge(difficulty) {
    const badges = {
        easy: '<span class="diff-badge diff-easy">EASY</span>',
        medium: '<span class="diff-badge diff-medium">MEDIUM</span>',
        hard: '<span class="diff-badge diff-hard">HARD</span>'
    };
    return badges[difficulty] || '';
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
        
        // Calculate weighted score (difficulty + streak multiplier)
        const basePoints = q.points || 10;
        const streakMultiplier = Math.min(streak, 3);
        const points = basePoints * streakMultiplier;
        score += points;
        
        // Show points gained
        showPointsGain(points, selectedBtn);
        
        selectedBtn.classList.add('correct');
        celebrateCorrectAnswer();
        updateScore();
        updateStreak();
        
        // Track performance
        if (responseTime < 3) performanceProfile.fastAnswers++;
        
        // Generate AI feedback
        generateAIFeedback('correct', responseTime);
        
    } else {
        wrongAnswers++;
        streak = 0;
        performanceProfile.perfectRun = false;
        
        selectedBtn.classList.add('wrong');
        vibrateWrongAnswer(selectedBtn);
        
        // Show correct answer
        const correctBtn = document.querySelector(`.option-btn[data-index="${q.correct}"]`);
        setTimeout(() => {
            correctBtn.classList.add('correct');
        }, 300);
        
        updateStreak();
        
        // Track performance
        if (responseTime > 8) performanceProfile.slowAnswers++;
        
        // Generate AI feedback
        generateAIFeedback('wrong', responseTime);
    }
    
    // Adaptive difficulty check (after Q2 and Q4)
    if (currentQuestion === 1 || currentQuestion === 3) {
        setTimeout(() => adjustDifficulty(), 1000);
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
    const currentQ = quizQuestions[currentQuestion];
    const difficulty = currentQ?.difficulty || 'medium';
    
    const prompt = `You are a competitive quiz game coach. User just answered a ${difficulty.toUpperCase()} question ${type === 'correct' ? 'CORRECTLY' : 'INCORRECTLY'} in ${responseTime.toFixed(1)}s.
Current streak: ${streak}
Current difficulty: ${currentDifficulty}
Total correct: ${correctAnswers}
Total wrong: ${wrongAnswers}

Generate ONE ultra-short motivational message (MAX 8 words) that:
- Feels competitive and energetic
- Acknowledges difficulty level when relevant
- Pushes engagement
- Matches fast-paced quiz tone
- NO emojis, NO punctuation at the end

Examples: "Hard mode conquered beast", "Speed demon rising", "Difficulty cant stop you"`;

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
    const maxDifficulty = difficultyHistory.includes('hard') ? 'HARD' : 
                          difficultyHistory.includes('medium') ? 'MEDIUM' : 'EASY';
    
    const prompt = `You are a competitive quiz game analyst. Performance summary:
- Accuracy: ${accuracy}%
- Correct: ${correctAnswers}
- Wrong: ${wrongAnswers}
- Max difficulty reached: ${maxDifficulty}
- Perfect run: ${performanceProfile.perfectRun ? 'YES' : 'NO'}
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
