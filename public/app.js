/**
 * Coloring Page Generator - Frontend JavaScript
 * Handles UI interactions, API calls, and print functionality
 */

// 100 pre-defined suggestions for coloring pages
const ALL_SUGGESTIONS = [
    // User provided
    'ברולסטארס',
    'פוקימון',
    'נסיכות',
    'כלבים',
    'פרפרים',
    'לבבות',
    'מכוניות',
    'מספרים',
    'בית הבובות של גבי',
    'בליפי',
    'לוני טונס',
    'מפרץ ההרפתקאות',
    'קלאש רויאל',
    'בובות לול',
    'פורטנייט',
    'רובלוקס',
    // Animals
    'חתולים חמודים',
    'ארנבים',
    'דינוזאורים',
    'דולפינים',
    'פילים',
    'ג\'ירפות',
    'אריות',
    'פנדות',
    'ציפורים',
    'דגי זהב',
    'צבי ים',
    'פינגווינים',
    'קופים',
    'סוסים',
    'זברות',
    // Fantasy
    'חד קרן',
    'דרקונים',
    'פיות',
    'בתולות ים',
    'קסמים',
    'טירות',
    'אבירים',
    'מכשפות טובות',
    'עולם הקסם',
    'יצורים מופלאים',
    // Characters
    'ספיידרמן',
    'באטמן',
    'סופרמן',
    'מיקי מאוס',
    'מיני מאוס',
    'אלזה',
    'מואנה',
    'רפונזל',
    'סינדרלה',
    'שלגיה',
    'וויני הפו',
    'ספוג בוב',
    'דורה',
    'פפה חזיר',
    'פאו פטרול',
    'בן 10',
    'נינג\'גו',
    'מיינקראפט',
    // Nature
    'פרחים',
    'עצים',
    'קשתות בענן',
    'שמש ועננים',
    'ים וחוף',
    'הרים',
    'יערות',
    'גן קסום',
    'פירות',
    'ירקות',
    // Vehicles
    'מטוסים',
    'רכבות',
    'אוניות',
    'משאיות',
    'אופנועים',
    'טרקטורים',
    'מכבי אש',
    'אמבולנס',
    'מכונית משטרה',
    'חלליות',
    // Holidays & Occasions
    'יום הולדת',
    'חנוכה',
    'פורים',
    'פסח',
    'ראש השנה',
    'סוכות',
    'חג המולד',
    'ליל כל הקדושים',
    // Objects & Activities
    'כדורגל',
    'כדורסל',
    'גלידה',
    'עוגות',
    'ממתקים',
    'צעצועים',
    'בלונים',
    'כוכבים',
    'לב ופרחים',
    'מוזיקה'
];

