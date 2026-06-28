# 🤖 Web AI Multimodal

Demo de **IA on-device no navegador** usando as APIs nativas de IA do Google Chrome
(Gemini Nano), sem nenhuma chamada à nuvem. A interface é um chat no estilo ChatGPT
que aceita **texto e imagens**, mantém o **contexto da conversa** e **traduz** as
respostas para o português.

## ✨ Funcionalidades

- 💬 **Chat com continuidade** — a sessão é reaproveitada entre mensagens, então o
  modelo lembra do que já foi dito.
- 🖼️ **Multimodal** — envie texto + imagens junto na mesma mensagem.
- 📎 **Múltiplos arquivos e pastas** — anexe vários arquivos de uma vez, ou uma pasta
  inteira (só imagens/áudios são considerados), com preview e remoção individual.
- 🌎 **Tradução automática** — a resposta (gerada em inglês) é traduzida para PT com a
  Translator API + detecção de idioma.
- 🎛️ **Parâmetros ajustáveis** — `temperature` e `topK` num painel recolhível.
- ⚡ **Streaming** — a resposta aparece em tempo real, com botão de parar.
- 🎨 Interface escura no estilo ChatGPT.

## 🧩 Tecnologias

- **JavaScript puro** (ES Modules), sem frameworks.
- Arquitetura **MVC + Services** (`controllers/`, `services/`, `views/`).
- APIs nativas do Chrome:
  - [Prompt API](https://developer.chrome.com/docs/ai/prompt-api) (`LanguageModel` / Gemini Nano)
  - [Translator API](https://developer.chrome.com/docs/ai/translator-api)
  - [Language Detector API](https://developer.chrome.com/docs/ai/language-detection)

## ✅ Requisitos

> ⚠️ Estas APIs são **experimentais** e rodam o modelo **localmente, na sua máquina**.

- **Google Chrome 128+** (testado no Chrome 149).
- **Hardware compatível com o Gemini Nano:**
  - GPU dedicada com **mais de 4 GB de VRAM** (GPUs integradas podem fazer o modelo
    travar e rebaixar em loop).
  - Mais de **22 GB de espaço livre** em disco.
- **Flags habilitadas** em `chrome://flags/` (reinicie o Chrome depois):
  - `#prompt-api-for-gemini-nano` → **Enabled**
  - `#optimization-guide-on-device-model` → **Enabled BypassPerfRequirement**
  - `#translation-api` → **Enabled**
  - `#language-detector-api` → **Enabled**

Confira o status do modelo em `chrome://on-device-internals` e `chrome://components`
("Optimization Guide On Device Model").

## 🚀 Como rodar

```bash
# Instalar dependências (apenas o servidor estático)
npm install

# Subir o servidor local (com cache desativado)
npm start
```

Abra a URL exibida (ex.: `http://127.0.0.1:8080`) **no Chrome**.

> Na primeira pergunta, o Chrome baixa o modelo Gemini Nano (vários GB) — acompanhe o
> progresso na tela e no console (F12). Depois fica em cache.

## 📁 Estrutura

```
.
├── index.html              # Layout (header, conversa, composer)
├── style.css               # Tema escuro estilo ChatGPT
├── index.js                # Ponto de entrada (inicializa tudo)
├── controllers/
│   └── formController.js   # Orquestra envio, streaming e tradução
├── services/
│   ├── aiService.js        # Prompt API: sessão, multimodal, streaming
│   └── translationService.js # Tradução EN→PT + detecção de idioma
└── views/
    └── view.js             # Manipulação do DOM (chat, anexos, parâmetros)
```

## 📝 Observações

- O modelo local entende melhor entradas em **inglês**; por isso as imagens/áudios
  devem estar em inglês e a resposta é depois traduzida para PT.
- Mudar `temperature`/`topK` reinicia o contexto (são fixados na criação da sessão).

## 👤 Autor

**Fernando Oliveira** — projeto desenvolvido como parte da pós-graduação em Engenharia
de Software com IA Aplicada.
