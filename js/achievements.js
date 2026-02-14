/* ============================================
   Achievements System
   ============================================ */

const AchievementsDB = [
    {
        id: 'first_step',
        name: 'الخطوة الأولى',
        icon: '🎯',
        description: 'أجب على أول سؤال بشكل صحيح',
        condition: (stats) => stats.totalCorrect >= 1
    },
    {
        id: 'math_lover',
        name: 'عاشق الرياضيات',
        icon: '📐',
        description: 'أجب على 10 أسئلة رياضيات صحيحة',
        condition: (stats) => stats.mathCorrect >= 10
    },
    {
        id: 'science_fan',
        name: 'محب العلوم',
        icon: '🔬',
        description: 'أجب على 10 أسئلة علوم صحيحة',
        condition: (stats) => stats.scienceCorrect >= 10
    },
    {
        id: 'arabic_master',
        name: 'أديب العربية',
        icon: '📖',
        description: 'أجب على 10 أسئلة لغة عربية صحيحة',
        condition: (stats) => stats.arabicCorrect >= 10
    },
    {
        id: 'perfect_round',
        name: 'جولة مثالية',
        icon: '⭐',
        description: 'احصل على 100% في جولة كاملة',
        condition: (stats) => stats.perfectRounds >= 1
    },
    {
        id: 'streak_5',
        name: 'سلسلة ذهبية',
        icon: '🔥',
        description: 'أجب على 5 أسئلة متتالية بشكل صحيح',
        condition: (stats) => stats.bestStreak >= 5
    },
    {
        id: 'streak_10',
        name: 'لا يُوقف',
        icon: '💫',
        description: 'أجب على 10 أسئلة متتالية بشكل صحيح',
        condition: (stats) => stats.bestStreak >= 10
    },
    {
        id: 'speed_demon',
        name: 'سريع البرق',
        icon: '⚡',
        description: 'أجب على سؤال خلال 5 ثوان',
        condition: (stats) => stats.fastestAnswer <= 5
    },
    {
        id: 'level_5',
        name: 'متقدم',
        icon: '📈',
        description: 'الوصول للمستوى 5',
        condition: (stats) => stats.level >= 5
    },
    {
        id: 'level_10',
        name: 'خبير',
        icon: '🏅',
        description: 'الوصول للمستوى 10',
        condition: (stats) => stats.level >= 10
    },
    {
        id: 'fifty_correct',
        name: 'نصف مئة',
        icon: '🎖️',
        description: 'أجب على 50 سؤال بشكل صحيح',
        condition: (stats) => stats.totalCorrect >= 50
    },
    {
        id: 'hundred_correct',
        name: 'المئوي',
        icon: '🏆',
        description: 'أجب على 100 سؤال بشكل صحيح',
        condition: (stats) => stats.totalCorrect >= 100
    },
    {
        id: 'hard_master',
        name: 'سيد التحدي',
        icon: '💎',
        description: 'أكمل جولة على المستوى الصعب',
        condition: (stats) => stats.hardCompleted >= 1
    },
    {
        id: 'all_topics',
        name: 'موسوعي',
        icon: '📚',
        description: 'العب في جميع المواضيع',
        condition: (stats) => stats.topicsPlayed >= 9
    },
    {
        id: 'daily_hero',
        name: 'بطل اليوم',
        icon: '🌟',
        description: 'أكمل التحدي اليومي',
        condition: (stats) => stats.dailyChallengesCompleted >= 1
    },
    {
        id: 'xp_500',
        name: 'جامع النقاط',
        icon: '💰',
        description: 'اجمع 500 نقطة خبرة',
        condition: (stats) => stats.totalXP >= 500
    }
];