document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const subjectInput = document.getElementById('subject-input');
    const generateBtn = document.getElementById('generate-btn');
    const loadingSection = document.getElementById('loading-section');
    const resultSection = document.getElementById('result-section');
    const errorSection = document.getElementById('error-section');
    const coloringImage = document.getElementById('coloring-image');
    const printImage = document.getElementById('print-image');
    const resultTitle = document.getElementById('result-title');
    const errorMessage = document.getElementById('error-message');
    const regenerateBtn = document.getElementById('regenerate-btn');
    const printBtn = document.getElementById('print-btn');
    const retryBtn = document.getElementById('retry-btn');
    const suggestionChipsContainer = document.getElementById('suggestion-chips');
    const recentSection = document.getElementById('recent-section');
    const recentChips = document.getElementById('recent-chips');

    // State
    let currentSubject = '';
    let isGenerating = false;

    // Initialize
    subjectInput.focus();
    loadRandomSuggestions();
    loadRecentImages();

    // Event Listeners
    generateBtn.addEventListener('click', handleGenerate);
    regenerateBtn.addEventListener('click', handleGenerate);
    retryBtn.addEventListener('click', handleGenerate);
    printBtn.addEventListener('click', handlePrint);

    subjectInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !isGenerating) {
            handleGenerate();
        }
    });

    /**
     * Load 5 random suggestions from the list
     */
    function loadRandomSuggestions() {
        // Shuffle and pick 5
        const shuffled = [...ALL_SUGGESTIONS].sort(() => Math.random() - 0.5);
        const selected = shuffled.slice(0, 5);

        suggestionChipsContainer.innerHTML = '';
        selected.forEach(suggestion => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'suggestion-chip';
            chip.textContent = suggestion;
            chip.dataset.subject = suggestion;

            chip.addEventListener('click', () => {
                subjectInput.value = suggestion;
                subjectInput.focus();
            });

            suggestionChipsContainer.appendChild(chip);
        });
    }

    /**
     * Load recent images from server (up to 10)
     */
    async function loadRecentImages() {
        try {
            const response = await fetch('/api/recent');
            const data = await response.json();

            if (data.success && data.images && data.images.length > 0) {
                recentChips.innerHTML = '';

                data.images.forEach(img => {
                    const chip = document.createElement('button');
                    chip.type = 'button';
                    chip.className = 'recent-chip';
                    chip.textContent = img.subject || 'ללא שם';
                    chip.dataset.filename = img.filename;
                    chip.dataset.subject = img.subject;
                    chip.title = img.subject;

                    chip.addEventListener('click', () => loadSavedImage(img.filename, img.subject));
                    recentChips.appendChild(chip);
                });

                recentSection.classList.remove('hidden');
            }
        } catch (error) {
            console.error('Failed to load recent images:', error);
        }
    }

    /**
     * Load a saved image without API call
     */
    async function loadSavedImage(filename, subject) {
        if (isGenerating) return;

        currentSubject = subject;
        showSection('loading');

        try {
            const response = await fetch(`/api/image/${filename}`);
            const data = await response.json();

            if (data.success && data.image) {
                coloringImage.src = data.image;
                printImage.src = data.image;
                resultTitle.textContent = `דף צביעה: ${subject}`;
                subjectInput.value = subject;
                showSection('result');
            } else {
                throw new Error('Failed to load image');
            }
        } catch (error) {
            console.error('Load error:', error);
            errorMessage.textContent = 'לא ניתן לטעון את התמונה';
            showSection('error');
        }
    }

    /**
     * Handle generate button click
     */
    async function handleGenerate() {
        const subject = subjectInput.value.trim();

        if (!subject) {
            shakeInput();
            return;
        }

        if (isGenerating) return;

        currentSubject = subject;
        isGenerating = true;

        // Update UI
        showSection('loading');
        generateBtn.disabled = true;

        try {
            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ subject })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to generate image');
            }

            if (data.success && data.image) {
                coloringImage.src = data.image;
                printImage.src = data.image;
                resultTitle.textContent = `דף צביעה: ${subject}`;
                showSection('result');

                // Refresh recent images list
                loadRecentImages();
            } else {
                throw new Error('No image received');
            }

        } catch (error) {
            console.error('Generation error:', error);
            errorMessage.textContent = error.message || 'משהו השתבש. נסה שוב.';
            showSection('error');
        } finally {
            isGenerating = false;
            generateBtn.disabled = false;
        }
    }

    /**
     * Handle print button click
     */
    function handlePrint() {
        window.print();
    }

    /**
     * Show a specific section, hide others
     */
    function showSection(sectionName) {
        loadingSection.classList.add('hidden');
        resultSection.classList.add('hidden');
        errorSection.classList.add('hidden');

        switch (sectionName) {
            case 'loading':
                loadingSection.classList.remove('hidden');
                break;
            case 'result':
                resultSection.classList.remove('hidden');
                break;
            case 'error':
                errorSection.classList.remove('hidden');
                break;
        }
    }

    /**
     * Shake input to indicate error
     */
    function shakeInput() {
        subjectInput.style.animation = 'shake 0.5s ease';
        subjectInput.addEventListener('animationend', () => {
            subjectInput.style.animation = '';
        }, { once: true });
    }

    // Add shake animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            20% { transform: translateX(-10px); }
            40% { transform: translateX(10px); }
            60% { transform: translateX(-10px); }
            80% { transform: translateX(10px); }
        }
    `;
    document.head.appendChild(style);
});
