export class TranslationService {
    constructor() {
        this.translator = null;
        this.languageDetector = null;
        this.initPromise = null;
    }

    // Lazily initialize once. Must be called from within a user gesture (e.g. the
    // "Enviar" click) because downloading the translation models requires it.
    async ensureInitialized() {
        if (this.translator) return true;
        if (!this.initPromise) {
            this.initPromise = this.initialize().catch((error) => {
                console.warn('Tradução indisponível, seguindo sem ela:', error);
                this.initPromise = null; // allow a retry on the next gesture
                return false;
            });
        }
        return this.initPromise;
    }

    async initialize() {
        try {
            this.translator = await Translator.create({
                sourceLanguage: 'en',
                targetLanguage: 'pt',
                monitor(m) {
                    m.addEventListener('downloadprogress', (e) => {
                        const percent = ((e.loaded / e.total) * 100).toFixed(0);
                        console.log(`Translator downloaded ${percent}%`);
                    });
                }
            });
            console.log('Translator initialized');

            this.languageDetector = await LanguageDetector.create();
            console.log('Language Detector initialized');

            return true;
        } catch (error) {
            console.error('Error initializing translation:', error);
            throw new Error('⚠️ Erro ao inicializar APIs de tradução.');
        }
    }

    async translateToPortuguese(text) {
        if (!this.translator) {
            console.warn('Translator not available, returning original text');
            return text;
        }

        try {
            // Detect language first
            if (this.languageDetector) {
                const detectionResults = await this.languageDetector.detect(text);
                console.log('Detected languages:', detectionResults);

                // If already in Portuguese, no need to translate
                if (detectionResults && detectionResults[0]?.detectedLanguage === 'pt') {
                    console.log('Text is already in Portuguese');
                    return text;
                }
            }

            // Use streaming translation
            const stream = this.translator.translateStreaming(text);
            let translated = '';
            for await (const chunk of stream) {
                translated = chunk; // Each chunk is the full translation so far
            }
            console.log('Translated text:', translated);
            return translated;
        } catch (error) {
            console.error('Translation error:', error);
            return text; // Return original text if translation fails
        }
    }
}
