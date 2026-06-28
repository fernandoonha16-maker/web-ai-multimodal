export class View {
    constructor() {
        this.elements = {
            temperature: document.getElementById('temperature'),
            temperatureValue: document.getElementById('temp-value'),
            topKValue: document.getElementById('topk-value'),
            topK: document.getElementById('topK'),
            form: document.getElementById('question-form'),
            questionInput: document.getElementById('question'),
            output: document.getElementById('output'),
            button: document.getElementById('ask-button'),
            resetButton: document.getElementById('reset-button'),
            settingsToggle: document.getElementById('settings-toggle'),
            settingsPanel: document.getElementById('settings-panel'),
            year: document.getElementById('year'),
            fileInput: document.getElementById('file-input'),
            filePicker: document.getElementById('file-picker'),
            folderInput: document.getElementById('folder-input'),
            filePreview: document.getElementById('file-preview'),
            fileUploadBtn: document.getElementById('file-upload-btn'),
            folderUploadBtn: document.getElementById('folder-upload-btn'),
            fileSelectedName: document.getElementById('file-selected-name'),
        };
    }

    setYear() {
        this.elements.year.textContent = new Date().getFullYear();
    }

    initializeParameters(params) {
        this.elements.topK.max = params.maxTopK;
        this.elements.topK.min = 1;
        this.elements.topK.value = params.defaultTopK;
        this.elements.topKValue.textContent = params.defaultTopK;

        this.elements.temperatureValue.textContent = params.defaultTemperature;
        this.elements.temperature.max = params.maxTemperature;
        this.elements.temperature.min = 0;
        this.elements.temperature.value = params.defaultTemperature;
    }

    updateTemperatureDisplay(value) {
        this.elements.temperatureValue.textContent = value;
    }

    updateTopKDisplay(value) {
        this.elements.topKValue.textContent = value;
    }

    getQuestionText() {
        return this.elements.questionInput.value;
    }

    getTemperature() {
        return parseFloat(this.elements.temperature.value);
    }

    getTopK() {
        return parseInt(this.elements.topK.value);
    }

    getFiles() {
        return Array.from(this.elements.fileInput.files);
    }

    setOutput(text) {
        this.elements.output.textContent = text;
    }

    appendOutput(text) {
        this.elements.output.textContent += text;
    }

    showError(errors) {
        this.elements.output.innerHTML = errors.join('<br/>');
        this.elements.button.disabled = true;
    }

    setButtonToStopMode() {
        this.elements.button.textContent = '■';
        this.elements.button.title = 'Parar';
        this.elements.button.classList.add('stop-button');
    }

    setButtonToSendMode() {
        this.elements.button.textContent = '↑';
        this.elements.button.title = 'Enviar';
        this.elements.button.classList.remove('stop-button');
    }

    toggleSettings() {
        this.elements.settingsPanel.hidden = !this.elements.settingsPanel.hidden;
    }

    autoGrowQuestion() {
        const el = this.elements.questionInput;
        el.style.height = 'auto';
        el.style.height = `${el.scrollHeight}px`;
    }

    // --- Chat conversation rendering ---

    // Append a message bubble. Returns the text element so the caller can keep
    // updating it (used for the assistant message while it streams).
    addMessage(role, text = '', attachmentCount = 0) {
        const msg = document.createElement('div');
        msg.className = `chat-message chat-${role}`;

        const label = document.createElement('div');
        label.className = 'chat-role';
        label.textContent = role === 'user' ? '🧑 Você' : '🤖 IA';
        msg.appendChild(label);

        const body = document.createElement('div');
        body.className = 'chat-text';
        body.textContent = text;
        msg.appendChild(body);

        if (attachmentCount > 0) {
            const att = document.createElement('div');
            att.className = 'chat-attachments';
            att.textContent = `📎 ${attachmentCount} arquivo(s) anexado(s)`;
            msg.appendChild(att);
        }

        this.elements.output.appendChild(msg);
        this.scrollToBottom();
        return body;
    }

    updateMessage(bodyEl, text) {
        bodyEl.textContent = text;
        this.scrollToBottom();
    }

    scrollToBottom() {
        this.elements.output.scrollTop = this.elements.output.scrollHeight;
    }

    clearConversation() {
        this.elements.output.innerHTML = '';
    }

    clearQuestion() {
        this.elements.questionInput.value = '';
        this.elements.questionInput.style.height = 'auto';
    }

    clearFiles() {
        this.elements.fileInput.value = '';
        this.renderFiles();
    }

    // Merge newly picked files (from the file picker or a whole folder) into the
    // canonical accumulator input, keeping only images/audios and skipping dups.
    handleFilesAdded(event) {
        const picked = Array.from(event.target.files);
        const existing = Array.from(this.elements.fileInput.files);
        const key = (f) => `${f.name}|${f.size}|${f.lastModified}`;
        const seen = new Set(existing.map(key));

        const dataTransfer = new DataTransfer();
        existing.forEach((f) => dataTransfer.items.add(f));

        for (const file of picked) {
            const type = file.type.split('/')[0];
            if ((type === 'image' || type === 'audio') && !seen.has(key(file))) {
                dataTransfer.items.add(file);
                seen.add(key(file));
            }
        }

        this.elements.fileInput.files = dataTransfer.files;
        event.target.value = ''; // allow re-picking the same files later
        this.renderFiles();
    }

    renderFiles() {
        const files = Array.from(this.elements.fileInput.files);
        this.elements.filePreview.innerHTML = '';
        this.elements.fileSelectedName.textContent = '';
        this.elements.fileSelectedName.classList.remove('selected');

        if (files.length === 0) return;

        // Show selected file count
        this.elements.fileSelectedName.textContent = files.length === 1
            ? `✓ ${files[0].name}`
            : `✓ ${files.length} arquivos selecionados`;
        this.elements.fileSelectedName.classList.add('selected');

        files.forEach((file, index) => {
            const fileType = file.type.split('/')[0];
            const fileInfo = document.createElement('div');
            fileInfo.className = 'file-info';

            if (fileType === 'image') {
                const img = document.createElement('img');
                img.src = URL.createObjectURL(file);
                img.className = 'preview-image';
                fileInfo.appendChild(img);
            } else if (fileType === 'audio') {
                const audio = document.createElement('audio');
                audio.src = URL.createObjectURL(file);
                audio.controls = true;
                audio.className = 'preview-audio';
                fileInfo.appendChild(audio);
            }

            const name = document.createElement('div');
            name.className = 'file-name';
            name.textContent = file.name;
            fileInfo.appendChild(name);

            const removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.className = 'remove-file-btn';
            removeBtn.textContent = '× Remover';
            removeBtn.onclick = () => this.removeFileAt(index);
            fileInfo.appendChild(removeBtn);

            this.elements.filePreview.appendChild(fileInfo);
        });
    }

    // FileList is read-only, so rebuild it via DataTransfer to drop one file.
    removeFileAt(index) {
        const dataTransfer = new DataTransfer();
        Array.from(this.elements.fileInput.files).forEach((file, i) => {
            if (i !== index) dataTransfer.items.add(file);
        });
        this.elements.fileInput.files = dataTransfer.files;
        this.renderFiles();
    }

    triggerFilePicker() {
        this.elements.filePicker.click();
    }

    triggerFolderInput() {
        this.elements.folderInput.click();
    }

    onTemperatureChange(callback) {
        this.elements.temperature.addEventListener('input', callback);
    }

    onTopKChange(callback) {
        this.elements.topK.addEventListener('input', callback);
    }

    onFilePickerChange(callback) {
        this.elements.filePicker.addEventListener('change', callback);
    }

    onFolderChange(callback) {
        this.elements.folderInput.addEventListener('change', callback);
    }

    onFileButtonClick(callback) {
        this.elements.fileUploadBtn.addEventListener('click', callback);
    }

    onFolderButtonClick(callback) {
        this.elements.folderUploadBtn.addEventListener('click', callback);
    }

    onFormSubmit(callback) {
        this.elements.form.addEventListener('submit', callback);
    }

    onResetClick(callback) {
        this.elements.resetButton.addEventListener('click', callback);
    }

    onSettingsToggle(callback) {
        this.elements.settingsToggle.addEventListener('click', callback);
    }

    onQuestionKeydown(callback) {
        this.elements.questionInput.addEventListener('keydown', callback);
    }

    onQuestionInput(callback) {
        this.elements.questionInput.addEventListener('input', callback);
    }
}
