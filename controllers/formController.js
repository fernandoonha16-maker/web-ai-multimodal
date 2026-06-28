export class FormController {
    constructor(aiService, translationService, view) {
        this.aiService = aiService;
        this.translationService = translationService;
        this.view = view;
        this.isGenerating = false;
    }

    setupEventListeners() {
        // Update display values for range inputs
        this.view.onTemperatureChange((e) => {
            this.view.updateTemperatureDisplay(e.target.value);
        });

        this.view.onTopKChange((e) => {
            this.view.updateTopKDisplay(e.target.value);
        });

        // File input handlers — individual files and whole folders
        this.view.onFilePickerChange((event) => {
            this.view.handleFilesAdded(event);
        });

        this.view.onFolderChange((event) => {
            this.view.handleFilesAdded(event);
        });

        this.view.onFileButtonClick(() => {
            this.view.triggerFilePicker();
        });

        this.view.onFolderButtonClick(() => {
            this.view.triggerFolderInput();
        });

        // Form submit handler
        this.view.onFormSubmit(async (event) => {
            event.preventDefault();

            if (this.isGenerating) {
                this.stopGeneration();
                return;
            }

            await this.handleSubmit();
        });

        // Toggle the parameters panel
        this.view.onSettingsToggle(() => {
            this.view.toggleSettings();
        });

        // Auto-grow the textarea as the user types
        this.view.onQuestionInput(() => {
            this.view.autoGrowQuestion();
        });

        // Enter sends, Shift+Enter inserts a newline
        this.view.onQuestionKeydown((event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                if (!this.isGenerating) {
                    this.handleSubmit();
                }
            }
        });

        // Start a brand new conversation
        this.view.onResetClick(() => {
            if (this.isGenerating) {
                this.stopGeneration();
            }
            this.aiService.resetConversation();
            this.view.clearConversation();
            console.log('Nova conversa iniciada.');
        });
    }

    async handleSubmit() {
        const question = this.view.getQuestionText();

        if (!question.trim()) {
            return;
        }

        // Get parameters from form
        const temperature = this.view.getTemperature();
        const topK = this.view.getTopK();
        const files = this.view.getFiles();

        console.log('Using parameters:', { temperature, topK });

        // Render the user's message in the chat and clear the inputs
        this.view.addMessage('user', question, files.length);
        this.view.clearQuestion();
        this.view.clearFiles();

        // Change button to stop mode
        this.toggleButton(true);

        // Kick off translation setup while we still have the user gesture.
        // Runs in the background; we await it only when translating below.
        this.translationService.ensureInitialized();

        // Assistant bubble we keep updating as the answer streams in
        const assistantBody = this.view.addMessage('assistant', '⏳ Pensando...');

        try {
            const aiResponseChunks = await this.aiService.sendMessage(
                question,
                temperature,
                topK,
                files,
                (percent) => {
                    this.view.updateMessage(assistantBody, `⏳ Baixando o modelo de IA... ${percent}%\n(só na primeira vez; pode levar alguns minutos)`);
                }
            );

            let fullResponse = '';
            for await (const chunk of aiResponseChunks) {
                if (this.aiService.isAborted()) {
                    break;
                }
                console.log('Received chunk:', chunk);
                fullResponse += chunk;
                this.view.updateMessage(assistantBody, fullResponse);
            }

            // Translate the full response to Portuguese (only if available)
            if (fullResponse && !this.aiService.isAborted()) {
                const translationReady = await this.translationService.ensureInitialized();
                if (translationReady) {
                    const translatedResponse = await this.translationService.translateToPortuguese(fullResponse);
                    this.view.updateMessage(assistantBody, translatedResponse);
                }
            }
        } catch (error) {
            console.error('Error during AI generation:', error);
            this.view.updateMessage(assistantBody, `⚠️ Erro: ${error.message}`);
        }

        this.toggleButton(false);
    }

    stopGeneration() {
        this.aiService.abort();
        this.toggleButton(false);
    }

    toggleButton(isGenerating) {
        this.isGenerating = isGenerating;

        if (isGenerating) {
            this.view.setButtonToStopMode();
        } else {
            this.view.setButtonToSendMode();
        }
    }
}
