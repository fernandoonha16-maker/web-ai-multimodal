export class AIService {
    constructor() {
        this.session = null;
        this.abortController = null;
        // Tracks the params/modalities the current session was created with, so we
        // can reuse it across turns (keeping conversation context) and only
        // recreate when something actually changed.
        this.config = null;
    }

    async checkRequirements() {
        const errors = [];

        // @ts-ignore
        const isChrome = !!window.chrome;
        if (!isChrome) {
            errors.push("⚠️ Este recurso só funciona no Google Chrome ou Chrome Canary (versão recente).");
        }

        if (!('LanguageModel' in self)) {
            errors.push("⚠️ As APIs nativas de IA não estão ativas.");
            errors.push("Ative a seguinte flag em chrome://flags/:");
            errors.push("- Prompt API for Gemini Nano (chrome://flags/#prompt-api-for-gemini-nano)");
            errors.push("Depois reinicie o Chrome e tente novamente.");
            return errors;
        }

        // Translation APIs are optional (responses just stay in English if they're
        // missing). Warn in the console instead of blocking the app.
        if (!('Translator' in self)) {
            console.warn('Translator API indisponível — respostas ficarão em inglês. Flag: chrome://flags/#translation-api');
        }
        if (!('LanguageDetector' in self)) {
            console.warn('LanguageDetector API indisponível. Flag: chrome://flags/#language-detector-api');
        }

        const availability = await LanguageModel.availability({ languages: ["en"] });
        console.log('Language Model Availability:', availability);

        if (availability === 'unavailable') {
            errors.push(`⚠️ O seu dispositivo não suporta modelos de linguagem nativos de IA.`);
            return errors;
        }

        // 'available' | 'downloadable' | 'downloading' → OK to proceed.
        // We do NOT trigger the download here: Chrome requires a user gesture for
        // that. The download starts on the first "Enviar" click (see ensureSession).
        if (availability !== 'available') {
            console.log(`Modelo ainda não está pronto (status: ${availability}). O download começará no primeiro clique em "Enviar".`);
        }

        return errors.length > 0 ? errors : null;
    }

    async getParams() {
        // Some Chrome builds expose LanguageModel.params(); others (e.g. Chrome 149)
        // removed it. Fall back to the Prompt API defaults so the UI still works.
        if (typeof LanguageModel.params === 'function') {
            try {
                const params = await LanguageModel.params();
                console.log('Language Model Params:', params);
                return params;
            } catch (error) {
                console.warn('LanguageModel.params() falhou, usando padrões:', error);
            }
        }

        const defaults = {
            defaultTopK: 3,
            maxTopK: 8,
            defaultTemperature: 1.0,
            maxTemperature: 2.0,
        };
        console.log('Usando parâmetros padrão do Language Model:', defaults);
        return defaults;
    }

    // Send a message in the ongoing conversation. The session is reused across
    // turns so the model keeps the previous context. It is only recreated when
    // the parameters change or a new modality (image/audio) is introduced.
    async* sendMessage(question, temperature, topK, files = [], onDownloadProgress = null) {
        this.abortController?.abort();
        this.abortController = new AbortController();

        // Accept either an array of files or a single file (backward compatible).
        const fileList = Array.isArray(files) ? files : (files ? [files] : []);
        const attachments = [];
        const neededTypes = new Set();

        for (const file of fileList) {
            const fileType = file.type.split('/')[0];
            if (fileType === 'image' || fileType === 'audio') {
                attachments.push({ file, fileType });
                neededTypes.add(fileType);
            }
        }

        await this.ensureSession(temperature, topK, neededTypes, onDownloadProgress);

        // Build content array with text and every attached file
        const contentArray = [{ type: "text", value: question }];

        for (const { file, fileType } of attachments) {
            // Convert file to blob for proper handling
            const blob = new Blob([await file.arrayBuffer()], { type: file.type });
            contentArray.push({ type: fileType, value: blob });
            console.log(`Adding ${fileType} to prompt:`, file.name);
        }

        const responseStream = this.session.promptStreaming(
            [
                {
                    role: 'user',
                    content: contentArray,
                },
            ],
            {
                signal: this.abortController.signal,
            }
        );

        for await (const chunk of responseStream) {
            if (this.abortController.signal.aborted) {
                break;
            }
            yield chunk;
        }
    }

    // Reuse the existing session when possible; recreate only when needed.
    async ensureSession(temperature, topK, neededTypes, onDownloadProgress) {
        const canReuse = this.session
            && this.config
            && this.config.temperature === temperature
            && this.config.topK === topK
            && [...neededTypes].every((t) => this.config.types.has(t));

        if (canReuse) {
            console.log('Reusing existing session (conversation continues).');
            return;
        }

        if (this.session) {
            this.session.destroy();
            this.session = null;
        }

        // Only declare image/audio inputs when needed. Declaring multimodal inputs
        // forces the multimodal model variant; if it isn't available, create()
        // rejects. Note: Gemini Nano only supports "en" input.
        const expectedInputs = [{ type: "text", languages: ["en"] }];
        for (const type of neededTypes) {
            expectedInputs.push({ type });
        }

        // Only show the "downloading" UI when the model isn't on disk yet.
        const availability = await LanguageModel.availability({ languages: ["en"] });
        const isRealDownload = availability !== 'available';
        console.log('Creating session — availability:', availability, '| expectedInputs:', expectedInputs);

        this.session = await LanguageModel.create({
            expectedInputs,
            expectedOutputs: [{ type: "text", languages: ["en"] }],
            temperature: temperature,
            topK: topK,
            monitor(m) {
                m.addEventListener('downloadprogress', (e) => {
                    const percent = ((e.loaded / e.total) * 100).toFixed(0);
                    console.log(`Modelo (carregando/baixando) ${percent}%`);
                    if (isRealDownload) {
                        onDownloadProgress?.(percent);
                    }
                });
            },
            initialPrompts: [
                {
                    role: 'system',
                    content: [{
                        type: "text",
                        value: `You are an AI assistant that responds clearly and objectively.
                        Always respond in plain text format instead of markdown.`
                    }]
                },
            ],
        });

        this.config = { temperature, topK, types: new Set(neededTypes) };
    }

    // Start a fresh conversation: drop the session so the model forgets history.
    resetConversation() {
        this.abortController?.abort();
        if (this.session) {
            this.session.destroy();
            this.session = null;
        }
        this.config = null;
        console.log('Conversation reset — a new session will be created on next message.');
    }

    abort() {
        this.abortController?.abort();
    }

    isAborted() {
        return this.abortController?.signal.aborted;
    }
}
