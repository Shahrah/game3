/* ============================================
   عالم المعرفة - Main Application Engine
   ============================================ */

const App = (() => {
    // ---- State ----
    let state = {
        currentScreen: 'splash-screen',
        selectedSubject: null,
        selectedTopic: null,
        selectedDifficulty: null,
        isDailyChallenge: false,

        // Game state
        questions: [],
        currentQuestion: 0,
        score: 0,
        correctAnswers: 0,
        wrongAnswers: 0,
        skippedAnswers: 0,
        currentStreak: 0,
        roundStartTime: 0,
        questionStartTime: 0,
        timerInterval: null,
        timerValue: 30,
        hintUsed: false,
        answered: false,
        xpEarned: 0,
        questionResults: [], // 'correct', 'wrong', 'skipped'

        // Player persistent state
        player: {
            level: 1,
            xp: 0,
            totalXP: 0,
            totalStars: 0,
            streak: 0,
            bestStreak: 0,
            totalCorrect: 0,
            mathCorrect: 0,
            scienceCorrect: 0,
            arabicCorrect: 0,
            perfectRounds: 0,
            hardCompleted: 0,
            fastestAnswer: Infinity,
            topicsPlayed: new Set(),
            dailyChallengesCompleted: 0,
            achievements: [],
            mathQuestionsAnswered: 0,
            scienceQuestionsAnswered: 0,
            arabicQuestionsAnswered: 0,
            mathTotalQuestions: 0,
            scienceTotalQuestions: 0,
            arabicTotalQuestions: 0
        }
    };

    const QUESTIONS_PER_ROUND = 10;
    const TIMER_DURATION = { easy: 30, medium: 25, hard: 20 };
    const XP_PER_QUESTION = { easy: 10, medium: 20, hard: 30 };
    const LEVEL_TITLES = [
        'مبتدئ', 'متعلم', 'دارس', 'مجتهد', 'متفوق',
        'ماهر', 'بارع', 'متميز', 'عبقري', 'أسطورة',
        'نابغة', 'عالِم', 'فيلسوف', 'حكيم', 'إمام العلم'
    ];

    // ---- Initialization ----
    function init() {
        loadPlayerData();
        new ParticleSystem('particles-canvas');
        window.confetti = new ConfettiSystem('confetti-canvas');
        updateHomeUI();
        renderAchievementsPreview();
    }

    // ---- Screen Management ----
    function showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        const screen = document.getElementById(screenId);
        if (screen) {
            screen.classList.add('active');
            state.currentScreen = screenId;
            Sound.transition();
        }
    }

    // ---- Subject Selection ----
    function selectSubject(subject) {
        Sound.click();
        state.selectedSubject = subject;
        state.isDailyChallenge = false;
        renderTopics(subject);
        showScreen('topic-screen');
    }

    function renderTopics(subject) {
        const subjectData = QuestionsDB[subject];
        const titleEl = document.getElementById('topic-screen-title');
        titleEl.textContent = subjectData.name;

        const grid = document.getElementById('topics-grid');
        grid.innerHTML = '';

        Object.entries(subjectData.topics).forEach(([key, topic], index) => {
            const card = document.createElement('div');
            card.className = 'topic-card card-animate';
            card.style.animationDelay = `${index * 0.08}s`;
            card.onclick = () => selectTopic(key);

            const bgColor = subject === 'math' ? 'var(--math-bg)' : 'var(--science-bg)';

            card.innerHTML = `
                <div class="topic-icon" style="background: ${bgColor}">
                    <span>${topic.icon}</span>
                </div>
                <div class="topic-info">
                    <h3>${topic.name}</h3>
                    <p>${topic.description}</p>
                </div>
                <span class="topic-arrow">‹</span>
            `;
            grid.appendChild(card);
        });
    }

    // ---- Topic Selection ----
    function selectTopic(topic) {
        Sound.click();
        state.selectedTopic = topic;
        const topicData = QuestionsDB[state.selectedSubject].topics[topic];
        document.getElementById('difficulty-screen-title').textContent = topicData.name;
        showScreen('difficulty-screen');
    }

    // ---- Difficulty Selection ----
    function selectDifficulty(difficulty) {
        Sound.select();
        state.selectedDifficulty = difficulty;
        startGame();
    }

    // ---- Start Game ----
    function startGame() {
        // Prepare questions
        let questions = [];

        if (state.isDailyChallenge) {
            // Mix questions from all subjects/topics
            const allQuestions = [];
            Object.entries(QuestionsDB).forEach(([subjectKey, subject]) => {
                Object.entries(subject.topics).forEach(([topicKey, topic]) => {
                    ['easy', 'medium', 'hard'].forEach(diff => {
                        topic.questions[diff].forEach(q => {
                            allQuestions.push({
                                ...q,
                                subject: subjectKey,
                                topic: topicKey,
                                difficulty: diff
                            });
                        });
                    });
                });
            });
            questions = shuffleArray(allQuestions).slice(0, QUESTIONS_PER_ROUND);
        } else {
            const topicQuestions = QuestionsDB[state.selectedSubject].topics[state.selectedTopic].questions[state.selectedDifficulty];
            questions = shuffleArray([...topicQuestions]).slice(0, QUESTIONS_PER_ROUND).map(q => ({
                ...q,
                subject: state.selectedSubject,
                topic: state.selectedTopic,
                difficulty: state.selectedDifficulty
            }));
        }

        // Shuffle options for each question
        questions = questions.map(q => {
            const indices = q.options.map((_, i) => i);
            const shuffledIndices = shuffleArray(indices);
            const shuffledOptions = shuffledIndices.map(i => q.options[i]);
            const newCorrect = shuffledIndices.indexOf(q.correct);
            return { ...q, options: shuffledOptions, correct: newCorrect };
        });

        state.questions = questions;
        state.currentQuestion = 0;
        state.score = 0;
        state.correctAnswers = 0;
        state.wrongAnswers = 0;
        state.skippedAnswers = 0;
        state.currentStreak = 0;
        state.xpEarned = 0;
        state.questionResults = [];
        state.roundStartTime = Date.now();

        // Update UI badges
        if (!state.isDailyChallenge) {
            const subjectData = QuestionsDB[state.selectedSubject];
            const topicData = subjectData.topics[state.selectedTopic];
            document.getElementById('game-subject-badge').textContent = subjectData.name;
            document.getElementById('game-topic-badge').textContent = topicData.name;

            const badgeEl = document.getElementById('game-subject-badge');
            if (state.selectedSubject === 'math') {
                badgeEl.style.background = 'var(--math-bg)';
                badgeEl.style.color = 'var(--primary-light)';
            } else if (state.selectedSubject === 'science') {
                badgeEl.style.background = 'var(--science-bg)';
                badgeEl.style.color = 'var(--success-light)';
            } else if (state.selectedSubject === 'arabic') {
                badgeEl.style.background = 'var(--arabic-bg)';
                badgeEl.style.color = '#F43F5E';
            }
        } else {
            document.getElementById('game-subject-badge').textContent = 'تحدي يومي';
            document.getElementById('game-topic-badge').textContent = 'متنوع';
            document.getElementById('game-subject-badge').style.background = 'rgba(245, 158, 11, 0.15)';
            document.getElementById('game-subject-badge').style.color = 'var(--accent-light)';
        }

        document.getElementById('game-score').textContent = '0';
        document.getElementById('question-total').textContent = state.questions.length;

        // Render progress dots
        renderProgressDots();

        showScreen('game-screen');
        loadQuestion();
    }

    function renderProgressDots() {
        const container = document.getElementById('game-progress-dots');
        container.innerHTML = '';
        for (let i = 0; i < state.questions.length; i++) {
            const dot = document.createElement('div');
            dot.className = 'progress-dot' + (i === 0 ? ' current' : '');
            dot.id = `dot-${i}`;
            container.appendChild(dot);
        }
    }

    // ---- Load Question ----
    function loadQuestion() {
        const q = state.questions[state.currentQuestion];
        state.answered = false;
        state.hintUsed = false;
        state.questionStartTime = Date.now();

        // Update progress
        document.getElementById('question-current').textContent = state.currentQuestion + 1;
        const progress = ((state.currentQuestion) / state.questions.length) * 100;
        document.getElementById('game-progress-fill').style.width = `${progress}%`;

        // Update dots
        document.querySelectorAll('.progress-dot').forEach((dot, i) => {
            dot.classList.remove('current');
            if (i === state.currentQuestion) dot.classList.add('current');
        });

        // Set question text
        document.getElementById('question-text').textContent = q.q;

        // Hide hint
        document.getElementById('question-hint').style.display = 'none';
        document.getElementById('btn-hint').disabled = false;

        // Render answers
        const container = document.getElementById('answers-container');
        container.innerHTML = '';
        const labels = ['أ', 'ب', 'ج', 'د'];

        q.options.forEach((option, i) => {
            const btn = document.createElement('button');
            btn.className = 'answer-btn answer-reveal';
            btn.innerHTML = `<span class="answer-label">${labels[i]}</span>${option}`;
            btn.onclick = () => selectAnswer(i);
            container.appendChild(btn);
        });

        // Start timer
        startTimer(q.difficulty || state.selectedDifficulty);

        // Hide feedback
        document.getElementById('feedback-overlay').classList.remove('active');
    }

    // ---- Timer ----
    function startTimer(difficulty) {
        clearInterval(state.timerInterval);
        state.timerValue = TIMER_DURATION[difficulty] || 30;
        const maxTime = state.timerValue;

        updateTimerDisplay(state.timerValue, maxTime);

        state.timerInterval = setInterval(() => {
            state.timerValue--;
            updateTimerDisplay(state.timerValue, maxTime);

            // Timer sound effects
            if (state.timerValue <= 5 && state.timerValue > 0) {
                Sound.timerCritical();
            } else if (state.timerValue <= 10 && state.timerValue > 5) {
                Sound.timerTick();
            }

            if (state.timerValue <= 0) {
                clearInterval(state.timerInterval);
                if (!state.answered) {
                    timeUp();
                }
            }
        }, 1000);
    }

    function updateTimerDisplay(value, maxTime) {
        const timerText = document.getElementById('timer-text');
        const timerFill = document.getElementById('timer-fill');
        const timerContainer = document.getElementById('timer-container');

        timerText.textContent = value;

        const circumference = 2 * Math.PI * 45; // r = 45
        const offset = circumference * (1 - value / maxTime);
        timerFill.style.strokeDashoffset = offset;

        timerFill.classList.remove('warning', 'danger');
        timerContainer.classList.remove('timer-warning');

        if (value <= 5) {
            timerFill.classList.add('danger');
            timerContainer.classList.add('timer-warning');
        } else if (value <= 10) {
            timerFill.classList.add('warning');
        }
    }

    function timeUp() {
        Sound.timeUp();
        state.answered = true;
        state.currentStreak = 0;
        state.questionResults.push('wrong');
        state.wrongAnswers++;

        const q = state.questions[state.currentQuestion];

        // Mark correct answer
        const btns = document.querySelectorAll('.answer-btn');
        btns.forEach((btn, i) => {
            btn.classList.add('disabled');
            if (i === q.correct) btn.classList.add('correct');
        });

        updateDot(state.currentQuestion, 'wrong');

        showFeedback(false, 'انتهى الوقت! ⏰', q.explanation);
    }

    // ---- Answer Selection ----
    function selectAnswer(index) {
        if (state.answered) return;
        Sound.select();
        state.answered = true;
        clearInterval(state.timerInterval);

        const q = state.questions[state.currentQuestion];
        const isCorrect = index === q.correct;
        const answerTime = (Date.now() - state.questionStartTime) / 1000;

        const btns = document.querySelectorAll('.answer-btn');

        btns.forEach((btn, i) => {
            btn.classList.add('disabled');
            if (i === q.correct) btn.classList.add('correct');
            if (i === index && !isCorrect) btn.classList.add('wrong');
        });

        if (isCorrect) {
            state.correctAnswers++;
            state.currentStreak++;
            state.questionResults.push('correct');

            // Play correct sound, streak sound for 3+ streak
            setTimeout(() => {
                Sound.correct();
                if (state.currentStreak >= 3) {
                    setTimeout(() => Sound.streak(), 300);
                }
            }, 150);

            const diff = q.difficulty || state.selectedDifficulty;
            let xp = XP_PER_QUESTION[diff];

            // Streak bonus
            if (state.currentStreak >= 3) {
                xp = Math.round(xp * 1.5);
            }

            // Daily challenge bonus
            if (state.isDailyChallenge) {
                xp *= 2;
            }

            // Speed bonus
            if (answerTime <= 5) {
                xp += 5;
            }

            // Hint penalty
            if (state.hintUsed) {
                xp = Math.round(xp * 0.7);
            }

            state.xpEarned += xp;
            state.score += xp;

            // Update score display with animation
            const scoreEl = document.getElementById('game-score');
            scoreEl.textContent = state.score;
            scoreEl.classList.add('score-pop');
            setTimeout(() => scoreEl.classList.remove('score-pop'), 400);

            // Track fastest answer
            if (answerTime < state.player.fastestAnswer) {
                state.player.fastestAnswer = answerTime;
            }

            // Track subject correct
            const subject = q.subject || state.selectedSubject;
            if (subject === 'math') state.player.mathCorrect++;
            else if (subject === 'science') state.player.scienceCorrect++;
            else if (subject === 'arabic') state.player.arabicCorrect++;

            updateDot(state.currentQuestion, 'correct');

            const messages = ['أحسنت! 🎉', 'ممتاز! 👏', 'رائع! 🌟', 'صحيح! ✅', 'عبقري! 💡'];
            showFeedback(true, messages[Math.floor(Math.random() * messages.length)], q.explanation);
        } else {
            setTimeout(() => Sound.wrong(), 150);
            state.wrongAnswers++;
            state.currentStreak = 0;
            state.questionResults.push('wrong');

            updateDot(state.currentQuestion, 'wrong');

            showFeedback(false, 'إجابة خاطئة 😔', q.explanation);
        }

        // Update best streak
        if (state.currentStreak > state.player.bestStreak) {
            state.player.bestStreak = state.currentStreak;
        }
    }

    function updateDot(index, result) {
        const dot = document.getElementById(`dot-${index}`);
        if (dot) {
            dot.classList.remove('current');
            dot.classList.add(result);
        }
    }

    // ---- Skip Question ----
    function skipQuestion() {
        if (state.answered) return;
        Sound.skip();
        state.answered = true;
        clearInterval(state.timerInterval);

        state.skippedAnswers++;
        state.currentStreak = 0;
        state.questionResults.push('skipped');

        const q = state.questions[state.currentQuestion];

        const btns = document.querySelectorAll('.answer-btn');
        btns.forEach((btn, i) => {
            btn.classList.add('disabled');
            if (i === q.correct) btn.classList.add('correct');
        });

        updateDot(state.currentQuestion, 'skipped');

        showFeedback(null, 'تم التخطي ⏭️', q.explanation);
    }

    // ---- Show Hint ----
    function showHint() {
        if (state.hintUsed || state.answered) return;
        Sound.hint();
        state.hintUsed = true;

        const q = state.questions[state.currentQuestion];
        document.getElementById('hint-text').textContent = q.hint;
        document.getElementById('question-hint').style.display = 'inline-flex';
        document.getElementById('btn-hint').disabled = true;
    }

    // ---- Feedback ----
    function showFeedback(isCorrect, title, explanation) {
        const overlay = document.getElementById('feedback-overlay');
        const icon = document.getElementById('feedback-icon');
        const titleEl = document.getElementById('feedback-title');
        const explanationEl = document.getElementById('feedback-explanation');

        if (isCorrect === true) {
            icon.textContent = '✅';
            titleEl.style.color = 'var(--success-light)';
        } else if (isCorrect === false) {
            icon.textContent = '❌';
            titleEl.style.color = 'var(--danger-light)';
        } else {
            icon.textContent = '⏭️';
            titleEl.style.color = 'var(--text-secondary)';
        }

        titleEl.textContent = title;
        explanationEl.textContent = explanation;
        overlay.classList.add('active');
    }

    // ---- Next Question ----
    function nextQuestion() {
        Sound.click();
        state.currentQuestion++;
        if (state.currentQuestion >= state.questions.length) {
            endGame();
        } else {
            loadQuestion();
        }
    }

    // ---- End Game ----
    function endGame() {
        clearInterval(state.timerInterval);

        const totalTime = Math.round((Date.now() - state.roundStartTime) / 1000);
        const accuracy = Math.round((state.correctAnswers / state.questions.length) * 100);
        const stars = accuracy >= 90 ? 3 : accuracy >= 60 ? 2 : accuracy >= 30 ? 1 : 0;

        // Track stats
        state.player.totalCorrect += state.correctAnswers;
        state.player.totalStars += stars;
        state.player.totalXP += state.xpEarned;
        state.player.xp += state.xpEarned;

        if (accuracy === 100) state.player.perfectRounds++;
        if (state.selectedDifficulty === 'hard' || state.isDailyChallenge) state.player.hardCompleted++;
        if (state.isDailyChallenge) state.player.dailyChallengesCompleted++;

        // Track topics played
        if (state.selectedSubject && state.selectedTopic) {
            state.player.topicsPlayed.add(`${state.selectedSubject}-${state.selectedTopic}`);
        }

        // Track subject question counts
        if (state.selectedSubject === 'math') {
            state.player.mathQuestionsAnswered += state.correctAnswers;
            state.player.mathTotalQuestions += state.questions.length;
        } else if (state.selectedSubject === 'science') {
            state.player.scienceQuestionsAnswered += state.correctAnswers;
            state.player.scienceTotalQuestions += state.questions.length;
        } else if (state.selectedSubject === 'arabic') {
            state.player.arabicQuestionsAnswered += state.correctAnswers;
            state.player.arabicTotalQuestions += state.questions.length;
        }

        // Level up check
        const leveled = checkLevelUp();

        // Check achievements
        const newAchievements = checkAchievements();

        // Play end-of-game sounds
        if (accuracy >= 60) {
            Sound.victory();
        } else {
            Sound.consolation();
        }
        if (leveled) {
            setTimeout(() => Sound.levelUp(), 800);
        }
        if (newAchievements.length > 0) {
            setTimeout(() => Sound.achievement(), leveled ? 1800 : 800);
        }

        // Update results screen
        document.getElementById('result-correct').textContent = `${state.correctAnswers}/${state.questions.length}`;
        document.getElementById('result-accuracy').textContent = `${accuracy}%`;
        document.getElementById('result-xp').textContent = `+${state.xpEarned}`;
        document.getElementById('result-time').textContent = formatTime(totalTime);

        // Stars
        const starEls = document.querySelectorAll('.result-star');
        starEls.forEach((star, i) => {
            star.classList.remove('active');
            if (i < stars) {
                setTimeout(() => {
                    star.classList.add('active');
                    Sound.star();
                }, (i + 1) * 300);
            }
        });

        // Results title
        if (accuracy >= 90) {
            document.getElementById('results-emoji').textContent = '🏆';
            document.getElementById('results-title').textContent = 'ممتاز!';
            document.getElementById('results-subtitle').textContent = 'أداء رائع ومتميز';
        } else if (accuracy >= 60) {
            document.getElementById('results-emoji').textContent = '👏';
            document.getElementById('results-title').textContent = 'أحسنت!';
            document.getElementById('results-subtitle').textContent = 'أداء جيد، واصل التقدم';
        } else if (accuracy >= 30) {
            document.getElementById('results-emoji').textContent = '💪';
            document.getElementById('results-title').textContent = 'لا بأس';
            document.getElementById('results-subtitle').textContent = 'تحتاج مزيداً من التدريب';
        } else {
            document.getElementById('results-emoji').textContent = '📚';
            document.getElementById('results-title').textContent = 'حاول مرة أخرى';
            document.getElementById('results-subtitle').textContent = 'راجع الدروس وحاول من جديد';
        }

        // XP gained
        if (state.xpEarned > 0) {
            document.getElementById('xp-gained').style.display = 'block';
            document.getElementById('xp-gained-amount').textContent = state.xpEarned;
        } else {
            document.getElementById('xp-gained').style.display = 'none';
        }

        // New achievements
        if (newAchievements.length > 0) {
            document.getElementById('new-achievements').style.display = 'block';
            const list = document.getElementById('new-achievements-list');
            list.innerHTML = newAchievements.map(a => `
                <div class="achievement-badge unlocked" style="display:inline-block;margin:8px">
                    <div class="achievement-icon">${a.icon}</div>
                    <div class="achievement-name">${a.name}</div>
                </div>
            `).join('');
        } else {
            document.getElementById('new-achievements').style.display = 'none';
        }

        // Save and show
        savePlayerData();
        showScreen('results-screen');

        // Confetti for good performance
        if (accuracy >= 70) {
            setTimeout(() => window.confetti.launch(), 500);
        }
    }

    // ---- Level System ----
    function checkLevelUp() {
        const xpForLevel = (level) => level * 100;
        let leveled = false;

        while (state.player.xp >= xpForLevel(state.player.level)) {
            state.player.xp -= xpForLevel(state.player.level);
            state.player.level++;
            leveled = true;
        }

        return leveled;
    }

    function getLevelTitle(level) {
        const index = Math.min(level - 1, LEVEL_TITLES.length - 1);
        return LEVEL_TITLES[index];
    }

    // ---- Achievements ----
    function checkAchievements() {
        const stats = {
            ...state.player,
            level: state.player.level,
            topicsPlayed: state.player.topicsPlayed.size
        };

        const newlyUnlocked = [];

        AchievementsDB.forEach(achievement => {
            if (!state.player.achievements.includes(achievement.id)) {
                if (achievement.condition(stats)) {
                    state.player.achievements.push(achievement.id);
                    newlyUnlocked.push(achievement);
                }
            }
        });

        return newlyUnlocked;
    }

    function renderAchievementsPreview() {
        const container = document.getElementById('achievements-preview');
        container.innerHTML = '';

        AchievementsDB.slice(0, 8).forEach(achievement => {
            const unlocked = state.player.achievements.includes(achievement.id);
            const badge = document.createElement('div');
            badge.className = `achievement-badge ${unlocked ? 'unlocked' : 'locked'}`;
            badge.innerHTML = `
                <div class="achievement-icon">${achievement.icon}</div>
                <div class="achievement-name">${achievement.name}</div>
            `;
            container.appendChild(badge);
        });
    }

    function renderAchievementsGrid() {
        const container = document.getElementById('achievements-grid');
        container.innerHTML = '';

        AchievementsDB.forEach(achievement => {
            const unlocked = state.player.achievements.includes(achievement.id);
            const card = document.createElement('div');
            card.className = `achievement-card ${unlocked ? 'unlocked' : 'locked'}`;
            card.innerHTML = `
                <span class="ach-icon">${achievement.icon}</span>
                <div class="ach-name">${achievement.name}</div>
                <div class="ach-desc">${achievement.description}</div>
            `;
            container.appendChild(card);
        });
    }

    // ---- Home UI Updates ----
    function updateHomeUI() {
        document.getElementById('total-stars').textContent = state.player.totalStars;
        document.getElementById('total-xp').textContent = state.player.totalXP;
        document.getElementById('streak-count').textContent = state.player.bestStreak;
        document.getElementById('player-level').textContent = state.player.level;
        document.getElementById('player-title').textContent = getLevelTitle(state.player.level);

        const xpForNext = state.player.level * 100;
        const progressPercent = (state.player.xp / xpForNext) * 100;
        document.getElementById('level-progress-fill').style.width = `${progressPercent}%`;
        document.getElementById('current-xp').textContent = state.player.xp;
        document.getElementById('next-level-xp').textContent = xpForNext;

        // Math progress
        const mathTotal = getTotalQuestions('math');
        const mathPct = mathTotal > 0 ? Math.round((state.player.mathQuestionsAnswered / mathTotal) * 100) : 0;
        document.getElementById('math-progress').style.width = `${Math.min(mathPct, 100)}%`;
        document.getElementById('math-progress-text').textContent = `${Math.min(mathPct, 100)}%`;
        document.getElementById('math-completed').textContent = state.player.mathQuestionsAnswered;
        document.getElementById('math-stars').textContent = Math.floor(state.player.totalStars / 3);

        // Science progress
        const sciTotal = getTotalQuestions('science');
        const sciPct = sciTotal > 0 ? Math.round((state.player.scienceQuestionsAnswered / sciTotal) * 100) : 0;
        document.getElementById('science-progress').style.width = `${Math.min(sciPct, 100)}%`;
        document.getElementById('science-progress-text').textContent = `${Math.min(sciPct, 100)}%`;
        document.getElementById('science-completed').textContent = state.player.scienceQuestionsAnswered;
        document.getElementById('science-stars').textContent = Math.ceil(state.player.totalStars / 3);

        // Arabic progress
        const arabicTotal = getTotalQuestions('arabic');
        const arabicPct = arabicTotal > 0 ? Math.round((state.player.arabicQuestionsAnswered / arabicTotal) * 100) : 0;
        document.getElementById('arabic-progress').style.width = `${Math.min(arabicPct, 100)}%`;
        document.getElementById('arabic-progress-text').textContent = `${Math.min(arabicPct, 100)}%`;
        document.getElementById('arabic-completed').textContent = state.player.arabicQuestionsAnswered;
        document.getElementById('arabic-stars').textContent = Math.ceil(state.player.totalStars / 3);

        // Fix math stars for 3 subjects
        document.getElementById('math-stars').textContent = Math.floor(state.player.totalStars / 3);

        renderAchievementsPreview();
    }

    function getTotalQuestions(subject) {
        let count = 0;
        Object.values(QuestionsDB[subject].topics).forEach(topic => {
            Object.values(topic.questions).forEach(diffQuestions => {
                count += diffQuestions.length;
            });
        });
        return count;
    }

    // ---- Daily Challenge ----
    function startDailyChallenge() {
        Sound.click();
        state.isDailyChallenge = true;
        state.selectedSubject = null;
        state.selectedTopic = null;
        state.selectedDifficulty = 'medium';
        startGame();
    }

    // ---- Play Again ----
    function playAgain() {
        Sound.click();
        if (state.isDailyChallenge) {
            startDailyChallenge();
        } else {
            startGame();
        }
    }

    // ---- Confirm Exit ----
    function confirmExit() {
        const overlay = document.createElement('div');
        overlay.className = 'confirm-overlay';
        overlay.innerHTML = `
            <div class="confirm-dialog">
                <h3>هل تريد الخروج؟</h3>
                <p>سيتم فقدان تقدمك في هذه الجولة</p>
                <div class="confirm-actions">
                    <button class="btn btn-primary" onclick="this.closest('.confirm-overlay').remove()">متابعة اللعب</button>
                    <button class="btn btn-secondary" onclick="App.exitGame(); this.closest('.confirm-overlay').remove()">خروج</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);
    }

    function exitGame() {
        clearInterval(state.timerInterval);
        document.getElementById('feedback-overlay').classList.remove('active');
        updateHomeUI();
        showScreen('home-screen');
    }

    // ---- Sound Toggle ----
    function toggleSound() {
        const enabled = Sound.toggle();
        const btn = document.getElementById('sound-toggle');
        const iconOn = document.getElementById('sound-icon-on');
        const iconOff = document.getElementById('sound-icon-off');

        if (enabled) {
            btn.classList.remove('muted');
            iconOn.style.display = '';
            iconOff.style.display = 'none';
            Sound.click();
        } else {
            btn.classList.add('muted');
            iconOn.style.display = 'none';
            iconOff.style.display = '';
        }
    }

    // ---- Persistence ----
    function savePlayerData() {
        const data = {
            ...state.player,
            topicsPlayed: Array.from(state.player.topicsPlayed)
        };
        try {
            localStorage.setItem('knowledge_world_player', JSON.stringify(data));
        } catch (e) {
            // Storage not available
        }
    }

    function loadPlayerData() {
        try {
            const saved = localStorage.getItem('knowledge_world_player');
            if (saved) {
                const data = JSON.parse(saved);
                data.topicsPlayed = new Set(data.topicsPlayed || []);
                if (data.fastestAnswer === null) data.fastestAnswer = Infinity;
                state.player = { ...state.player, ...data };
            }
        } catch (e) {
            // Storage not available
        }
    }

    // ---- Utility ----
    function shuffleArray(arr) {
        const shuffled = [...arr];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    function formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        if (mins > 0) return `${mins}د ${secs}ث`;
        return `${secs}ث`;
    }

    // ---- Overridden showScreen to update home on return ----
    const _showScreen = showScreen;
    showScreen = function(screenId) {
        if (screenId === 'home-screen') {
            updateHomeUI();
        }
        if (screenId === 'achievements-screen') {
            renderAchievementsGrid();
        }
        _showScreen(screenId);
    };

    // ---- Initialize on DOM Ready ----
    document.addEventListener('DOMContentLoaded', init);

    // ---- Public API ----
    return {
        showScreen,
        selectSubject,
        selectTopic,
        selectDifficulty,
        startDailyChallenge,
        selectAnswer,
        showHint,
        skipQuestion,
        nextQuestion,
        playAgain,
        confirmExit,
        exitGame,
        toggleSound
    };
})();
